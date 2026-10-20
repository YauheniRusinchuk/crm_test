import { useState } from "react";
import type { Delivery, AppState, Product } from "../types";
import { Modal, Field, inputCls, selectCls, Select, Btn, SearchInput, PageHeader, Pagination, PAGE_SIZE } from "../components/ui";
import WaybillImport from "../components/WaybillImport";
const STATUS_FILTERS = [
  { value: "all",       label: "Все"       },
  { value: "expected",  label: "Ожидается" },
  { value: "received",  label: "Получено"  },
  { value: "partial",   label: "Частично"  },
  { value: "cancelled", label: "Отменено"  },
];

export default function Deliveries({ state, setDeliveries, setProducts, onOpenDoc }: {
  state: AppState; setDeliveries: (d: Delivery[]) => void; setProducts: (p: Product[]) => void; onOpenDoc?: (id: string) => void;
}) {
  const { deliveries, products, suppliers, currency } = state;
  const [search, setSearch]             = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage]   = useState(1);
  const resetPage = () => setCurrentPage(1);
  const [showForm, setShowForm]         = useState(false);
  const [showWaybill, setShowWaybill]   = useState(false);
  const [form, setForm] = useState({
    supplierId: "", expectedDate: "", invoiceNumber: "", notes: "",
    items: [{ productId: "", qty: 1 }],
  });

  const filtered = deliveries.filter(d => {
    const sup = suppliers.find(s => s.id === d.supplierId)?.name ?? "";
    const q = search.toLowerCase();
    return (d.ref.toLowerCase().includes(q) || sup.toLowerCase().includes(q) || d.invoiceNumber.toLowerCase().includes(q)) &&
      (statusFilter === "all" || d.status === statusFilter);
  });
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const delValue = (d: Delivery) =>
    d.items.reduce((a, it) => { const p = products.find(x => x.id === it.productId); return a + (p ? it.qty * p.costPrice : 0); }, 0);

  const markReceived = (del: Delivery, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeliveries(deliveries.map(d => d.id === del.id ? { ...d, status: "received", receivedDate: new Date().toISOString().slice(0, 10) } : d));
    setProducts(products.map(p => { const it = del.items.find(i => i.productId === p.id); return it ? { ...p, stock: p.stock + it.qty } : p; }));
  };

  const cancel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeliveries(deliveries.map(d => d.id === id ? { ...d, status: "cancelled" } : d));
  };

  const addItem    = () => setForm(f => ({ ...f, items: [...f.items, { productId: "", qty: 1 }] }));
  const removeItem = (i: number) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i: number, k: "productId" | "qty", v: string | number) =>
    setForm(f => ({ ...f, items: f.items.map((it, idx) => idx === i ? { ...it, [k]: v } : it) }));

  const saveWaybill = (d: Delivery, putOnStock: boolean) => {
    setDeliveries([d, ...deliveries]);
    if (putOnStock) {
      setProducts(products.map(p => {
        const it = d.items.find(i => i.productId === p.id);
        return it ? { ...p, stock: p.stock + it.qty } : p;
      }));
    }
    setShowWaybill(false);
  };

  const save = () => {
    if (!form.supplierId || !form.expectedDate) return;
    const validItems = form.items.filter(it => it.productId && it.qty > 0);
    if (!validItems.length) return;
    const ref = `ПОС-2024-${String(deliveries.length + 1).padStart(3, "0")}`;
    setDeliveries([{
      id: `d${Date.now()}`, ref, supplierId: form.supplierId, items: validItems,
      status: "expected", expectedDate: form.expectedDate,
      invoiceNumber: form.invoiceNumber, notes: form.notes,
    }, ...deliveries]);
    setShowForm(false);
    setForm({ supplierId: "", expectedDate: "", invoiceNumber: "", notes: "", items: [{ productId: "", qty: 1 }] });
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Поставки"
        sub={`${deliveries.length} поставок`}
        action={
          <div className="flex gap-2 flex-wrap">
            <Btn variant="outline" onClick={() => setShowWaybill(true)}>Накладная</Btn>
            <Btn onClick={() => setShowForm(true)}>+ Запланировать</Btn>
          </div>
        }
      />

      <SearchInput
        value={search}
        onChange={v => { setSearch(v); resetPage(); }}
        placeholder="Найти номер поставки, поставщика или счёт…"
        found={filtered.length}
        total={deliveries.length}
        idleHint={`${deliveries.length} поставок`}
      />
      <div className="flex gap-3 flex-wrap items-center">
        <div className="flex gap-1.5 flex-wrap">
          {STATUS_FILTERS.map(({ value, label }) => (
            <button key={value} onClick={() => { setStatusFilter(value); resetPage(); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors
                ${statusFilter === value
                  ? "bg-gray-900 text-white border-gray-900"
                  : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"}`}>
              {label}
              {value !== "all" && (
                <span className={`ml-1.5 text-[10px] ${statusFilter === value ? "text-white/60" : "text-gray-400"}`}>
                  {deliveries.filter(d => d.status === value).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                {["Номер", "Поставщик", "Счёт-фактура", "Ожид. дата", "Получено", "Позиций", "Сумма", "Статус", ""].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-sm text-gray-400">
                    {search ? `Ничего не найдено по запросу «${search}»` : statusFilter !== "all" ? "Нет поставок с таким статусом" : "Нет поставок"}
                  </td>
                </tr>
              ) : paginated.map(d => {
                const sup = suppliers.find(s => s.id === d.supplierId);
                const val = delValue(d);
                const statusCls: Record<string, string> = {
                  expected:  "bg-amber-50 text-amber-700 border-amber-200",
                  received:  "bg-green-50 text-green-700 border-green-200",
                  partial:   "bg-orange-50 text-orange-700 border-orange-200",
                  cancelled: "bg-gray-100 text-gray-500 border-gray-200",
                };
                const statusLabel: Record<string, string> = {
                  expected: "Ожидается", received: "Получено", partial: "Частично", cancelled: "Отменено"
                };
                return (
                  <tr key={d.id} onClick={() => onOpenDoc?.(d.id)}
                    className="hover:bg-gray-50 transition-colors cursor-pointer group border-b border-gray-50 last:border-0">
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-semibold text-gray-800">{d.ref}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-gray-900 text-sm">{sup?.name ?? "—"}</span>
                      {sup?.country && <p className="text-[11px] text-gray-400">{sup.country}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">
                      <span className="inline-flex items-center gap-1">
                        {d.waybill && <span title={d.waybill.name} className="text-gray-400">📎</span>}
                        {d.invoiceNumber || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{d.expectedDate}</td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{d.receivedDate ?? "—"}</td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{d.items.length}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-gray-900 text-sm tabular-nums">{val.toLocaleString("ru-RU")} {currency}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusCls[d.status]}`}>
                        {statusLabel[d.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        {d.status === "expected" && (
                          <>
                            <button onClick={e => markReceived(d, e)}
                              className="text-xs font-medium text-gray-600 border border-gray-200 rounded px-2.5 py-1 hover:bg-gray-100 whitespace-nowrap transition-colors">
                              Получено
                            </button>
                            <button onClick={e => cancel(d.id, e)}
                              className="text-xs font-medium text-red-400 hover:text-red-600 border border-red-100 rounded px-2.5 py-1 hover:bg-red-50 whitespace-nowrap transition-colors">
                              Отменить
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={currentPage} total={filtered.length} onChange={setCurrentPage}/>
      </div>

      {/* New delivery form */}
      {showForm && (
        <Modal title="Запланировать поставку" onClose={() => setShowForm(false)}
          footer={<><Btn variant="ghost" onClick={() => setShowForm(false)}>Отмена</Btn><Btn onClick={save}>Создать</Btn></>}>
          <div className="flex flex-col gap-4">
            <Field label="Поставщик">
              <Select value={form.supplierId} onChange={v => setForm(f => ({ ...f, supplierId: v }))} placeholder="Выбрать…"
                options={suppliers.filter(s => s.active).map(s => ({ value: s.id, label: s.name }))} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Ожидаемая дата">
                <input className={inputCls} type="date" value={form.expectedDate} onChange={e => setForm(f => ({ ...f, expectedDate: e.target.value }))}/>
              </Field>
              <Field label="Счёт-фактура №">
                <input className={inputCls} placeholder="СФ-2024-000" value={form.invoiceNumber} onChange={e => setForm(f => ({ ...f, invoiceNumber: e.target.value }))}/>
              </Field>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500 font-medium">Позиции</span>
                <button onClick={addItem} className="text-xs text-gray-600 hover:text-gray-900 font-medium border border-gray-200 rounded px-2.5 py-1 hover:bg-gray-50 transition-colors">+ Добавить</button>
              </div>
              <div className="flex flex-col gap-2">
                {form.items.map((item, i) => (
                  <div key={i} className="flex gap-2 items-center min-w-0">
                    <Select value={item.productId} onChange={v => updateItem(i, "productId", v)} placeholder="Выбрать товар…"
                      options={products.map(p => ({ value: p.id, label: p.name }))} className="flex-1 min-w-0"/>
                    <input type="number" min={1} value={item.qty} onChange={e => updateItem(i, "qty", +e.target.value || 1)} className={`w-20 text-center ${inputCls}`}/>
                    {form.items.length > 1 && (
                      <button onClick={() => removeItem(i)} className="text-gray-400 hover:text-gray-700 text-xl leading-none font-light">×</button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Field label="Примечания">
              <textarea className={inputCls} rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Необязательно"/>
            </Field>
          </div>
        </Modal>
      )}

      {showWaybill && (
        <WaybillImport state={state} onClose={() => setShowWaybill(false)} onSave={saveWaybill}/>
      )}
    </div>
  );
}
