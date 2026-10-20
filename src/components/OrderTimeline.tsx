import { useState } from "react";
import type { TimelineEvent, TimelineEventType, Order, OrderStage } from "../types";
import { STAGES } from "../config/stages";
import { inputCls, selectCls, Select, Field } from "./ui";

// ─── Event config ─────────────────────────────────────────────────────────────
type EventDef = { label: string; icon: string; bg: string; color: string; border: string };
const EVENT_DEF: Record<TimelineEventType, EventDef> = {
  created:          { label: "Создан",           icon: "M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z M12 8v4l3 3",                bg: "bg-gray-100",    color: "text-gray-600",   border: "border-gray-200"  },
  stage_changed:    { label: "Стадия",            icon: "M5 12h14M12 5l7 7-7 7",                                                bg: "bg-gray-100",    color: "text-gray-700",   border: "border-gray-200"},
  sample_sent:      { label: "Образец отправлен", icon: "M22 2 11 13 M22 2 15 22 9 13 2 9l20-7z",                              bg: "bg-amber-100",   color: "text-amber-700",  border: "border-amber-200" },
  sample_approved:  { label: "Образец утверждён", icon: "M20 6 9 17l-5-5",                                                      bg: "bg-emerald-100", color: "text-emerald-700",border: "border-emerald-200"},
  sample_rejected:  { label: "Образец отклонён", icon: "M18 6 6 18M6 6l12 12",                                                  bg: "bg-rose-100",    color: "text-rose-600",   border: "border-rose-200"  },
  payment_received: { label: "Оплата получена",   icon: "M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",          bg: "bg-green-100",   color: "text-green-700",  border: "border-green-200" },
  cost_material:    { label: "Затраты: материалы",icon: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z", bg: "bg-orange-100", color: "text-orange-700", border: "border-orange-200"},
  cost_labor:       { label: "Затраты: работа",   icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", bg: "bg-blue-100", color: "text-blue-700", border: "border-blue-200"},
  cost_overhead:    { label: "Затраты: накладные",icon: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10",       bg: "bg-purple-100",  color: "text-purple-700", border: "border-purple-200"},
  material_consumed:{ label: "Списан материал",   icon: "M20 12V22H4V12 M22 7H2v5h20V7z M12 22V7 M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z", bg: "bg-orange-50", color: "text-orange-600", border: "border-orange-200"},
  note:             { label: "Заметка",           icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",      bg: "bg-gray-100",    color: "text-gray-600",   border: "border-gray-200"  },
  shipped:          { label: "Отгружено",          icon: "M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3 M9 12h13l-3-3m0 6 3-3", bg: "bg-cyan-100", color: "text-cyan-700", border: "border-cyan-200"},
};

const COST_TYPES: { value: TimelineEventType; label: string }[] = [
  { value: "cost_material",     label: "Материалы" },
  { value: "cost_labor",        label: "Трудозатраты" },
  { value: "cost_overhead",     label: "Накладные расходы" },
  { value: "material_consumed", label: "Списание со склада" },
  { value: "payment_received",  label: "Получена оплата" },
  { value: "note",              label: "Заметка" },
];

function EventIcon({ type }: { type: TimelineEventType }) {
  const def = EVENT_DEF[type];
  return (
    <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${def.bg} ${def.border}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
        className={`w-3.5 h-3.5 ${def.color}`}>
        {def.icon.split(" M").map((d, i) => <path key={i} d={i === 0 ? d : "M" + d}/>)}
      </svg>
    </div>
  );
}

function StagePill({ stage }: { stage: OrderStage }) {
  const s = STAGES.find(x => x.key === stage);
  if (!s) return null;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border ${s.bg} ${s.color} ${s.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`}/>
      {s.label}
    </span>
  );
}

// ─── P&L summary ─────────────────────────────────────────────────────────────
function PnlSummary({ order, timeline, currency }: { order: Order; timeline: TimelineEvent[]; currency: string }) {
  const revenue = order.totalQty * order.unitPrice;
  const paymentsReceived = timeline.filter(e => e.type === "payment_received").reduce((a, e) => a + (e.amount ?? 0), 0);
  const matCosts = timeline.filter(e => e.type === "cost_material" || e.type === "material_consumed").reduce((a, e) => a + (e.amount ?? 0), 0);
  const laborCosts = timeline.filter(e => e.type === "cost_labor").reduce((a, e) => a + (e.amount ?? 0), 0);
  const overheadCosts = timeline.filter(e => e.type === "cost_overhead").reduce((a, e) => a + (e.amount ?? 0), 0);
  const totalCosts = matCosts + laborCosts + overheadCosts;
  const profit = paymentsReceived > 0 ? paymentsReceived - totalCosts : revenue - totalCosts;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
  const hasCosts = totalCosts > 0;

  const rows = [
    { label: "Выручка (план)", value: revenue, color: "text-gray-900" },
    { label: "Получено оплат", value: paymentsReceived, color: paymentsReceived >= revenue ? "text-emerald-600" : "text-amber-600" },
    { label: "— Материалы", value: -matCosts, color: "text-orange-600" },
    { label: "— Трудозатраты", value: -laborCosts, color: "text-blue-600" },
    { label: "— Накладные", value: -overheadCosts, color: "text-purple-600" },
  ].filter(r => r.value !== 0);

  return (
    <div className="rounded-xl border overflow-hidden" style={{ borderColor: "rgba(124,58,237,0.15)" }}>
      <div className="px-4 py-3 flex items-center gap-2 border-b" style={{ background: "rgba(244,243,255,0.8)", borderColor: "rgba(124,58,237,0.1)" }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth={1.8} strokeLinecap="round" className="w-4 h-4 shrink-0">
          <path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
        <p className="text-xs font-bold text-gray-800">P&L по заказу</p>
        {!hasCosts && <span className="ml-auto text-[10px] text-gray-400">Нет зафиксированных затрат</span>}
      </div>
      <div className="p-4 bg-white">
        <div className="flex flex-col gap-1.5 mb-3">
          {rows.map(r => (
            <div key={r.label} className="flex items-center justify-between text-xs">
              <span className="text-gray-500">{r.label}</span>
              <span className={`font-bold tabular-nums ${r.color}`}>
                {r.value > 0 ? "+" : ""}{r.value.toLocaleString("ru-RU")} {currency}
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-100 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-gray-900">Прибыль</span>
            <span className={`text-lg font-black tabular-nums ${profit >= 0 ? "text-emerald-600" : "text-red-500"}`}>
              {profit >= 0 ? "+" : ""}{profit.toLocaleString("ru-RU")} {currency}
            </span>
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-gray-400">Маржа</span>
            <span className={`text-sm font-bold ${margin >= 30 ? "text-emerald-600" : margin >= 10 ? "text-amber-600" : "text-red-500"}`}>{margin}%</span>
          </div>
          {hasCosts && (
            <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.min(Math.max(margin, 0), 100)}%`, background: margin >= 30 ? "#10B981" : margin >= 10 ? "#F59E0B" : "#EF4444" }}/>
            </div>
          )}
          {order.advancePayment && order.advancePayment > 0 && (
            <p className="text-[10px] text-gray-400 mt-2">
              Аванс: {order.advancePayment.toLocaleString("ru-RU")} {currency} · Остаток: {(revenue - order.advancePayment).toLocaleString("ru-RU")} {currency}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Add event form ───────────────────────────────────────────────────────────
const EMPTY_EV = { type: "note" as TimelineEventType, amount: "", note: "", materialName: "", qty: "", unit: "м", sampleVersion: "" };

function AddEventForm({ actorName, onAdd, onCancel }: {
  actorName: string; onAdd: (e: TimelineEvent) => void; onCancel: () => void;
}) {
  const [f, setF] = useState(EMPTY_EV);
  const upd = <K extends keyof typeof f>(k: K, v: typeof f[K]) => setF(p => ({ ...p, [k]: v }));
  const isCost = ["cost_material","cost_labor","cost_overhead","payment_received","material_consumed"].includes(f.type);
  const isMaterial = f.type === "material_consumed";

  const submit = () => {
    const ev: TimelineEvent = {
      id: `ev${Date.now()}`,
      type: f.type,
      date: new Date().toISOString().slice(0, 10),
      actorName,
      note: f.note || undefined,
      amount: f.amount ? +f.amount : undefined,
      materialName: f.materialName || undefined,
      qty: f.qty ? +f.qty : undefined,
      unit: isMaterial ? f.unit : undefined,
      sampleVersion: f.sampleVersion ? +f.sampleVersion : undefined,
    };
    onAdd(ev);
    setF(EMPTY_EV);
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 flex flex-col gap-3">
      <p className="text-xs font-bold text-gray-700">Добавить событие</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="col-span-1 sm:col-span-2">
          <label className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">Тип события</label>
          <Select value={f.type} onChange={v => upd("type", v as TimelineEventType)}
            options={COST_TYPES.map(t => ({ value: t.value, label: t.label }))} />
        </div>
        {isCost && (
          <Field label={f.type === "payment_received" ? "Сумма оплаты (Br)" : "Сумма затрат (Br)"}>
            <input type="number" className={inputCls} placeholder="0" value={f.amount} onChange={e => upd("amount", e.target.value)}/>
          </Field>
        )}
        {isMaterial && (
          <>
            <Field label="Наименование материала">
              <input className={inputCls} placeholder="Ткань, нитки…" value={f.materialName} onChange={e => upd("materialName", e.target.value)}/>
            </Field>
            <Field label="Кол-во">
              <input type="number" className={inputCls} placeholder="0" value={f.qty} onChange={e => upd("qty", e.target.value)}/>
            </Field>
            <Field label="Ед. изм.">
              <Select value={f.unit} onChange={v => upd("unit", v)}
                options={["м","шт.","рул.","уп.","кг"].map(u => ({ value: u, label: u }))} />
            </Field>
          </>
        )}
        <div className="col-span-1 sm:col-span-2">
          <Field label="Комментарий">
            <textarea className={inputCls} rows={2} placeholder="Описание события…" value={f.note} onChange={e => upd("note", e.target.value)}/>
          </Field>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={submit}
          className="flex-1 py-2 text-xs font-bold rounded-xl transition-all hover:opacity-90"
          style={{ background: "linear-gradient(135deg,#7C3AED,#8B5CF6)", color: "white" }}>
          Добавить
        </button>
        <button onClick={onCancel} className="px-4 py-2 text-xs font-semibold rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50">
          Отмена
        </button>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function OrderTimeline({ order, currency, actorName, onUpdate }: {
  order: Order; currency: string; actorName: string; onUpdate: (updated: Order) => void;
}) {
  const timeline = (order.timeline ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<"all" | "costs" | "samples" | "stages">("all");

  const addEvent = (ev: TimelineEvent) => {
    onUpdate({ ...order, timeline: [...(order.timeline ?? []), ev] });
    setShowAdd(false);
  };

  const filtered = timeline.filter(e => {
    if (filter === "costs") return ["cost_material","cost_labor","cost_overhead","material_consumed","payment_received"].includes(e.type);
    if (filter === "samples") return ["sample_sent","sample_approved","sample_rejected"].includes(e.type);
    if (filter === "stages") return e.type === "stage_changed";
    return true;
  });

  // Sample summary
  const samples = timeline.filter(e => e.type === "sample_sent").map(e => e.sampleVersion ?? 0);
  const maxSampleVer = samples.length > 0 ? Math.max(...samples) : 0;
  const approvedSample = timeline.find(e => e.type === "sample_approved");
  const totalSampleDays = (() => {
    const firstSent = timeline.find(e => e.type === "sample_sent");
    if (!firstSent || !approvedSample) return null;
    return Math.round((new Date(approvedSample.date).getTime() - new Date(firstSent.date).getTime()) / 86400000);
  })();

  return (
    <div className="flex flex-col gap-4">
      {/* P&L */}
      <PnlSummary order={order} timeline={timeline} currency={currency}/>

      {/* Sample summary if any */}
      {maxSampleVer > 0 && (
        <div className="rounded-xl border p-4" style={{ borderColor: "rgba(245,158,11,0.25)", background: "rgba(255,251,235,0.7)" }}>
          <div className="flex items-center gap-2 mb-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth={1.8} strokeLinecap="round" className="w-4 h-4 shrink-0">
              <path d="M22 2 11 13 M22 2 15 22 9 13 2 9l20-7z"/>
            </svg>
            <p className="text-xs font-bold text-amber-800">История образцов</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            {Array.from({ length: maxSampleVer }, (_, i) => i + 1).map(v => {
              const sent = timeline.find(e => e.type === "sample_sent" && e.sampleVersion === v);
              const approved = timeline.find(e => e.type === "sample_approved" && e.sampleVersion === v);
              const rejected = timeline.find(e => e.type === "sample_rejected" && (e.sampleVersion === v || (v < maxSampleVer)));
              const status = approved ? "approved" : rejected ? "rejected" : "pending";
              return (
                <div key={v} className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-amber-100">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                    status === "approved" ? "bg-emerald-100 text-emerald-700" :
                    status === "rejected" ? "bg-rose-100 text-rose-600" : "bg-gray-100 text-gray-500"
                  }`}>V{v}</span>
                  <div>
                    <p className="text-[10px] font-semibold text-gray-700">{sent?.date ?? "—"}</p>
                    <p className={`text-[9px] font-bold ${status === "approved" ? "text-emerald-600" : status === "rejected" ? "text-rose-500" : "text-gray-400"}`}>
                      {status === "approved" ? "Утверждён" : status === "rejected" ? "Отклонён" : "Ожидает"}
                    </p>
                  </div>
                </div>
              );
            })}
            {totalSampleDays !== null && (
              <div className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-lg border border-amber-100">
                <span className="text-[10px] text-amber-700 font-medium">Согласование:</span>
                <span className="text-xs font-bold text-amber-800">{totalSampleDays} дн.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter tabs + add button */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
          {([["all","Все"],["stages","Стадии"],["samples","Образцы"],["costs","Затраты"]] as const).map(([v, l]) => (
            <button key={v} onClick={() => setFilter(v)}
              className="px-3 py-1.5 text-xs font-semibold rounded-md transition-all"
              style={filter === v ? { background: "white", color: "#7C3AED", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } : { color: "#6B7280" }}>
              {l}
            </button>
          ))}
        </div>
        <button onClick={() => setShowAdd(v => !v)}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all"
          style={{ background: showAdd ? "rgba(124,58,237,0.12)" : "rgba(124,58,237,0.08)", color: "#7C3AED" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="w-3 h-3">
            <path d={showAdd ? "M18 6 6 18M6 6l12 12" : "M12 5v14M5 12h14"}/>
          </svg>
          {showAdd ? "Закрыть" : "Добавить событие"}
        </button>
      </div>

      {showAdd && (
        <AddEventForm actorName={actorName} onAdd={addEvent} onCancel={() => setShowAdd(false)}/>
      )}

      {/* Timeline */}
      {filtered.length === 0 ? (
        <div className="py-8 text-center text-gray-400 text-xs">
          {timeline.length === 0 ? "История событий пуста. Добавьте первое событие." : "Нет событий этого типа."}
        </div>
      ) : (
        <div className="relative flex flex-col gap-0">
          {/* Vertical line */}
          <div className="absolute left-[15px] top-4 bottom-4 w-px bg-gray-100"/>

          {filtered.map((ev, idx) => {
            const def = EVENT_DEF[ev.type];
            const isLast = idx === filtered.length - 1;
            return (
              <div key={ev.id} className={`relative flex gap-3 ${isLast ? "" : "pb-4"}`}>
                <EventIcon type={ev.type}/>
                <div className="flex-1 min-w-0 pb-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <span className={`text-[10px] font-bold uppercase tracking-wide ${def.color}`}>{def.label}</span>
                    <span className="text-[10px] text-gray-400 ml-auto whitespace-nowrap">{ev.date}</span>
                  </div>

                  {/* Stage change */}
                  {ev.type === "stage_changed" && ev.stageFrom && ev.stageTo && (
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <StagePill stage={ev.stageFrom}/>
                      <svg viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" className="w-3 h-3 shrink-0">
                        <path d="M5 12h14M12 5l7 7-7 7"/>
                      </svg>
                      <StagePill stage={ev.stageTo}/>
                    </div>
                  )}

                  {/* Sample events */}
                  {["sample_sent","sample_approved","sample_rejected"].includes(ev.type) && ev.sampleVersion && (
                    <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      ev.type === "sample_approved" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                      ev.type === "sample_rejected" ? "bg-rose-50 text-rose-600 border-rose-200" :
                      "bg-amber-50 text-amber-700 border-amber-200"
                    }`}>V{ev.sampleVersion}</span>
                  )}

                  {/* Cost / payment */}
                  {ev.amount !== undefined && (
                    <div className={`inline-flex items-center gap-1 mt-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                      ev.type === "payment_received" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                    }`}>
                      {ev.type === "payment_received" ? "+" : "−"}{ev.amount.toLocaleString("ru-RU")} {currency}
                    </div>
                  )}

                  {/* Material consumed */}
                  {ev.type === "material_consumed" && ev.materialName && (
                    <p className="text-[10px] text-orange-600 font-medium mt-1 flex items-center gap-1">
                      <span>📦</span>{ev.materialName}
                      {ev.qty && <span className="text-gray-400">— {ev.qty} {ev.unit}</span>}
                    </p>
                  )}

                  {/* Note / feedback */}
                  {ev.note && (
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed">{ev.note}</p>
                  )}
                  {ev.sampleFeedback && (
                    <div className="mt-1.5 bg-rose-50 border border-rose-100 rounded-lg px-2.5 py-1.5">
                      <p className="text-[10px] font-bold text-rose-500 mb-0.5">Правки клиента:</p>
                      <p className="text-xs text-rose-700 leading-relaxed">{ev.sampleFeedback}</p>
                    </div>
                  )}

                  {/* Actor */}
                  <p className="text-[10px] text-gray-400 mt-1">{ev.actorName}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
