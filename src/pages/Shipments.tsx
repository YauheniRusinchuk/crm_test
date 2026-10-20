import { useState } from "react";
import type { Shipment, AppState, ShipmentEvent } from "../types";

const mkEvent = (type: ShipmentEvent["type"], actorName: string, note?: string, trackingNumber?: string): ShipmentEvent => ({
  id: `se${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
  type, date: new Date().toISOString().slice(0, 10), actorName, note, trackingNumber,
});
import { Modal, Field, inputCls, selectCls, Select, Btn, SearchInput, PageHeader, Pagination, PAGE_SIZE } from "../components/ui";
const CARRIERS = ["Белпочта", "Европочта", "Автолайт Экспресс", "CDEK", "DPD", "DHL"];

const STATUS_NEXT: Record<string, { label: string; next: Shipment["status"] }> = {
  draft:      { label: "Отправить",  next: "dispatched" },
  dispatched: { label: "Доставлено", next: "delivered"  },
};

const STATUS_FILTERS = [
  { value: "all",        label: "Все"        },
  { value: "draft",      label: "Черновик"   },
  { value: "dispatched", label: "В пути"     },
  { value: "delivered",  label: "Доставлено" },
  { value: "cancelled",  label: "Отменено"   },
];

export default function Shipments({ state, setShipments, onOpenDoc }: {
  state: AppState; setShipments: (s: Shipment[]) => void; onOpenDoc?: (id: string) => void;
}) {
  const { shipments, products, users, currency } = state;
  const [search, setSearch]           = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const resetPage = () => setCurrentPage(1);
  const [showForm, setShowForm]       = useState(false);
  const [form, setForm] = useState({
    destination: "", carrier: "", trackingNumber: "", date: "", notes: "",
    items: [{ productId: "", qty: 1 }],
  });

  const filtered = shipments.filter(s => {
    const q = search.toLowerCase();
    return (s.ref.toLowerCase().includes(q) || s.destination.toLowerCase().includes(q) || s.carrier.toLowerCase().includes(q)) &&
      (statusFilter === "all" || s.status === statusFilter);
  });
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const shipValue = (s: Shipment) =>
    s.items.reduce((a, it) => { const p = products.find(x => x.id === it.productId); return a + (p ? it.qty * p.sellPrice : 0); }, 0);

  const advance = (s: Shipment, e: React.MouseEvent) => {
    e.stopPropagation();
    const nx = STATUS_NEXT[s.status];
    if (!nx) return;
    const actor = state.currentUser?.name ?? "Система";
    const newEvent = nx.next === "dispatched"
      ? mkEvent("dispatched", actor, `Отгрузка передана перевозчику ${s.carrier || ""}`, s.trackingNumber || undefined)
      : mkEvent("delivered", actor, "Доставка подтверждена");
    setShipments(shipments.map(x => x.id !== s.id ? x : {
      ...x, status: nx.next,
      ...(nx.next === "delivered" ? { deliveredDate: new Date().toISOString().slice(0, 10) } : {}),
      events: [...(x.events ?? []), newEvent],
    }));
  };

  const cancel = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const actor = state.currentUser?.name ?? "Система";
    const newEvent = mkEvent("cancelled", actor, "Отгрузка отменена");
    setShipments(shipments.map(s => s.id === id ? { ...s, status: "cancelled", events: [...(s.events ?? []), newEvent] } : s));
  };

  const addItem    = () => setForm(f => ({ ...f, items: [...f.items, { productId: "", qty: 1 }] }));
  const removeItem = (i: number) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i: number, k: "productId" | "qty", v: string | number) =>
    setForm(f => ({ ...f, items: f.items.map((it, idx) => idx === i ? { ...it, [k]: v } : it) }));

  const save = () => {
    if (!form.destination || !form.carrier || !form.date) return;
    const validItems = form.items.filter(it => it.productId && it.qty > 0);
    if (!validItems.length) return;
    const ref = `ОТГ-2024-${String(shipments.length + 1).padStart(3, "0")}`;
    const actor = state.currentUser?.name ?? "Система";
    setShipments([{
      id: `s${Date.now()}`, ref, destination: form.destination, carrier: form.carrier,
      trackingNumber: form.trackingNumber, items: validItems, status: "draft",
      date: form.date, notes: form.notes, managerId: state.currentUser!.id,
      events: [mkEvent("created", actor, `Отгрузка создана. Направление: ${form.destination}`)],
    }, ...shipments]);
    setShowForm(false);
    setForm({ destination: "", carrier: "", trackingNumber: "", date: "", notes: "", items: [{ productId: "", qty: 1 }] });
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Отгрузки"
        sub={`${shipments.length} отгрузок`}
        action={<Btn onClick={() => setShowForm(true)}>+ Новая отгрузка</Btn>}
      />

      <SearchInput
        value={search}
        onChange={v => { setSearch(v); resetPage(); }}
        placeholder="Найти номер, город, бутик или перевозчика…"
        found={filtered.length}
        total={shipments.length}
        idleHint={`${shipments.length} отгрузок`}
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
                  {shipments.filter(s => s.status === value).length}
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
                {["Номер", "Направление", "Перевозчик", "Дата", "Позиций", "Сумма", "Статус", ""].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-sm text-gray-400">
                    {search ? `Ничего не найдено по запросу «${search}»` : statusFilter !== "all" ? "Нет отгрузок с таким статусом" : "Нет отгрузок"}
                  </td>
                </tr>
              ) : paginated.map(s => {
                const val = shipValue(s);
                const statusCls: Record<string, string> = {
                  draft:      "bg-gray-100 text-gray-600 border-gray-200",
                  dispatched: "bg-blue-50 text-blue-700 border-blue-200",
                  delivered:  "bg-green-50 text-green-700 border-green-200",
                  cancelled:  "bg-red-50 text-red-500 border-red-200",
                };
                const statusLabel: Record<string, string> = {
                  draft: "Черновик", dispatched: "В пути", delivered: "Доставлено", cancelled: "Отменено"
                };
                return (
                  <tr key={s.id} onClick={() => onOpenDoc?.(s.id)}
                    className="hover:bg-gray-50 transition-colors cursor-pointer group border-b border-gray-50 last:border-0">
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-semibold text-gray-800">{s.ref}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-gray-900 text-sm">{s.destination}</span>
                      {s.trackingNumber && <p className="text-[11px] text-gray-400 font-mono">{s.trackingNumber}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{s.carrier || "—"}</td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{s.date}</td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{s.items.length}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-gray-900 text-sm tabular-nums">{val.toLocaleString("ru-RU")} {currency}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${statusCls[s.status]}`}>
                        {statusLabel[s.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        {STATUS_NEXT[s.status] && (
                          <button onClick={e => advance(s, e)}
                            className="text-xs font-medium text-gray-600 border border-gray-200 rounded px-2.5 py-1 hover:bg-gray-100 whitespace-nowrap transition-colors">
                            {STATUS_NEXT[s.status].label}
                          </button>
                        )}
                        {s.status !== "cancelled" && s.status !== "delivered" && (
                          <button onClick={e => cancel(s.id, e)}
                            className="text-xs font-medium text-red-400 hover:text-red-600 border border-red-100 rounded px-2.5 py-1 hover:bg-red-50 whitespace-nowrap transition-colors">
                            Отменить
                          </button>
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

      {/* New shipment form */}
      {showForm && (
        <Modal title="Новая отгрузка" onClose={() => setShowForm(false)}
          footer={<><Btn variant="ghost" onClick={() => setShowForm(false)}>Отмена</Btn><Btn onClick={save}>Создать</Btn></>}>
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="col-span-1 sm:col-span-2">
                <Field label="Направление">
                  <input className={inputCls} placeholder="Минск, пр. Независимости" value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))}/>
                </Field>
              </div>
              <Field label="Перевозчик">
                <Select value={form.carrier} onChange={v => setForm(f => ({ ...f, carrier: v }))} placeholder="Выбрать…"
                  options={CARRIERS.map(c => ({ value: c, label: c }))} />
              </Field>
              <Field label="Трек-номер">
                <input className={inputCls} placeholder="—" value={form.trackingNumber} onChange={e => setForm(f => ({ ...f, trackingNumber: e.target.value }))}/>
              </Field>
              <Field label="Дата отправки">
                <input className={inputCls} type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}/>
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
                      options={products.map(p => ({ value: p.id, label: `${p.name} (ост.: ${p.stock})` }))} className="flex-1 min-w-0"/>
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
    </div>
  );
}
