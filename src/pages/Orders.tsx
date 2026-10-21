import { useState, useMemo } from "react";
import type { Order, OrderLineItem, OrderMaterialUse, OrderStage, AppState, Product, Delivery } from "../types";
import { Modal, Btn, Field, inputCls, selectCls, Select, SearchInput, PageHeader, ConfirmDialog } from "../components/ui";
import { STAGES, type StageInfo } from "../config/stages";
import {
  METERS_PER_PC, BOM_ROLE_LABEL, incomingQty,
  suggestBatchMaterials, type BomLine,
} from "../lib/productionNeed";
const PRIORITIES = [
  { value: "high",   label: "Высокий", icon: "🔴", color: "text-red-600",   bg: "bg-red-50",   border: "border-red-200"  },
  { value: "medium", label: "Средний", icon: "🟡", color: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200"},
  { value: "low",    label: "Низкий",  icon: "🟢", color: "text-gray-500",  bg: "bg-gray-100", border: "border-gray-200" },
];

const SIZE_GRID = ["42", "44", "46", "48", "50", "52"];
const LABOR_PER_PC = 45;
const MARKUP = 2.4;

// ─── Small atoms ─────────────────────────────────────────────────────────────
function StageBadge({ stage }: { stage: OrderStage }) {
  const s = STAGES.find(x => x.key === stage)!;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold rounded-full border uppercase tracking-wide whitespace-nowrap ${s.bg} ${s.color} ${s.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`}/>
      {s.label}
    </span>
  );
}
function PriorityBadge({ priority }: { priority: Order["priority"] }) {
  const p = PRIORITIES.find(x => x.value === priority)!;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border ${p.bg} ${p.color} ${p.border}`}>
      {p.label}
    </span>
  );
}
function StageBar({ stage }: { stage: OrderStage }) {
  const idx = STAGES.findIndex(s => s.key === stage);
  return (
    <div className="flex gap-0.5 mt-2">
      {STAGES.map((s, i) => (
        <div key={s.key} className="flex-1 h-1.5 rounded-full transition-all duration-300"
          style={{ background: i < idx ? "#C4B5FD" : i === idx ? "#7C3AED" : "#E5E7EB" }}/>
      ))}
    </div>
  );
}

// ─── Empty form ───────────────────────────────────────────────────────────────
const EMPTY_LINE = (): OrderLineItem => ({
  id: `li${Date.now()}${Math.random()}`, name: "", article: "", fabric: "", color: "",
  size: "", qty: 10, unit: "шт.", unitCost: 0, unitPrice: 0,
});
const EMPTY_ORDER: Omit<Order, "id"> = {
  ref: "", clientName: "", clientContact: "", article: "", productName: "", fabric: "",
  color: "", totalQty: 0, unitCost: 0, unitPrice: 0, stage: "request", priority: "medium",
  createdAt: new Date().toISOString().slice(0, 10), dueDate: "", notes: "",
  linkedProductIds: [], materialsUsed: [], sampleVersion: 0, managerId: "",
  lineItems: [EMPTY_LINE()],
};

function AIAssistant({ fabric, color, qty, clientName, dueDate, productName, products, orders, deliveries, materialsUsed, currency, onApply, onApplyMaterials }: {
  fabric: string; color: string; qty: number; clientName: string; dueDate: string; productName: string;
  products: Product[]; orders: Order[]; deliveries: Delivery[]; materialsUsed: OrderMaterialUse[];
  currency: string;
  onApply: (cost: number, price: number) => void;
  onApplyMaterials: (lines: BomLine[]) => void;
}) {
  const bom = suggestBatchMaterials(productName, fabric, color, qty, products);
  const picked = materialsUsed.filter(m => m.qty > 0);
  const costLines = picked.length
    ? picked.map(m => {
        const p = products.find(x => x.id === m.productId);
        return p ? { name: p.name, qty: m.qty, unit: p.unit, sum: m.qty * p.costPrice, short: m.qty > p.stock + incomingQty(deliveries, p.id) } : null;
      }).filter(Boolean) as { name: string; qty: number; unit: string; sum: number; short: boolean }[]
    : bom.map(line => {
        const p = products.find(x => x.id === line.productId)!;
        const incoming = incomingQty(deliveries, p.id);
        return { name: p.name, qty: line.qty, unit: p.unit, sum: line.qty * p.costPrice, short: line.qty > p.stock + incoming };
      });
  const materialCost = costLines.reduce((a, l) => a + l.sum, 0);
  const fabricCost = qty > 0 ? Math.round(materialCost / qty) : 0;
  const cost = fabricCost > 0 ? fabricCost + LABOR_PER_PC : 0;
  const similar = orders.filter(o => {
    if (!fabric && !productName) return false;
    const fw = fabric.toLowerCase().slice(0, 6);
    const pw = productName.toLowerCase().slice(0, 8);
    return (fw.length >= 4 && o.fabric.toLowerCase().includes(fw)) ||
      (pw.length >= 4 && o.productName.toLowerCase().includes(pw));
  }).slice(0, 4);
  const fromHistory = similar.length
    ? similar.map(o => o.unitPrice).sort((a, b) => a - b)[Math.floor(similar.length / 2)]
    : 0;
  const urgent = dueDate ? (new Date(dueDate).getTime() - Date.now()) / 86400000 < 14 : false;
  let price = fromHistory || (cost > 0 ? Math.round(cost * MARKUP) : 0);
  if (urgent && price) price = Math.round(price * 1.2);
  const shortLines = costLines.filter(l => l.short);
  const daysLeft = dueDate ? Math.ceil((new Date(dueDate).getTime() - Date.now()) / 86400000) : null;
  const meters = Math.round(qty * METERS_PER_PC * 10) / 10;

  const tips = [
    !fabric.trim() && !productName.trim() && "Укажите модель и ткань на вкладке «Основное» — подберём расход со склада.",
    qty > 0 && `На ${qty} шт. норма ткани ≈ ${meters.toLocaleString("ru-RU")} м (${METERS_PER_PC.toLocaleString("ru-RU")} м/шт), плюс подкладка, нитки и фурнитура по типу изделия.`,
    cost > 0 && `Себестоимость ≈ ${cost.toLocaleString("ru-RU")} ${currency}/шт. (материалы ${fabricCost.toLocaleString("ru-RU")} + пошив ${LABOR_PER_PC}).`,
    price > 0 && `Цена клиенту ≈ ${price.toLocaleString("ru-RU")} ${currency}/шт.${fromHistory ? " — по похожим партиям" : " — наценка 2,4 к себестоимости"}${urgent ? ", плюс 20% за срок < 14 дней" : ""}.`,
    daysLeft !== null && daysLeft < 0 && "Срок уже прошёл.",
    clientName && similar.some(o => o.clientName === clientName) && `Клиент «${clientName}» уже заказывал похожее — можно опереться на прошлую цену.`,
  ].filter(Boolean) as string[];

  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: "rgba(124,58,237,0.2)", background: "linear-gradient(135deg, rgba(124,58,237,0.03), rgba(139,92,246,0.06))" }}>
      <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: "rgba(124,58,237,0.12)" }}>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: "linear-gradient(135deg, #7C3AED, #8B5CF6)" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} strokeLinecap="round" className="w-3.5 h-3.5">
            <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z M12 8v4l3 3"/>
          </svg>
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">ИИ-Ассистент</p>
          <p className="text-[10px] text-gray-400">Раскрой · подкладка · фурнитура · цена партии</p>
        </div>
      </div>
      <div className="p-4 flex flex-col gap-2.5">
        {tips.map((t, i) => (
          <div key={i} className="flex items-start gap-2.5 text-xs text-gray-700">
            <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold"
              style={{ background: "rgba(124,58,237,0.1)", color: "#7C3AED" }}>{i + 1}</span>
            <span>{t}</span>
          </div>
        ))}
        {bom.length > 0 && (
          <div className="rounded-lg border border-violet-100 bg-white/70 overflow-hidden mt-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 px-3 py-1.5">Расход на партию</p>
            {bom.map(line => {
              const p = products.find(x => x.id === line.productId);
              if (!p) return null;
              const incoming = incomingQty(deliveries, p.id);
              const cover = p.stock + incoming;
              const short = line.qty > cover;
              return (
                <div key={line.productId} className="flex items-center gap-2 px-3 py-1.5 border-t border-violet-50 text-xs">
                  <span className="text-[10px] font-semibold text-violet-700 w-20 shrink-0">{BOM_ROLE_LABEL[line.role]}</span>
                  <span className="flex-1 min-w-0 truncate text-gray-800">{p.name}</span>
                  <span className={`tabular-nums shrink-0 ${short ? "text-red-600 font-semibold" : "text-gray-600"}`}>
                    {line.qty.toLocaleString("ru-RU")} {p.unit}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {shortLines.length > 0 && (
          <p className="text-xs text-red-600 leading-relaxed">
            Не хватает: {shortLines.map(l => l.name).join(", ")}. Сначала докупите в ИИ-закупках, иначе раскрой встанет.
          </p>
        )}
        {bom.length > 0 && (
          <button type="button" onClick={() => onApplyMaterials(bom)}
            className="w-full py-2 text-xs font-bold rounded-lg transition-all hover:opacity-90"
            style={{ background: "rgba(124,58,237,0.1)", color: "#7C3AED" }}>
            Подобрать материалы на пошив →
          </button>
        )}
        {cost > 0 && (
          <button type="button" onClick={() => onApply(cost, price)}
            className="w-full py-2 text-xs font-bold rounded-lg transition-all hover:opacity-90 border border-violet-100 text-violet-800 bg-white">
            Подставить {cost.toLocaleString("ru-RU")} / {price.toLocaleString("ru-RU")} {currency} в сетку →
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Line items editor ────────────────────────────────────────────────────────
function fillSizeGrid(items: OrderLineItem[], d?: Partial<OrderLineItem>): OrderLineItem[] {
  const t = items[0] ?? EMPTY_LINE();
  return SIZE_GRID.map(sz => ({
    ...EMPTY_LINE(),
    name: t.name || d?.name || "",
    article: t.article || d?.article || "",
    fabric: t.fabric || d?.fabric || "",
    color: t.color || d?.color || "",
    size: sz,
    qty: t.qty || 10,
    unitCost: t.unitCost || d?.unitCost || 0,
    unitPrice: t.unitPrice || d?.unitPrice || 0,
  }));
}

function LineItemsEditor({ items, onChange, currency, defaults }: {
  items: OrderLineItem[]; onChange: (items: OrderLineItem[]) => void; currency: string;
  defaults?: Partial<OrderLineItem>;
}) {
  const updItem = (id: string, patch: Partial<OrderLineItem>) =>
    onChange(items.map(it => it.id === id ? { ...it, ...patch } : it));
  const add = () => onChange([...items, EMPTY_LINE()]);
  const remove = (id: string) => onChange(items.filter(it => it.id !== id));
  const total = items.reduce((a, it) => a + it.qty * it.unitPrice, 0);
  const totalCost = items.reduce((a, it) => a + it.qty * it.unitCost, 0);
  const totalQty = items.reduce((a, it) => a + it.qty, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">Размерная сетка партии</p>
        <div className="flex gap-2">
          <button onClick={() => onChange(fillSizeGrid(items, defaults))}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all">
            Заполнить 42–52
          </button>
          <button onClick={add}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all"
            style={{ background: "rgba(124,58,237,0.08)", color: "#7C3AED" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="w-3 h-3"><path d="M12 5v14M5 12h14"/></svg>
            Добавить размер
          </button>
        </div>
      </div>

      <div className="rounded-xl border overflow-x-auto" style={{ borderColor: "rgba(124,58,237,0.1)" }}>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ background: "rgba(244,243,255,0.8)" }}>
              {["Наименование", "Артикул", "Ткань / Цвет", "Размер", "Ед.", "Кол-во", "Себест.", "Цена", "Сумма", ""].map(h => (
                <th key={h} className="text-left px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {items.map((it, idx) => (
              <tr key={it.id} className="group">
                <td className="px-2 py-1.5">
                  <input value={it.name} onChange={e => updItem(it.id, { name: e.target.value })}
                    placeholder={`Позиция ${idx + 1}`}
                    className="w-full min-w-[120px] px-2 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-gray-400"/>
                </td>
                <td className="px-2 py-1.5">
                  <input value={it.article} onChange={e => updItem(it.id, { article: e.target.value })}
                    placeholder="АРТ-001" className="w-20 px-2 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-gray-400"/>
                </td>
                <td className="px-2 py-1.5">
                  <div className="flex gap-1">
                    <input value={it.fabric} onChange={e => updItem(it.id, { fabric: e.target.value })}
                      placeholder="Ткань" className="w-24 px-2 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-gray-400"/>
                    <input value={it.color} onChange={e => updItem(it.id, { color: e.target.value })}
                      placeholder="Цвет" className="w-20 px-2 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-gray-400"/>
                  </div>
                </td>
                <td className="px-2 py-1.5">
                  <Select value={it.size || ""} onChange={v => updItem(it.id, { size: v })}
                    options={[{ value: "", label: "—" }, ...SIZE_GRID.map(sz => ({ value: sz, label: sz }))]}
                    className="w-16"/>
                </td>
                <td className="px-2 py-1.5">
                  <Select value={it.unit} onChange={v => updItem(it.id, { unit: v })}
                    options={["шт.", "м", "рул.", "уп.", "кг"].map(u => ({ value: u, label: u }))}
                    className="w-20"/>
                </td>
                <td className="px-2 py-1.5">
                  <input type="number" min={1} value={it.qty || ""} onChange={e => updItem(it.id, { qty: +e.target.value })}
                    className="w-16 px-2 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-gray-400 text-right tabular-nums"/>
                </td>
                <td className="px-2 py-1.5">
                  <input type="number" min={0} value={it.unitCost || ""} onChange={e => updItem(it.id, { unitCost: +e.target.value })}
                    className="w-20 px-2 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-gray-400 text-right tabular-nums"/>
                </td>
                <td className="px-2 py-1.5">
                  <input type="number" min={0} value={it.unitPrice || ""} onChange={e => updItem(it.id, { unitPrice: +e.target.value })}
                    className="w-20 px-2 py-1.5 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-gray-400 text-right tabular-nums"/>
                </td>
                <td className="px-3 py-1.5 font-bold text-gray-900 tabular-nums whitespace-nowrap">
                  {(it.qty * it.unitPrice).toLocaleString("ru-RU")} {currency}
                </td>
                <td className="px-2 py-1.5">
                  {items.length > 1 && (
                    <button onClick={() => remove(it.id)}
                      className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-md flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-3.5 h-3.5">
                        <path d="M18 6 6 18M6 6l12 12"/>
                      </svg>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ background: "rgba(244,243,255,0.6)" }}>
              <td colSpan={6} className="px-3 py-2.5 text-xs font-semibold text-gray-500">Партия {totalQty} шт. · {items.length} размер{items.length === 1 ? "" : "ов"}</td>
              <td className="px-3 py-2.5 text-xs font-bold text-gray-700 tabular-nums">{totalCost.toLocaleString("ru-RU")} {currency}</td>
              <td className="px-3 py-2.5"/>
              <td className="px-3 py-2.5 text-sm font-bold text-gray-900 tabular-nums">{total.toLocaleString("ru-RU")} {currency}</td>
              <td/>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

const FINISHED_CATEGORY = "Готовые изделия";

function usedFromOrder(o: Pick<Order, "linkedProductIds" | "materialsUsed">): OrderMaterialUse[] {
  if (o.materialsUsed?.length) return o.materialsUsed;
  return (o.linkedProductIds ?? []).map(productId => ({ productId, qty: 0 }));
}

function MaterialsPicker({ products, used, onChange, currency, suggest }: {
  products: Product[]; used: OrderMaterialUse[];
  onChange: (next: OrderMaterialUse[]) => void; currency: string;
  suggest?: BomLine[];
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");

  const stock = products.filter(p => p.category !== FINISHED_CATEGORY);
  const cats = [...new Set(stock.map(p => p.category))];
  const selectedIds = new Set(used.map(m => m.productId));
  const available = stock.filter(p => {
    if (selectedIds.has(p.id)) return false;
    const q = query.trim().toLowerCase();
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    const matchC = cat === "all" || p.category === cat;
    return matchQ && matchC;
  });

  const add = (id: string) => {
    if (!id || selectedIds.has(id)) return;
    onChange([...used, { productId: id, qty: 0 }]);
    setQuery("");
  };
  const setQty = (id: string, qty: number) =>
    onChange(used.map(m => m.productId === id ? { ...m, qty } : m));
  const remove = (id: string) => onChange(used.filter(m => m.productId !== id));

  const totalCost = used.reduce((s, m) => {
    const p = products.find(x => x.id === m.productId);
    return s + (p ? m.qty * p.costPrice : 0);
  }, 0);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="text-sm font-semibold text-gray-800">Материалы на пошив партии</p>
            <p className="text-xs text-gray-500 mt-0.5">Выберите со склада ткани, нитки и фурнитуру, которые пойдут в эту партию — и укажите расход.</p>
          </div>
          {suggest && suggest.length > 0 && (
            <button type="button"
              onClick={() => onChange(suggest.map(s => ({ productId: s.productId, qty: s.qty })))}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0"
              style={{ background: "rgba(124,58,237,0.1)", color: "#7C3AED" }}>
              Подобрать расход ИИ
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <input
          className={inputCls}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Найти по названию или артикулу…"
        />
        <div className="flex gap-1.5 flex-wrap">
          <button type="button" onClick={() => setCat("all")}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${cat === "all" ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200"}`}>
            Все
          </button>
          {cats.map(c => (
            <button key={c} type="button" onClick={() => setCat(c)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${cat === c ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200"}`}>
              {c}
            </button>
          ))}
        </div>
        <Select
          value=""
          onChange={add}
          placeholder={available.length ? "Добавить материал со склада…" : "Все подходящие материалы уже добавлены"}
          disabled={available.length === 0}
          options={available.map(p => ({
            value: p.id,
            label: `${p.name} · ${p.sku} · остаток ${p.stock} ${p.unit}`,
          }))}
        />
      </div>

      {used.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 px-4 py-8 text-center">
          <p className="text-sm text-gray-500">Пока ничего не выбрано</p>
          <p className="text-xs text-gray-400 mt-1">Откройте список выше и добавьте ткань, нитки или фурнитуру.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50">
                {["Материал", "На складе", "Расход на партию", "Сумма", ""].map(h => (
                  <th key={h} className="text-left px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {used.map(m => {
                const p = products.find(x => x.id === m.productId);
                if (!p) return null;
                const line = m.qty * p.costPrice;
                const short = m.qty > 0 && m.qty > p.stock;
                return (
                  <tr key={m.productId}>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-gray-900">{p.name}</p>
                      <p className="text-[10px] text-gray-400">{p.sku} · {p.category}</p>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-gray-600 whitespace-nowrap">
                      {p.stock} {p.unit}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number" min={0} step="0.1"
                          value={m.qty || ""}
                          onChange={e => setQty(m.productId, +e.target.value || 0)}
                          placeholder="0"
                          className={`w-24 px-2 py-1.5 text-xs rounded-lg border text-right tabular-nums focus:outline-none focus:border-gray-400 ${short ? "border-red-300 bg-red-50" : "border-gray-200"}`}
                        />
                        <span className="text-gray-400">{p.unit}</span>
                      </div>
                      {short && <p className="text-[10px] text-red-500 mt-0.5">Не хватает на складе</p>}
                    </td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums text-gray-900 whitespace-nowrap">
                      {m.qty > 0 ? `${line.toLocaleString("ru-RU")} ${currency}` : "—"}
                    </td>
                    <td className="px-2 py-2.5">
                      <button type="button" onClick={() => remove(m.productId)}
                        className="w-7 h-7 rounded-md flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-3.5 h-3.5">
                          <path d="M18 6 6 18M6 6l12 12"/>
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50">
                <td colSpan={3} className="px-3 py-2.5 text-xs font-semibold text-gray-500">
                  {used.length} материал{used.length === 1 ? "" : used.length < 5 ? "а" : "ов"} на пошив
                </td>
                <td className="px-3 py-2.5 text-sm font-bold tabular-nums text-gray-900">
                  {totalCost.toLocaleString("ru-RU")} {currency}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Kanban column ────────────────────────────────────────────────────────────
function KanbanCol({ stage, orders, currency, onOpen, onAdvance }: {
  stage: StageInfo; orders: Order[]; currency: string;
  onOpen: (o: Order) => void; onAdvance: (o: Order) => void;
}) {
  const total = orders.reduce((a, o) => a + o.totalQty * o.unitPrice, 0);
  return (
    <div className="flex flex-col min-w-[220px] w-[240px] xl:flex-1 xl:w-auto xl:min-w-[180px]">
      <div className="flex items-center gap-2 mb-2.5 px-1">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: stage.hex }}/>
        <span className="text-xs font-bold text-gray-700">{stage.label}</span>
        <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">{orders.length}</span>
      </div>
      {total > 0 && <p className="text-[10px] text-gray-400 px-1 mb-2">{total.toLocaleString("ru-RU")} {currency}</p>}
      <div className="flex flex-col gap-2 min-h-[80px]">
        {orders.map(o => {
          const overdue = o.dueDate && new Date(o.dueDate) < new Date() && o.stage !== "payment";
          const nextIdx = STAGES.findIndex(s => s.key === o.stage) + 1;
          const nextStage = STAGES[nextIdx];
          return (
            <div key={o.id}
              onClick={() => onOpen(o)}
              className="bg-white rounded-xl border p-3 cursor-pointer hover:shadow-md transition-all group"
              style={{ borderColor: overdue ? "rgba(239,68,68,0.3)" : "rgba(124,58,237,0.1)", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-mono text-[10px] font-bold text-gray-700">{o.ref}</span>
                <PriorityBadge priority={o.priority}/>
              </div>
              <p className="text-xs font-semibold text-gray-900 leading-snug mb-1 line-clamp-2">{o.productName}</p>
              <p className="text-[10px] text-gray-400 mb-2.5">{o.clientName} · партия {o.totalQty} шт.</p>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900 tabular-nums">{(o.totalQty * o.unitPrice).toLocaleString("ru-RU")} {currency}</span>
                {overdue && <span className="text-[10px] text-red-500 font-semibold">просрочен</span>}
                {!overdue && o.dueDate && <span className="text-[10px] text-gray-400">{o.dueDate}</span>}
              </div>
              {nextStage && (
                <button onClick={e => { e.stopPropagation(); onAdvance(o); }}
                  className="mt-2 w-full py-1.5 text-[10px] font-semibold rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                  style={{ background: `rgba(${stage.hex === "#10B981" ? "16,185,129" : "124,58,237"},0.08)`, color: stage.hex }}>
                  → {nextStage.label}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
type SortField = "ref" | "clientName" | "totalQty" | "amount" | "dueDate" | "createdAt";
type View = "table" | "kanban";

export default function Orders({ state, setOrders, onOpenDoc }: {
  state: AppState; setOrders: (o: Order[]) => void; onOpenDoc?: (id: string) => void;
}) {
  const { orders, users, products, currency, deliveries } = state;

  // ── Filters
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<OrderStage | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | "high" | "medium" | "low">("all");
  const [managerFilter, setManagerFilter] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortAsc, setSortAsc] = useState(false);

  // ── View / modal
  const [view, setView] = useState<View>("table");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formTab, setFormTab] = useState<"main" | "items" | "materials" | "ai">("main");
  const [form, setForm] = useState<Omit<Order, "id">>(EMPTY_ORDER);
  const [confirmDelete, setConfirmDelete] = useState<Order | null>(null);

  const activeFiltersCount = [
    priorityFilter !== "all", managerFilter !== "all", overdueOnly, dateFrom, dateTo, amountMin, amountMax
  ].filter(Boolean).length;

  // ── Derived data
  const now = new Date();
  const filtered = useMemo(() => {
    let list = orders.filter(o => {
      const q = search.toLowerCase();
      const amt = o.totalQty * o.unitPrice;
      const overdue = o.dueDate && new Date(o.dueDate) < now && o.stage !== "payment";
      return (
        (!search || o.clientName.toLowerCase().includes(q) || o.ref.toLowerCase().includes(q) ||
          o.productName.toLowerCase().includes(q) || o.article.toLowerCase().includes(q) || o.fabric.toLowerCase().includes(q)) &&
        (stageFilter === "all" || o.stage === stageFilter) &&
        (priorityFilter === "all" || o.priority === priorityFilter) &&
        (managerFilter === "all" || o.managerId === managerFilter) &&
        (!overdueOnly || overdue) &&
        (!dateFrom || o.createdAt >= dateFrom) &&
        (!dateTo || o.createdAt <= dateTo) &&
        (!amountMin || amt >= +amountMin) &&
        (!amountMax || amt <= +amountMax)
      );
    });
    list.sort((a, b) => {
      let av: string | number = 0, bv: string | number = 0;
      if (sortField === "amount") { av = a.totalQty * a.unitPrice; bv = b.totalQty * b.unitPrice; }
      else if (sortField === "ref") { av = a.ref; bv = b.ref; }
      else if (sortField === "clientName") { av = a.clientName; bv = b.clientName; }
      else if (sortField === "totalQty") { av = a.totalQty; bv = b.totalQty; }
      else if (sortField === "dueDate") { av = a.dueDate; bv = b.dueDate; }
      else if (sortField === "createdAt") { av = a.createdAt; bv = b.createdAt; }
      if (av < bv) return sortAsc ? -1 : 1;
      if (av > bv) return sortAsc ? 1 : -1;
      return 0;
    });
    return list;
  }, [orders, search, stageFilter, priorityFilter, managerFilter, overdueOnly, dateFrom, dateTo, amountMin, amountMax, sortField, sortAsc]);

  // KPIs
  const totalRevenue = orders.filter(o => o.stage === "payment").reduce((a, o) => a + o.totalQty * o.unitPrice, 0);
  const inProduction = orders.filter(o => ["materials","sewing","finishing"].includes(o.stage)).length;
  const overdueCount = orders.filter(o => o.dueDate && new Date(o.dueDate) < now && o.stage !== "payment").length;
  const pendingValue = filtered.filter(o => o.stage !== "payment").reduce((a, o) => a + o.totalQty * o.unitPrice, 0);

  // ── Handlers
  const sort = (f: SortField) => { if (sortField === f) setSortAsc(a => !a); else { setSortField(f); setSortAsc(true); } };

  const openAdd = () => {
    setForm({ ...EMPTY_ORDER, managerId: state.currentUser?.id ?? "", lineItems: fillSizeGrid([], { qty: 10 }) });
    setEditId(null); setFormTab("main"); setShowForm(true);
  };
  const openEdit = (o: Order) => {
    const materialsUsed = usedFromOrder(o);
    setForm({
      ref: o.ref, clientName: o.clientName, clientContact: o.clientContact, article: o.article,
      productName: o.productName, fabric: o.fabric, color: o.color, totalQty: o.totalQty,
      unitCost: o.unitCost, unitPrice: o.unitPrice, stage: o.stage, priority: o.priority,
      createdAt: o.createdAt, dueDate: o.dueDate, notes: o.notes,
      linkedProductIds: materialsUsed.map(m => m.productId),
      materialsUsed,
      sampleVersion: o.sampleVersion, managerId: o.managerId,
      lineItems: o.lineItems?.length ? o.lineItems : [EMPTY_LINE()],
    });
    setEditId(o.id); setFormTab("main"); setShowForm(true);
  };

  const save = () => {
    if (!form.clientName || !form.productName) return;
    const items = (form.lineItems ?? []).map(it => ({
      ...it,
      name: it.name || form.productName,
      article: it.article || form.article,
      fabric: it.fabric || form.fabric,
      color: it.color || form.color,
    }));
    const totalQty = items.reduce((a, it) => a + it.qty, 0) || form.totalQty;
    const totalAmt = items.reduce((a, it) => a + it.qty * it.unitPrice, 0);
    const totalCost = items.reduce((a, it) => a + it.qty * it.unitCost, 0);
    const unitPrice = totalQty > 0 ? Math.round(totalAmt / totalQty) : form.unitPrice;
    const unitCost = totalQty > 0 ? Math.round(totalCost / totalQty) : form.unitCost;
    const newRef = form.ref || `ЗКЗ-${new Date().getFullYear()}-${String(orders.length + 1).padStart(3, "0")}`;
    const materialsUsed = form.materialsUsed ?? [];
    const saved: Order = {
      ...form,
      lineItems: items,
      materialsUsed,
      linkedProductIds: materialsUsed.map(m => m.productId),
      ref: newRef, totalQty, unitCost, unitPrice, id: editId ?? `o${Date.now()}`,
    };
    setOrders(editId ? orders.map(o => o.id === editId ? saved : o) : [...orders, saved]);
    setShowForm(false);
  };

  const remove = (id: string) => { setOrders(orders.filter(o => o.id !== id)); setConfirmDelete(null); };

  const advanceStage = (o: Order) => {
    const idx = STAGES.findIndex(s => s.key === o.stage);
    if (idx < STAGES.length - 1) {
      const nextStageKey = STAGES[idx + 1].key;
      const tlEvent = {
        id: `ev${Date.now()}`,
        type: "stage_changed" as const,
        date: new Date().toISOString().slice(0, 10),
        actorName: state.currentUser?.name ?? "Система",
        stageFrom: o.stage,
        stageTo: nextStageKey,
      };
      const updated = { ...o, stage: nextStageKey, timeline: [...(o.timeline ?? []), tlEvent] };
      setOrders(orders.map(x => x.id === o.id ? updated : x));
    }
  };

  const upd = <K extends keyof typeof form>(k: K, v: typeof form[K]) => setForm(f => ({ ...f, [k]: v }));

  const SortTh = ({ field, label }: { field: SortField; label: string }) => (
    <th className="text-left px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 cursor-pointer select-none hover:text-gray-700 transition-colors whitespace-nowrap"
      onClick={() => sort(field)}>
      {label}{sortField === field ? (sortAsc ? " ↑" : " ↓") : ""}
    </th>
  );

  const resetFilters = () => {
    setPriorityFilter("all"); setManagerFilter("all"); setOverdueOnly(false);
    setDateFrom(""); setDateTo(""); setAmountMin(""); setAmountMax("");
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Заказы производства"
        sub={`${orders.length} партий · ${inProduction} в производстве${overdueCount > 0 ? ` · ⚠ ${overdueCount} просрочено` : ""}`}
        action={
          <div className="flex gap-2 flex-wrap">
            <div className="flex bg-white border rounded-lg overflow-hidden" style={{ borderColor: "rgba(124,58,237,0.15)" }}>
              {(["table", "kanban"] as View[]).map(v => (
                <button key={v} onClick={() => setView(v)}
                  className="px-3 py-1.5 text-xs font-semibold transition-all"
                  style={view === v ? { background: "linear-gradient(135deg,#7C3AED,#8B5CF6)", color: "white" } : { color: "#6B7280" }}>
                  {v === "table" ? "Таблица" : "Kanban"}
                </button>
              ))}
            </div>
            <Btn onClick={openAdd}>+ Новая партия</Btn>
          </div>
        }
      />

      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Всего партий", value: orders.length, sub: "в системе", accent: false },
          { label: "В производстве", value: inProduction, sub: "активных", accent: false },
          { label: "Оплачено", value: `${totalRevenue.toLocaleString("ru-RU")} ${currency}`, sub: "выручка", accent: true },
          { label: "Просрочено", value: overdueCount, sub: "требуют внимания", red: true },
        ].map((m, i) => (
          <div key={i} className="rounded-xl p-4 border"
            style={m.accent
              ? { background: "linear-gradient(135deg,#7C3AED,#8B5CF6)", borderColor: "transparent", boxShadow: "0 4px 16px rgba(124,58,237,0.25)" }
              : { background: "white", borderColor: "rgba(124,58,237,0.1)", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
            <p className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${m.accent ? "text-white/60" : "text-gray-400"}`}>{m.label}</p>
            <p className={`text-2xl font-bold mt-1 tabular-nums ${m.accent ? "text-white" : (m as any).red && overdueCount > 0 ? "text-red-500" : "text-gray-900"}`}>{m.value}</p>
            <p className={`text-xs mt-0.5 ${m.accent ? "text-white/60" : "text-gray-400"}`}>{m.sub}</p>
          </div>
        ))}
      </div>

      {/* Stage pipeline tabs */}
      <div className="overflow-x-auto pb-1">
        <div className="flex gap-1.5 min-w-max">
          <button onClick={() => setStageFilter("all")}
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all"
            style={stageFilter === "all" ? { background: "linear-gradient(135deg,#7C3AED,#8B5CF6)", color: "white", borderColor: "transparent" } : { background: "white", color: "#6B7280", borderColor: "#E5E7EB" }}>
            Все <span className="ml-1 opacity-60">{orders.length}</span>
          </button>
          {STAGES.map(s => {
            const cnt = orders.filter(o => o.stage === s.key).length;
            const active = stageFilter === s.key;
            return (
              <button key={s.key} onClick={() => setStageFilter(s.key)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all ${active ? `${s.bg} ${s.color} ${s.border}` : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"}`}>
                <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${s.dot}`}/>
                {s.label} <span className="ml-1 opacity-60">{cnt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-col gap-2">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Найти клиента, артикул, изделие или ткань…"
          found={filtered.length}
          total={orders.length}
          idleHint={`${orders.length} партий в работе`}
        />
        <div className="flex gap-3 flex-wrap items-center">
          <button onClick={() => setFiltersOpen(o => !o)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-all"
            style={filtersOpen || activeFiltersCount > 0
              ? { background: "rgba(124,58,237,0.08)", borderColor: "rgba(124,58,237,0.25)", color: "#7C3AED" }
              : { background: "white", borderColor: "#E5E7EB", color: "#6B7280" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-3.5 h-3.5">
              <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>
            </svg>
            Фильтры
            {activeFiltersCount > 0 && (
              <span className="w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center"
                style={{ background: "#7C3AED", color: "white" }}>{activeFiltersCount}</span>
            )}
          </button>
          {pendingValue > 0 && (
            <span className="text-xs text-gray-400">Сумма: <span className="font-bold text-gray-700">{pendingValue.toLocaleString("ru-RU")} {currency}</span></span>
          )}
        </div>

        {/* Advanced filters panel */}
        {filtersOpen && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.06)" }}>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">Приоритет</label>
              <Select value={priorityFilter} onChange={v => setPriorityFilter(v as typeof priorityFilter)}
                options={[{ value: "all", label: "Все" }, ...PRIORITIES.map(p => ({ value: p.value, label: p.label }))]} />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">Менеджер</label>
              <Select value={managerFilter} onChange={setManagerFilter}
                options={[{ value: "all", label: "Все" }, ...users.map(u => ({ value: u.id, label: u.active ? u.name : `${u.name} (неактивен)` }))]} />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">Дата создания — от</label>
              <input type="date" className={inputCls} value={dateFrom} onChange={e => setDateFrom(e.target.value)}/>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">Дата создания — до</label>
              <input type="date" className={inputCls} value={dateTo} onChange={e => setDateTo(e.target.value)}/>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">Сумма от (Br)</label>
              <input type="number" className={inputCls} placeholder="0" value={amountMin} onChange={e => setAmountMin(e.target.value)}/>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">Сумма до (Br)</label>
              <input type="number" className={inputCls} placeholder="∞" value={amountMax} onChange={e => setAmountMax(e.target.value)}/>
            </div>
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)}
                  className="w-4 h-4 rounded accent-gray-800"/>
                <span className="text-sm text-gray-700 font-medium">Только просроченные</span>
              </label>
            </div>
            {activeFiltersCount > 0 && (
              <div className="flex items-end">
                <button onClick={resetFilters} className="text-xs font-semibold text-rose-500 hover:text-rose-700 transition-colors">
                  Сбросить фильтры
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Table view */}
      {view === "table" && (
        <div className="bg-white rounded-xl border overflow-hidden"
          style={{ borderColor: "rgba(124,58,237,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "rgba(244,243,255,0.7)", borderBottom: "1px solid rgba(124,58,237,0.08)" }}>
                  <SortTh field="ref" label="Заказ"/>
                  <SortTh field="clientName" label="Клиент"/>
                  <th className="text-left px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Изделие / Ткань</th>
                  <SortTh field="totalQty" label="Партия"/>
                  <SortTh field="amount" label="Сумма"/>
                  <th className="text-left px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Маржа</th>
                  <SortTh field="dueDate" label="Срок"/>
                  <th className="text-left px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Статус</th>
                  <th className="text-left px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Приоритет</th>
                  <th className="px-4 py-3"/>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={10} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth={1.5} strokeLinecap="round" className="w-5 h-5">
                          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
                        </svg>
                      </div>
                      <p className="text-gray-400 text-sm">{search ? `Ничего не найдено по запросу «${search}»` : "Заказы не найдены"}</p>
                      {activeFiltersCount > 0 && <button onClick={resetFilters} className="text-xs text-gray-600 font-semibold">Сбросить фильтры</button>}
                    </div>
                  </td></tr>
                ) : filtered.map(o => {
                  const overdue = o.dueDate && new Date(o.dueDate) < now && o.stage !== "payment";
                  const amt = o.totalQty * o.unitPrice;
                  const margin = o.unitPrice > 0 ? Math.round(((o.unitPrice - o.unitCost) / o.unitPrice) * 100) : 0;
                  const manager = users.find(u => u.id === o.managerId);
                  return (
                    <tr key={o.id} onClick={() => onOpenDoc?.(o.id)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer group"
                      style={overdue ? { background: "rgba(254,242,242,0.5)" } : {}}>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-xs font-bold text-gray-700">{o.ref}</span>
                        {o.lineItems && o.lineItems.length > 1 && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 font-bold">{o.lineItems.length} поз.</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-gray-900 text-sm">{o.clientName}</p>
                        <p className="text-[10px] text-gray-400">{manager?.name ?? o.clientContact}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-sm text-gray-700 font-medium max-w-[180px] truncate">{o.productName}</p>
                        <p className="text-[10px] text-gray-400">{o.fabric} {o.color && `· ${o.color}`}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-sm font-bold text-gray-900 tabular-nums">
                        {o.totalQty}<span className="text-gray-400 font-normal text-xs"> шт.</span>
                        {o.lineItems && o.lineItems.some(it => it.size) && (
                          <p className="text-[9px] text-gray-400 font-normal mt-0.5">
                            {o.lineItems.filter(it => it.size).map(it => `${it.size}×${it.qty}`).join(" · ")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-sm text-gray-900 tabular-nums whitespace-nowrap">
                        {amt.toLocaleString("ru-RU")} {currency}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`text-xs font-bold tabular-nums ${margin >= 30 ? "text-emerald-600" : margin >= 10 ? "text-amber-600" : "text-red-500"}`}>
                          {margin}%
                        </span>
                      </td>
                      <td className={`px-4 py-3.5 text-xs whitespace-nowrap ${overdue ? "text-red-500 font-bold" : "text-gray-400"}`}>
                        {o.dueDate || "—"}{overdue && " ⚠"}
                      </td>
                      <td className="px-4 py-3.5"><StageBadge stage={o.stage}/></td>
                      <td className="px-4 py-3.5"><PriorityBadge priority={o.priority}/></td>
                      <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          {onOpenDoc && (
                            <button onClick={() => onOpenDoc(o.id)} title="Открыть документ"
                              className="text-xs text-gray-500 hover:text-gray-700 font-medium px-2 py-1 rounded-md hover:bg-gray-100 flex items-center gap-1">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="w-3.5 h-3.5">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8"/>
                              </svg>
                              Документ
                            </button>
                          )}
                          <button onClick={() => openEdit(o)} className="text-xs text-gray-400 hover:text-gray-700 font-medium px-2 py-1 rounded-md hover:bg-gray-100">Ред.</button>
                          <button onClick={() => setConfirmDelete(o)} className="text-xs text-rose-400 hover:text-rose-600 font-medium px-2 py-1 rounded-md hover:bg-red-50">Удал.</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Kanban view */}
      {view === "kanban" && (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-max xl:min-w-0 xl:w-full">
            {STAGES.map(s => (
              <KanbanCol key={s.key}
                stage={s}
                orders={filtered.filter(o => o.stage === s.key)}
                currency={currency}
                onOpen={(o) => onOpenDoc?.(o.id)}
                onAdvance={advanceStage}
              />
            ))}
          </div>
        </div>
      )}

      {/* Order form modal - tabbed */}
      {showForm && (
        <Modal
          title={editId ? `Редактировать ${form.ref || "партию"}` : "Новая партия"}
          onClose={() => setShowForm(false)}
          footer={<>
            <Btn variant="ghost" onClick={() => setShowForm(false)}>Отмена</Btn>
            <Btn onClick={save}>Сохранить партию</Btn>
          </>}
          wide
        >
          {/* Tabs */}
          <div className="flex gap-0 border-b border-gray-100 -mx-6 px-6 mb-5 shrink-0 overflow-x-auto">
            {([
              { id: "main",      label: "Основное",    icon: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" },
              { id: "items",     label: "Сетка",       icon: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 12h6 M9 16h4" },
              { id: "materials", label: "Материалы",   icon: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" },
              { id: "ai",        label: "ИИ-Помощник", icon: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z M12 8v4l3 3" },
            ] as { id: typeof formTab; label: string; icon: string }[]).map(t => (
              <button key={t.id} onClick={() => setFormTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${formTab === t.id ? "border-gray-800 text-gray-900" : "border-transparent text-gray-400 hover:text-gray-700"}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="w-3.5 h-3.5">
                  {t.icon.split(" M").map((d, i) => <path key={i} d={i === 0 ? d : "M" + d}/>)}
                </svg>
                {t.label}
                {t.id === "ai" && <span className="ml-1 text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: "rgba(124,58,237,0.1)", color: "#7C3AED" }}>ИИ</span>}
                {t.id === "items" && form.lineItems && form.lineItems.length > 0 && (
                  <span className="ml-1 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center bg-gray-800 text-white">{form.lineItems.length}</span>
                )}
                {t.id === "materials" && (form.materialsUsed?.length ?? 0) > 0 && (
                  <span className="ml-1 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center bg-gray-800 text-white">{form.materialsUsed!.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* Tab: Main */}
          {formTab === "main" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Клиент *">
                <input className={inputCls} value={form.clientName} onChange={e => upd("clientName", e.target.value)} placeholder="Название компании или ФИО"/>
              </Field>
              <Field label="Контакт / Телефон">
                <input className={inputCls} value={form.clientContact} onChange={e => upd("clientContact", e.target.value)} placeholder="+375 (___) ___-__-__"/>
              </Field>
              <div className="col-span-1 sm:col-span-2">
                <Field label="Модель партии *">
                  <input className={inputCls} value={form.productName} onChange={e => upd("productName", e.target.value)} placeholder="Например: Платье вечернее шёлк, А-силуэт"/>
                </Field>
              </div>
              <Field label="Артикул">
                <input className={inputCls} value={form.article} onChange={e => upd("article", e.target.value)} placeholder="PLT-001-BLK"/>
              </Field>
              <Field label="Цвет">
                <input className={inputCls} value={form.color} onChange={e => upd("color", e.target.value)} placeholder="Чёрный, бордо…"/>
              </Field>
              <div className="col-span-1 sm:col-span-2">
                <Field label="Ткань / состав">
                  <input className={inputCls} value={form.fabric} onChange={e => upd("fabric", e.target.value)} placeholder="Шёлк 100%, ширина 140 см"/>
                </Field>
              </div>
              <Field label="Стадия">
                <Select value={form.stage} onChange={v => upd("stage", v as OrderStage)}
                  options={STAGES.map(s => ({ value: s.key, label: s.label }))} />
              </Field>
              <Field label="Приоритет">
                <Select value={form.priority} onChange={v => upd("priority", v as Order["priority"])}
                  options={PRIORITIES.map(p => ({ value: p.value, label: p.label }))} />
              </Field>
              <Field label="Дата создания">
                <input type="date" className={inputCls} value={form.createdAt} onChange={e => upd("createdAt", e.target.value)}/>
              </Field>
              <Field label="Срок отгрузки">
                <input type="date" className={inputCls} value={form.dueDate} onChange={e => upd("dueDate", e.target.value)}/>
              </Field>
              <Field label="Менеджер">
                <Select value={form.managerId} onChange={v => upd("managerId", v)} placeholder="Выбрать…"
                  options={users.filter(u => u.active || u.id === form.managerId).map(u => ({ value: u.id, label: u.active ? u.name : `${u.name} (неактивен)` }))} />
              </Field>
              <Field label="Версия образца (V)">
                <input className={inputCls} type="number" min={0} value={form.sampleVersion} onChange={e => upd("sampleVersion", +e.target.value)}/>
              </Field>
              <div className="col-span-1 sm:col-span-2">
                <Field label="Примечания / Особые пожелания">
                  <textarea className={inputCls} rows={2} value={form.notes} onChange={e => upd("notes", e.target.value)} placeholder="Размеры 42–52, особые условия, согласования…"/>
                </Field>
              </div>
            </div>
          )}

          {/* Tab: Line items */}
          {formTab === "items" && (
            <div className="flex flex-col gap-4">
              <LineItemsEditor
                items={form.lineItems ?? []}
                onChange={items => upd("lineItems", items)}
                currency={currency}
                defaults={{ name: form.productName, article: form.article, fabric: form.fabric, color: form.color, unitCost: form.unitCost, unitPrice: form.unitPrice }}
              />
              {/* Summary fallback fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-100">
                <Field label="Итого партия (шт.)">
                  <input className={inputCls} type="number" min={0} value={form.totalQty || ""} onChange={e => upd("totalQty", +e.target.value)} placeholder="Авто"/>
                </Field>
                <Field label={`Цена ед. (${currency})`}>
                  <input className={inputCls} type="number" min={0} value={form.unitPrice || ""} onChange={e => upd("unitPrice", +e.target.value)} placeholder="Авто"/>
                </Field>
                <Field label={`Себест. ед. (${currency})`}>
                  <input className={inputCls} type="number" min={0} value={form.unitCost || ""} onChange={e => upd("unitCost", +e.target.value)} placeholder="Авто"/>
                </Field>
              </div>
              <p className="text-[10px] text-gray-400">Если позиции заполнены, итоговые значения рассчитываются автоматически.</p>
            </div>
          )}

          {/* Tab: Materials */}
          {formTab === "materials" && (
            <MaterialsPicker
              products={products}
              used={form.materialsUsed ?? []}
              currency={currency}
              suggest={suggestBatchMaterials(form.productName, form.fabric, form.color, form.totalQty || (form.lineItems?.reduce((a, it) => a + it.qty, 0) ?? 0), products)}
              onChange={next => setForm(f => ({
                ...f,
                materialsUsed: next,
                linkedProductIds: next.map(m => m.productId),
              }))}
            />
          )}

          {/* Tab: AI */}
          {formTab === "ai" && (
            <div className="flex flex-col gap-4">
              <AIAssistant
                fabric={form.fabric}
                color={form.color}
                qty={form.totalQty || (form.lineItems?.reduce((a, it) => a + it.qty, 0) ?? 0)}
                clientName={form.clientName}
                dueDate={form.dueDate}
                productName={form.productName}
                products={products}
                orders={orders}
                deliveries={deliveries}
                materialsUsed={form.materialsUsed ?? []}
                currency={currency}
                onApply={(cost, price) => {
                  setForm(f => ({
                    ...f,
                    unitCost: cost,
                    unitPrice: price,
                    lineItems: (f.lineItems ?? []).map(it => ({ ...it, unitCost: cost, unitPrice: price })),
                  }));
                  setFormTab("items");
                }}
                onApplyMaterials={lines => {
                  setForm(f => ({
                    ...f,
                    materialsUsed: lines.map(l => ({ productId: l.productId, qty: l.qty })),
                    linkedProductIds: lines.map(l => l.productId),
                  }));
                  setFormTab("materials");
                }}
              />
              <div className="rounded-xl border p-4" style={{ borderColor: "rgba(124,58,237,0.12)", background: "rgba(124,58,237,0.02)" }}>
                <p className="text-xs font-bold text-gray-700 mb-3">Похожие заказы в базе</p>
                <div className="flex flex-col gap-2">
                  {orders.filter(o => o.fabric && form.fabric && o.fabric.split(" ")[0] === form.fabric.split(" ")[0] && o.id !== editId).slice(0, 3).map(o => (
                    <div key={o.id} className="flex items-center gap-3 bg-white rounded-lg px-3 py-2.5 border border-gray-100">
                      <span className="font-mono text-[10px] font-bold text-gray-600">{o.ref}</span>
                      <span className="text-xs text-gray-600 flex-1 truncate">{o.productName}</span>
                      <span className="text-xs font-bold tabular-nums text-gray-900">{o.unitPrice.toLocaleString("ru-RU")} {currency}/шт.</span>
                    </div>
                  ))}
                  {orders.filter(o => o.fabric && form.fabric && o.fabric.split(" ")[0] === form.fabric.split(" ")[0]).length === 0 && (
                    <p className="text-xs text-gray-400">Похожих заказов не найдено. Укажите ткань для поиска.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={`Удалить заказ «${confirmDelete.ref}»?`}
          message="Заказ будет удалён безвозвратно. Это действие нельзя отменить."
          onConfirm={() => remove(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
