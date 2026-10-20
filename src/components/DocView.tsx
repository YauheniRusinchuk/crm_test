import { useRef } from "react";
import type { Order, Delivery, Shipment, Product, AppState, TimelineEventType, ShipmentEventType } from "../types";
import { STAGES } from "../config/stages";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number) => n.toLocaleString("ru-RU");
const fmtDate = (d: string) => d ? new Date(d + "T00:00:00").toLocaleDateString("ru-RU", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const fmtDateShort = (d: string) => d ? new Date(d + "T00:00:00").toLocaleDateString("ru-RU", { day: "2-digit", month: "short" }) : "—";

// ─── Shared atoms ─────────────────────────────────────────────────────────────
function SectionAnchor({ id, label }: { id: string; label: string }) {
  return <div id={id} className="scroll-mt-20 text-[10px] font-semibold uppercase tracking-[0.1em] text-gray-400 mb-3">{label}</div>;
}

function Card({ children, className = "", onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div className={`bg-white rounded-xl border border-gray-100 p-6 ${className}`}
      style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}
      onClick={onClick}>
      {children}
    </div>
  );
}

function KpiPill({ label, value, accent, sub, ok, red }: {
  label: string; value: string | number; accent?: boolean; sub?: string; ok?: boolean; red?: boolean;
}) {
  return (
    <div className="rounded-lg p-4 border border-gray-100 bg-white flex flex-col gap-0.5"
      style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{label}</p>
      <p className={`text-xl font-bold tabular-nums leading-snug ${ok ? "text-emerald-700" : red ? "text-red-600" : "text-gray-900"}`}>{typeof value === "number" ? fmt(value) : value}</p>
      {sub && <p className="text-[10px] text-gray-400">{sub}</p>}
    </div>
  );
}

// ─── Timeline event renderer ──────────────────────────────────────────────────
type EvDef = { label: string; icon: string; bg: string; color: string; dot: string };
const EV_DEF: Record<TimelineEventType, EvDef> = {
  created:          { label: "Создан",              icon: "M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z M12 8v4l3 3",                                                                   bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  stage_changed:    { label: "Смена стадии",         icon: "M5 12h14M12 5l7 7-7 7",                                                                                                  bg: "bg-gray-900", color: "text-white",   dot: "bg-gray-700" },
  sample_sent:      { label: "Образец отправлен",   icon: "M22 2 11 13 M22 2 15 22 9 13 2 9l20-7z",                                                                                  bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  sample_approved:  { label: "Образец утверждён",   icon: "M20 6 9 17l-5-5",                                                                                                         bg: "bg-gray-800", color: "text-white",   dot: "bg-gray-600" },
  sample_rejected:  { label: "Образец отклонён",   icon: "M18 6 6 18M6 6l12 12",                                                                                                    bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  payment_received: { label: "Оплата получена",     icon: "M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",                                                            bg: "bg-gray-800", color: "text-white",   dot: "bg-gray-600" },
  cost_material:    { label: "Затраты: материалы",  icon: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z", bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  cost_labor:       { label: "Затраты: работа",     icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",                                        bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  cost_overhead:    { label: "Накладные расходы",   icon: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10",                                                         bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  material_consumed:{ label: "Списан материал",     icon: "M20 12V22H4V12 M22 7H2v5h20V7z M12 22V7",                                                                                bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  note:             { label: "Заметка",             icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",                                                        bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
  shipped:          { label: "Отгружено",           icon: "M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3 M9 12h13l-3-3m0 6 3-3",                                      bg: "bg-gray-100", color: "text-gray-500", dot: "bg-gray-400" },
};

function EvIcon({ type, size = "md" }: { type: TimelineEventType; size?: "sm" | "md" }) {
  const d = EV_DEF[type];
  const sz = size === "sm" ? "w-7 h-7" : "w-9 h-9";
  const isz = size === "sm" ? "w-3 h-3" : "w-4 h-4";
  return (
    <div className={`${sz} rounded-full flex items-center justify-center shrink-0 border-2 border-white ${d.bg}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={`${isz} ${d.color}`}>
        {d.icon.split(" M").map((p, i) => <path key={i} d={i === 0 ? p : "M" + p}/>)}
      </svg>
    </div>
  );
}

type OpenDoc = (type: "order" | "delivery" | "shipment" | "product", id: string) => void;

// ─── ORDER document ───────────────────────────────────────────────────────────
function OrderDoc({ order, state, onOpenDoc }: { order: Order; state: AppState; onOpenDoc?: OpenDoc }) {
  const { currency, users, products } = state;
  const manager = users.find(u => u.id === order.managerId);
  const stage = STAGES.find(s => s.key === order.stage)!;
  const stageIdx = STAGES.findIndex(s => s.key === order.stage);
  const timeline = (order.timeline ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));

  // Financials
  const revenue = order.totalQty * order.unitPrice;
  const matCost = order.materialCostDirect ?? timeline.filter(e => e.type === "cost_material").reduce((s, e) => s + (e.amount ?? 0), 0);
  const labCost = order.laborCostTotal ?? timeline.filter(e => e.type === "cost_labor").reduce((s, e) => s + (e.amount ?? 0), 0);
  const ovhCost = order.overheadTotal ?? timeline.filter(e => e.type === "cost_overhead").reduce((s, e) => s + (e.amount ?? 0), 0);
  const othCost = order.otherCosts ?? 0;
  const totalCost = matCost + labCost + ovhCost + othCost;
  const profit = revenue - totalCost;
  const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
  const paidTotal = order.paidTotal ?? timeline.filter(e => e.type === "payment_received").reduce((s, e) => s + (e.amount ?? 0), 0);
  const balance = revenue - paidTotal;

  // Sample events
  const sampleEvs = timeline.filter(e => ["sample_sent","sample_approved","sample_rejected"].includes(e.type));
  const sampleVersions: Record<number, typeof sampleEvs> = {};
  sampleEvs.forEach(e => { const v = e.sampleVersion ?? 1; (sampleVersions[v] = sampleVersions[v] ?? []).push(e); });

  // Material consumption
  const consumed = timeline.filter(e => e.type === "material_consumed");
  const linkedProds = products.filter(p => (order.linkedProductIds ?? []).includes(p.id));

  const overdue = order.dueDate && new Date(order.dueDate + "T00:00:00") < new Date() && order.stage !== "payment";

  const COST_ITEMS = [
    { label: "Материалы", value: matCost, color: "bg-orange-400" },
    { label: "Трудозатраты", value: labCost, color: "bg-blue-400" },
    { label: "Накладные", value: ovhCost, color: "bg-gray-400" },
    { label: "Прочее", value: othCost, color: "bg-gray-300" },
  ].filter(c => c.value > 0);

  return (
    <div className="flex flex-col gap-6">
      {/* ── Entity header card ── */}
      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-full border uppercase tracking-wide ${stage.bg} ${stage.color} ${stage.border}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${stage.dot}`}/>
                  {stage.label}
                </span>
                {["high","medium","low"].map(p => p === order.priority && (
                  <span key={p} className={`inline-flex items-center px-2.5 py-1 text-[10px] font-bold rounded-full border uppercase tracking-wide ${
                    p === "high" ? "bg-red-50 text-red-600 border-red-200" :
                    p === "medium" ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-gray-100 text-gray-500 border-gray-200"
                  }`}>{p === "high" ? "Высокий" : p === "medium" ? "Средний" : "Низкий"}</span>
                ))}
                {overdue && <span className="inline-flex items-center px-2.5 py-1 text-[10px] font-bold rounded-full border bg-red-50 text-red-600 border-red-200 uppercase tracking-wide">⚠ Просрочен</span>}
              </div>
              <h2 className="text-2xl font-bold text-gray-900 leading-tight">{order.productName}</h2>
              <p className="text-gray-500 mt-1">{order.clientName} {order.clientContact && <span className="text-gray-400">· {order.clientContact}</span>}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold text-gray-900 tabular-nums">{fmt(revenue)} {currency}</p>
              <p className="text-sm text-gray-400">партия {order.totalQty} шт. · {fmt(order.unitPrice)} {currency}/шт.</p>
            </div>
          </div>

          {/* Stage progress */}
          <div>
            <div className="flex gap-0.5 mb-2">
              {STAGES.map((s, i) => (
                <div key={s.key} className="flex-1 h-1 rounded-full transition-all"
                  style={{ background: i < stageIdx ? "#9CA3AF" : i === stageIdx ? "#111827" : "#E5E7EB" }}/>
              ))}
            </div>
            <div className="flex items-center justify-between text-[10px] text-gray-400">
              <span>Заявка</span>
              <span className="font-semibold text-gray-700">{stage.label}</span>
              <span>Оплачено</span>
            </div>
          </div>

          {/* Meta grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-gray-50">
            {[
              { label: "Артикул", value: order.article || "—" },
              { label: "Ткань / состав", value: order.fabric || "—" },
              { label: "Цвет", value: order.color || "—" },
              { label: "Менеджер", value: manager?.name ?? "—" },
              { label: "Дата создания", value: fmtDate(order.createdAt) },
              { label: "Срок отгрузки", value: fmtDate(order.dueDate) },
              { label: "Образцов", value: `V${order.sampleVersion || 1}` },
              { label: "Позиций", value: order.lineItems?.length ? String(order.lineItems.length) : "—" },
            ].map(m => (
              <div key={m.label}>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{m.label}</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5">{m.value}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* ── KPI strip ── */}
      <div>
        <SectionAnchor id="financials" label="Финансы"/>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiPill label="Выручка" value={`${fmt(revenue)} ${currency}`} accent/>
          <KpiPill label="Затраты" value={`${fmt(totalCost)} ${currency}`} sub={totalCost > 0 ? `${Math.round((totalCost/revenue)*100)}% от выручки` : undefined}/>
          <KpiPill label="Прибыль" value={`${fmt(profit)} ${currency}`} ok={profit > 0} red={profit < 0}/>
          <KpiPill label="Маржа" value={`${margin}%`} ok={margin >= 25} red={margin < 10}/>
        </div>
      </div>

      {/* ── P&L breakdown ── */}
      {totalCost > 0 && (
        <Card>
          <p className="text-sm font-bold text-gray-800 mb-4">Структура затрат</p>
          <div className="flex flex-col gap-2">
            {COST_ITEMS.map(c => (
              <div key={c.label} className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${c.color}`}/>
                <span className="text-sm text-gray-600 flex-1">{c.label}</span>
                <div className="flex-[2] bg-gray-100 rounded-full h-1.5 overflow-hidden mx-2">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${Math.round((c.value / totalCost) * 100)}%`, background: "#374151" }}/>
                </div>
                <span className="text-sm font-bold text-gray-900 tabular-nums w-28 text-right">{fmt(c.value)} {currency}</span>
                <span className="text-xs text-gray-400 w-10 text-right">{Math.round((c.value / totalCost) * 100)}%</span>
              </div>
            ))}
            <div className="border-t border-gray-100 pt-2 mt-1 flex justify-between items-center">
              <span className="text-sm font-bold text-gray-700">Итого затрат</span>
              <span className="text-sm font-bold text-gray-900 tabular-nums">{fmt(totalCost)} {currency}</span>
            </div>
            {order.totalQty > 0 && (
              <div className="flex justify-between items-center text-xs text-gray-400">
                <span>На единицу изделия</span>
                <span className="font-semibold tabular-nums">{fmt(Math.round(totalCost / order.totalQty))} {currency}/шт.</span>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* ── Payments tracker ── */}
      <Card>
        <p className="text-sm font-bold text-gray-800 mb-4">Оплата</p>
        <div className="flex items-center gap-4 mb-4">
          <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.min(Math.round((paidTotal / Math.max(revenue, 1)) * 100), 100)}%`, background: balance <= 0 ? "#059669" : "#111827" }}/>
          </div>
          <span className="text-sm font-bold text-gray-700 tabular-nums whitespace-nowrap">
            {Math.min(Math.round((paidTotal / Math.max(revenue, 1)) * 100), 100)}%
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Счёт выставлен</p><p className="text-base font-bold text-gray-900 mt-0.5 tabular-nums">{fmt(revenue)} {currency}</p></div>
          <div><p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Получено</p><p className="text-base font-bold text-emerald-600 mt-0.5 tabular-nums">{fmt(paidTotal)} {currency}</p></div>
          <div><p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Остаток</p><p className={`text-base font-bold mt-0.5 tabular-nums ${balance > 0 ? "text-amber-600" : "text-emerald-600"}`}>{fmt(balance)} {currency}</p></div>
        </div>
        {timeline.filter(e => e.type === "payment_received").length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-50 flex flex-col gap-2">
            {timeline.filter(e => e.type === "payment_received").map((e, i) => (
              <div key={e.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center justify-center">{i+1}</span>
                  <span className="text-gray-500">{fmtDate(e.date)}</span>
                  {e.note && <span className="text-gray-400 text-xs">{e.note}</span>}
                </div>
                <span className="font-bold text-emerald-600 tabular-nums">+{fmt(e.amount ?? 0)} {currency}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── Sample history ── */}
      {Object.keys(sampleVersions).length > 0 && (
        <div>
          <SectionAnchor id="samples" label="История образцов"/>
          <div className="flex flex-col gap-4">
            {Object.entries(sampleVersions).sort(([a],[b]) => +a - +b).map(([ver, evs]) => {
              const sent = evs.find(e => e.type === "sample_sent");
              const approved = evs.find(e => e.type === "sample_approved");
              const rejected = evs.find(e => e.type === "sample_rejected");
              return (
                <Card key={ver}>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-bold text-lg"
                      style={{ background: approved ? "linear-gradient(135deg,#10B981,#34D399)" : rejected ? "rgba(239,68,68,0.1)" : "rgba(0,0,0,0.06)", color: approved ? "white" : rejected ? "#EF4444" : "#7C3AED" }}>
                      V{ver}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-bold text-gray-900">Образец V{ver}</p>
                        {approved && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Утверждён</span>}
                        {rejected && !approved && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600">Отклонён</span>}
                        {sent && !approved && !rejected && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Ожидает решения</span>}
                      </div>
                      {sent && <p className="text-xs text-gray-500 mb-1">Отправлен {fmtDate(sent.date)} · {sent.actorName}{sent.note && ` · ${sent.note}`}</p>}
                      {rejected && <div className="mt-2 px-3 py-2 bg-red-50 rounded-lg border border-red-100">
                        <p className="text-[10px] font-bold text-red-500 uppercase tracking-wide mb-1">Обратная связь клиента</p>
                        <p className="text-sm text-red-700">{rejected.sampleFeedback ?? rejected.note}</p>
                        <p className="text-[10px] text-red-400 mt-1">{fmtDate(rejected.date)} · {rejected.actorName}</p>
                      </div>}
                      {approved && <div className="mt-2 px-3 py-2 bg-emerald-50 rounded-lg border border-emerald-100">
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wide mb-1">Утверждено</p>
                        {approved.note && <p className="text-sm text-emerald-700">{approved.note}</p>}
                        <p className="text-[10px] text-emerald-500 mt-1">{fmtDate(approved.date)} · {approved.actorName}</p>
                      </div>}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Timeline ── */}
      <div>
        <SectionAnchor id="timeline" label={`Хронология · ${timeline.length} событий`}/>
        {timeline.length === 0 ? (
          <Card><p className="text-sm text-gray-400 text-center py-4">История событий пуста</p></Card>
        ) : (
          <Card>
            <div className="relative flex flex-col gap-0">
              {/* Vertical connecting line */}
              <div className="absolute left-[17px] top-5 bottom-5 w-px bg-gray-200"/>
              {timeline.map((ev, i) => {
                const def = EV_DEF[ev.type];
                const isLast = i === timeline.length - 1;
                const isCost = ["cost_material","cost_labor","cost_overhead","material_consumed"].includes(ev.type);
                const isPayment = ev.type === "payment_received";
                const isStage = ev.type === "stage_changed";
                return (
                  <div key={ev.id} className={`flex gap-4 ${isLast ? "" : "pb-5"}`}>
                    <div className="relative z-10 shrink-0 mt-0.5">
                      <EvIcon type={ev.type} size="sm"/>
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={`text-sm font-semibold ${def.color}`}>{def.label}</p>
                            {isStage && ev.stageTo && (
                              <span className="text-xs text-gray-400">
                                {ev.stageFrom && <><span className="font-medium">{STAGES.find(s=>s.key===ev.stageFrom)?.label}</span> → </>}
                                <span className="font-bold text-gray-800">{STAGES.find(s=>s.key===ev.stageTo)?.label}</span>
                              </span>
                            )}
                            {ev.sampleVersion && !isStage && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">V{ev.sampleVersion}</span>}
                          </div>
                          <p className="text-[11px] text-gray-400 mt-0.5">{fmtDate(ev.date)} · {ev.actorName}</p>
                          {ev.note && <p className="text-xs text-gray-600 mt-1 leading-relaxed">{ev.note}</p>}
                          {ev.sampleFeedback && (
                            <p className="text-xs text-red-600 mt-1 px-2 py-1 bg-red-50 rounded">{ev.sampleFeedback}</p>
                          )}
                          {ev.materialName && (
                            <p className="text-xs text-gray-500 mt-1">
                              {ev.materialName}{ev.qty && ` · ${ev.qty} ${ev.unit ?? ""}`}
                            </p>
                          )}
                        </div>
                        {(isCost || isPayment) && ev.amount && (
                          <span className={`text-sm font-bold tabular-nums shrink-0 ${isPayment ? "text-emerald-600" : "text-orange-600"}`}>
                            {isPayment ? "+" : "−"}{fmt(ev.amount)} {currency}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      {/* ── Material consumption ── */}
      {consumed.length > 0 && (
        <div>
          <SectionAnchor id="materials" label="Расход материалов"/>
          <Card>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                  {["Дата","Материал","Кол-во","Ед.","Сумма","Кто"].map(h => (
                    <th key={h} className="text-left pb-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {consumed.map(e => (
                  <tr key={e.id} className="text-sm">
                    <td className="py-2.5 pr-4 text-gray-400 tabular-nums whitespace-nowrap">{fmtDateShort(e.date)}</td>
                    <td className="py-2.5 pr-4 font-medium text-gray-800">{e.materialName ?? "—"}</td>
                    <td className="py-2.5 pr-4 tabular-nums font-mono text-gray-700">{e.qty ?? "—"}</td>
                    <td className="py-2.5 pr-4 text-gray-500">{e.unit ?? "—"}</td>
                    <td className="py-2.5 pr-4 font-bold text-orange-600 tabular-nums">{e.amount ? `${fmt(e.amount)} ${currency}` : "—"}</td>
                    <td className="py-2.5 text-gray-400 text-xs">{e.actorName}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={4} className="pt-3 text-xs font-bold text-gray-600">Итого материалов</td>
                  <td className="pt-3 font-bold text-orange-600 tabular-nums">{fmt(consumed.reduce((s,e) => s + (e.amount ?? 0), 0))} {currency}</td>
                  <td/>
                </tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* ── Line items ── */}
      {order.lineItems && order.lineItems.length > 0 && (
        <div>
          <SectionAnchor id="items" label="Позиции заказа"/>
          <Card>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                  {["#","Наименование","Размер","Артикул","Ткань","Кол-во","Себест.","Цена","Сумма"].map(h => (
                    <th key={h} className="text-left pb-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {order.lineItems.map((it, i) => (
                  <tr key={it.id}>
                    <td className="py-2.5 pr-3 text-gray-400">{i+1}</td>
                    <td className="py-2.5 pr-3 font-medium text-gray-800">{it.name || "—"}</td>
                    <td className="py-2.5 pr-3 font-mono text-xs font-bold text-gray-700">{it.size || "—"}</td>
                    <td className="py-2.5 pr-3 text-gray-400 font-mono text-xs">{it.article || "—"}</td>
                    <td className="py-2.5 pr-3 text-gray-500">{it.fabric || "—"} {it.color && `· ${it.color}`}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-mono">{it.qty} {it.unit}</td>
                    <td className="py-2.5 pr-3 text-gray-500 tabular-nums">{fmt(it.unitCost)}</td>
                    <td className="py-2.5 pr-3 text-gray-700 tabular-nums">{fmt(it.unitPrice)}</td>
                    <td className="py-2.5 font-bold text-gray-900 tabular-nums">{fmt(it.qty * it.unitPrice)} {currency}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={8} className="pt-3 text-xs font-bold text-gray-600">Итого</td>
                  <td className="pt-3 font-bold text-gray-900 tabular-nums">{fmt(order.lineItems.reduce((s,it) => s + it.qty * it.unitPrice, 0))} {currency}</td>
                </tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* ── Linked products ── */}
      {linkedProds.length > 0 && (
        <div>
          <SectionAnchor id="linked" label="Материалы на пошив партии"/>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {linkedProds.map(p => {
              const use = (order.materialsUsed ?? []).find(m => m.productId === p.id);
              return (
              <Card key={p.id} className={`flex items-center gap-3 !p-3 ${onOpenDoc ? "cursor-pointer hover:border-gray-300 transition-colors" : ""}`}
                onClick={() => onOpenDoc?.("product", p.id)}>
                <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                  {p.photo && <img src={p.photo} alt={p.name} className="w-full h-full object-cover"/>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-gray-800 leading-snug truncate">{p.name}</p>
                  <p className="text-[10px] text-gray-400">{p.category} · на складе {p.stock} {p.unit}</p>
                  {use && use.qty > 0
                    ? <p className="text-[10px] font-bold text-gray-700">расход {use.qty} {p.unit} · {fmt(use.qty * p.costPrice)} {currency}</p>
                    : <p className="text-[10px] font-bold text-gray-600">{fmt(p.costPrice)} {currency}/{p.unit}</p>}
                </div>
                {onOpenDoc && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="w-3.5 h-3.5 text-gray-300 shrink-0"><path d="M9 18l6-6-6-6"/></svg>}
              </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── DELIVERY document ────────────────────────────────────────────────────────
function DeliveryDoc({ delivery, state, onOpenDoc }: { delivery: Delivery; state: AppState; onOpenDoc?: OpenDoc }) {
  const { currency, suppliers, products } = state;
  const supplier = suppliers.find(s => s.id === delivery.supplierId);

  const statusLabel: Record<string, string> = {
    expected: "Ожидается", received: "Получено", partial: "Частично", cancelled: "Отменено"
  };
  const statusColor: Record<string, string> = {
    expected: "bg-amber-50 text-amber-700 border-amber-200",
    received: "bg-emerald-50 text-emerald-700 border-emerald-200",
    partial:  "bg-orange-50 text-orange-700 border-orange-200",
    cancelled:"bg-gray-100 text-gray-500 border-gray-200",
  };

  const totalValue = delivery.items.reduce((s, it) => {
    const p = products.find(p => p.id === it.productId);
    return s + it.qty * (p?.costPrice ?? 0);
  }, 0);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <div className="flex items-start gap-4 mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full border uppercase tracking-wide ${statusColor[delivery.status]}`}>
                {statusLabel[delivery.status]}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900">{delivery.ref}</h2>
            <p className="text-gray-500 mt-1">{supplier?.name ?? "—"} {supplier?.contact && `· ${supplier.contact}`}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold text-gray-900 tabular-nums">{fmt(totalValue)} {currency}</p>
            <p className="text-sm text-gray-400">стоимость партии</p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-gray-50">
          {[
            { label: "Счёт-фактура", value: delivery.invoiceNumber || "—" },
            { label: "Ожидалась", value: fmtDate(delivery.expectedDate) },
            { label: "Получена", value: delivery.receivedDate ? fmtDate(delivery.receivedDate) : "—" },
            { label: "Поставщик", value: supplier?.name ?? "—" },
            { label: "Контакт", value: supplier?.contact ?? "—" },
            { label: "Email", value: supplier?.email ?? "—" },
            { label: "Телефон", value: supplier?.phone ?? "—" },
            { label: "Страна", value: supplier?.country ?? "—" },
          ].map(m => (
            <div key={m.label}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{m.label}</p>
              <p className="text-sm font-medium text-gray-800 mt-0.5">{m.value}</p>
            </div>
          ))}
        </div>
        {delivery.notes && (
          <div className="mt-4 pt-4 border-t border-gray-50 text-sm text-gray-500 leading-relaxed">{delivery.notes}</div>
        )}
        {delivery.waybill && (
          <div className="mt-4 pt-4 border-t border-gray-50">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2">Накладная</p>
            {delivery.waybill.kind === "image" && delivery.waybill.dataUrl ? (
              <img src={delivery.waybill.dataUrl} alt={delivery.waybill.name}
                className="w-full max-h-96 object-contain rounded-lg border border-gray-100 bg-gray-50"/>
            ) : (
              <p className="text-sm text-gray-700">{delivery.waybill.name}</p>
            )}
          </div>
        )}
      </Card>

      <div>
        <SectionAnchor id="items" label={`Позиции поставки · ${delivery.items.length}`}/>
        <Card>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                {["#","Артикул","Наименование","Категория","Кол-во","Ед.","Себест./ед.","Сумма","Остаток на складе"].map(h => (
                  <th key={h} className="text-left pb-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {delivery.items.map((it, i) => {
                const p = products.find(p => p.id === it.productId);
                return (
                  <tr key={i} onClick={() => p && onOpenDoc?.("product", p.id)}
                    className={p && onOpenDoc ? "cursor-pointer hover:bg-gray-50 transition-colors" : ""}>
                    <td className="py-3 pr-4 text-gray-400">{i+1}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-gray-500">{p?.sku ?? "—"}</td>
                    <td className="py-3 pr-4 font-medium text-gray-800">{p ? <span className="text-gray-800 hover:underline">{p.name}</span> : `#${it.productId}`}</td>
                    <td className="py-3 pr-4 text-gray-400 text-xs">{p?.category ?? "—"}</td>
                    <td className="py-3 pr-4 font-mono font-bold text-gray-900 tabular-nums">{it.qty}</td>
                    <td className="py-3 pr-4 text-gray-400">{p?.unit ?? "шт."}</td>
                    <td className="py-3 pr-4 text-gray-600 tabular-nums">{p ? `${fmt(p.costPrice)} ${currency}` : "—"}</td>
                    <td className="py-3 pr-4 font-bold text-gray-900 tabular-nums">{p ? `${fmt(it.qty * p.costPrice)} ${currency}` : "—"}</td>
                    <td className="py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${p && p.stock > p.minStock ? "bg-emerald-50 text-emerald-700" : p && p.stock > 0 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"}`}>
                        {p ? `${p.stock} ${p.unit}` : "—"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={7} className="pt-4 text-sm font-bold text-gray-700">Итого стоимость поставки</td>
                <td className="pt-4 font-bold text-gray-900 tabular-nums">{fmt(totalValue)} {currency}</td>
                <td/>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

// ─── Shipment event icon/style lookup ────────────────────────────────────────
type SEvDef = { label: string; icon: string; bg: string; color: string };
const SEV_DEF: Record<ShipmentEventType, SEvDef> = {
  created:         { label: "Создана",             icon: "M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z M12 8v4l3 3",                                               bg: "bg-gray-100", color: "text-gray-500" },
  dispatched:      { label: "Передано перевозчику", icon: "M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3 M9 12h13l-3-3m0 6 3-3",                  bg: "bg-gray-800", color: "text-white"    },
  delivered:       { label: "Доставлено",           icon: "M20 6 9 17l-5-5",                                                                                    bg: "bg-gray-800", color: "text-white"    },
  cancelled:       { label: "Отменено",             icon: "M18 6 6 18M6 6l12 12",                                                                               bg: "bg-gray-100", color: "text-gray-500" },
  tracking_update: { label: "Обновление трека",     icon: "M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z M12 6v6l4 2",                                              bg: "bg-gray-100", color: "text-gray-500" },
  note:            { label: "Заметка",              icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",                                   bg: "bg-gray-100", color: "text-gray-500" },
};

function SEvIcon({ type }: { type: ShipmentEventType }) {
  const d = SEV_DEF[type];
  return (
    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 border-white ${d.bg}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={`w-3.5 h-3.5 ${d.color}`}>
        {d.icon.split(" M").map((p, i) => <path key={i} d={i === 0 ? p : "M" + p}/>)}
      </svg>
    </div>
  );
}

// ─── SHIPMENT document ────────────────────────────────────────────────────────
function ShipmentDoc({ shipment, state, onOpenDoc }: { shipment: Shipment; state: AppState; onOpenDoc?: OpenDoc }) {
  const { currency, users, products } = state;
  const manager = users.find(u => u.id === shipment.managerId);

  const statusLabel: Record<string, string> = { draft: "Черновик", dispatched: "В пути", delivered: "Доставлено", cancelled: "Отменено" };
  const statusColor: Record<string, string> = {
    draft:     "bg-gray-100 text-gray-600 border-gray-200",
    dispatched:"bg-blue-50 text-blue-700 border-blue-200",
    delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
    cancelled: "bg-red-50 text-red-600 border-red-200",
  };

  const STATUS_STEPS = ["draft","dispatched","delivered"];
  const stepIdx = STATUS_STEPS.indexOf(shipment.status);

  // Financials
  const sellTotal = shipment.items.reduce((s, it) => {
    const p = products.find(p => p.id === it.productId);
    return s + it.qty * (p?.sellPrice ?? 0);
  }, 0);
  const costTotal = shipment.items.reduce((s, it) => {
    const p = products.find(p => p.id === it.productId);
    return s + it.qty * (p?.costPrice ?? 0);
  }, 0);
  const grossProfit = sellTotal - costTotal;
  const margin = sellTotal > 0 ? Math.round((grossProfit / sellTotal) * 100) : 0;

  // Transit time
  let transitDays: number | null = null;
  if (shipment.date && shipment.deliveredDate) {
    const d1 = new Date(shipment.date + "T00:00:00");
    const d2 = new Date(shipment.deliveredDate + "T00:00:00");
    transitDays = Math.round((d2.getTime() - d1.getTime()) / 86400000);
  }

  const events = (shipment.events ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="flex flex-col gap-6">
      {/* ── Header card ── */}
      <Card>
        <div className="flex items-start gap-4 mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full border uppercase tracking-wide ${statusColor[shipment.status]}`}>
                {statusLabel[shipment.status]}
              </span>
              {transitDays !== null && (
                <span className="inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full border bg-cyan-50 text-cyan-700 border-cyan-200 uppercase tracking-wide">
                  В пути {transitDays} {transitDays === 1 ? "день" : transitDays < 5 ? "дня" : "дней"}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold text-gray-900">{shipment.ref}</h2>
            <p className="text-gray-500 mt-1">{shipment.destination}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold text-gray-900 tabular-nums">{fmt(sellTotal)} {currency}</p>
            <p className="text-sm text-gray-400">стоимость отгрузки</p>
          </div>
        </div>

        {/* Status progress */}
        {shipment.status !== "cancelled" && (
          <div className="mb-4">
            <div className="flex items-center gap-0">
              {["Черновик","В пути","Доставлено"].map((label, i) => (
                <div key={label} className="flex items-center flex-1">
                  <div className="flex flex-col items-center gap-1">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                      i < stepIdx ? "bg-gray-800 border-gray-800 text-white" :
                      i === stepIdx ? "bg-white border-gray-800 text-gray-800" :
                      "bg-white border-gray-200 text-gray-400"}`}>
                      {i < stepIdx ? "✓" : i+1}
                    </div>
                    <span className={`text-[10px] font-semibold whitespace-nowrap ${i <= stepIdx ? "text-gray-800" : "text-gray-400"}`}>{label}</span>
                  </div>
                  {i < 2 && <div className={`flex-1 h-px mx-1 mb-4 ${i < stepIdx ? "bg-gray-600" : "bg-gray-200"}`}/>}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-gray-50">
          {[
            { label: "Перевозчик", value: shipment.carrier || "—" },
            { label: "Трек-номер", value: shipment.trackingNumber || "—" },
            { label: "Дата отправки", value: fmtDate(shipment.date) },
            { label: "Дата доставки", value: shipment.deliveredDate ? fmtDate(shipment.deliveredDate) : "—" },
            { label: "Направление", value: shipment.destination || "—" },
            { label: "Менеджер", value: manager?.name ?? "—" },
            { label: "Позиций", value: String(shipment.items.length) },
            { label: "Транзит", value: transitDays !== null ? `${transitDays} дн.` : "—" },
          ].map(m => (
            <div key={m.label}>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{m.label}</p>
              <p className="text-sm font-medium text-gray-800 mt-0.5">{m.value}</p>
            </div>
          ))}
        </div>
        {shipment.notes && (
          <div className="mt-4 pt-4 border-t border-gray-50 text-sm text-gray-500 leading-relaxed">{shipment.notes}</div>
        )}
      </Card>

      {/* ── KPI strip ── */}
      <div>
        <SectionAnchor id="financials" label="Финансы"/>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiPill label="Выручка" value={`${fmt(sellTotal)} ${currency}`} accent/>
          <KpiPill label="Себестоимость" value={`${fmt(costTotal)} ${currency}`}/>
          <KpiPill label="Валовая прибыль" value={`${fmt(grossProfit)} ${currency}`} ok={grossProfit > 0} red={grossProfit < 0}/>
          <KpiPill label="Маржа" value={`${margin}%`} ok={margin >= 25} red={margin < 10}/>
        </div>
      </div>

      {/* ── Items table ── */}
      <div>
        <SectionAnchor id="items" label={`Состав отгрузки · ${shipment.items.length} позиций`}/>
        <Card>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                {["#","Артикул","Наименование","Кол-во","Себест./ед.","Цена/ед.","Маржа","Сумма"].map(h => (
                  <th key={h} className="text-left pb-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {shipment.items.map((it, i) => {
                const p = products.find(pr => pr.id === it.productId);
                const rowSell = it.qty * (p?.sellPrice ?? 0);
                const rowCost = it.qty * (p?.costPrice ?? 0);
                const rowMargin = rowSell > 0 ? Math.round(((rowSell - rowCost) / rowSell) * 100) : 0;
                return (
                  <tr key={i} onClick={() => p && onOpenDoc?.("product", p.id)}
                    className={p && onOpenDoc ? "cursor-pointer hover:bg-gray-50 transition-colors" : ""}>
                    <td className="py-3 pr-4 text-gray-400">{i+1}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-gray-500">{p?.sku ?? "—"}</td>
                    <td className="py-3 pr-4 font-medium text-gray-800">{p ? <span className="text-gray-800 hover:underline">{p.name}</span> : `#${it.productId}`}</td>
                    <td className="py-3 pr-4 font-mono font-bold text-gray-900 tabular-nums">{it.qty} {p?.unit ?? "шт."}</td>
                    <td className="py-3 pr-4 text-gray-500 tabular-nums">{p ? `${fmt(p.costPrice)} ${currency}` : "—"}</td>
                    <td className="py-3 pr-4 text-gray-700 tabular-nums">{p ? `${fmt(p.sellPrice)} ${currency}` : "—"}</td>
                    <td className="py-3 pr-4">
                      <span className={`text-xs font-bold ${rowMargin >= 25 ? "text-emerald-600" : rowMargin < 10 ? "text-red-500" : "text-amber-600"}`}>{rowMargin}%</span>
                    </td>
                    <td className="py-3 font-bold text-gray-900 tabular-nums">{p ? `${fmt(rowSell)} ${currency}` : "—"}</td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={7} className="pt-4 text-sm font-bold text-gray-700">Итого</td>
                <td className="pt-4 font-bold text-gray-900 tabular-nums">{fmt(sellTotal)} {currency}</td>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>

      {/* ── Event history timeline ── */}
      <div>
        <SectionAnchor id="timeline" label={`История · ${events.length} событий`}/>
        {events.length === 0 ? (
          <Card><p className="text-sm text-gray-400 text-center py-4">История событий пуста</p></Card>
        ) : (
          <Card>
            <div className="relative flex flex-col gap-0">
              <div className="absolute left-[15px] top-5 bottom-5 w-px bg-gray-200"/>
              {events.map((ev, i) => {
                const def = SEV_DEF[ev.type];
                const isLast = i === events.length - 1;
                return (
                  <div key={ev.id} className={`flex gap-4 ${isLast ? "" : "pb-5"}`}>
                    <div className="relative z-10 shrink-0 mt-0.5">
                      <SEvIcon type={ev.type}/>
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <p className={`text-sm font-semibold ${def.color}`}>{def.label}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">{fmtDate(ev.date)} · {ev.actorName}</p>
                      {ev.trackingNumber && (
                        <p className="text-xs font-mono text-blue-600 mt-1">📦 {ev.trackingNumber}</p>
                      )}
                      {ev.note && <p className="text-xs text-gray-600 mt-1 leading-relaxed">{ev.note}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// ─── PRODUCT document ─────────────────────────────────────────────────────────
function ProductDoc({ product, state, onOpenDoc }: { product: Product; state: AppState; onOpenDoc?: OpenDoc }) {
  const { currency, suppliers, deliveries, shipments, orders } = state;
  const supplier = suppliers.find(s => s.id === product.supplierId);

  const margin = product.sellPrice > 0
    ? Math.round(((product.sellPrice - product.costPrice) / product.sellPrice) * 100)
    : 0;
  const stockPct = product.maxStock > 0 ? Math.min((product.stock / product.maxStock) * 100, 100) : 0;
  const stockSt = product.stock === 0 ? "critical" : product.stock <= product.minStock ? "low" : product.maxStock > 0 && product.stock >= product.maxStock * 0.9 ? "full" : "ok";
  const stockColor = stockSt === "critical" ? "#EF4444" : stockSt === "low" ? "#F59E0B" : stockSt === "full" ? "#3B82F6" : "#10B981";
  const stockLabel = stockSt === "critical" ? "Нет на складе" : stockSt === "low" ? "Мало" : stockSt === "full" ? "Склад полон" : "В норме";

  const linkedDeliveries = deliveries
    .filter(d => d.items.some(it => it.productId === product.id))
    .sort((a, b) => b.expectedDate.localeCompare(a.expectedDate));

  const linkedShipments = shipments
    .filter(s => s.items.some(it => it.productId === product.id))
    .sort((a, b) => b.date.localeCompare(a.date));

  const linkedOrders = orders
    .filter(o => (o.linkedProductIds ?? []).includes(product.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const totalDelivered = linkedDeliveries
    .filter(d => d.status === "received")
    .reduce((s, d) => s + (d.items.find(i => i.productId === product.id)?.qty ?? 0), 0);

  const totalShipped = linkedShipments
    .filter(s => s.status === "delivered" || s.status === "dispatched")
    .reduce((s, sh) => s + (sh.items.find(i => i.productId === product.id)?.qty ?? 0), 0);

  const delivStatusCls: Record<string, string> = {
    expected: "bg-amber-50 text-amber-700 border-amber-200",
    received: "bg-emerald-50 text-emerald-700 border-emerald-200",
    partial:  "bg-orange-50 text-orange-700 border-orange-200",
    cancelled:"bg-gray-100 text-gray-500 border-gray-200",
  };
  const delivStatusLabel: Record<string, string> = {
    expected: "Ожидается", received: "Получено", partial: "Частично", cancelled: "Отменено"
  };
  const shipStatusCls: Record<string, string> = {
    draft:     "bg-gray-100 text-gray-600 border-gray-200",
    dispatched:"bg-blue-50 text-blue-700 border-blue-200",
    delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
    cancelled: "bg-red-50 text-red-600 border-red-200",
  };
  const shipStatusLabel: Record<string, string> = {
    draft: "Черновик", dispatched: "В пути", delivered: "Доставлено", cancelled: "Отменено"
  };

  return (
    <div className="flex flex-col gap-6">

      {/* ── Header ── */}
      <Card>
        <div className="flex flex-col sm:flex-row gap-5">
          <div className="w-28 h-28 rounded-xl overflow-hidden bg-gray-100 shrink-0 flex items-center justify-center">
            {product.photo
              ? <img src={product.photo} alt={product.name} className="w-full h-full object-cover"/>
              : <svg viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth={1} className="w-10 h-10">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {product.category && <span className="text-xs text-gray-400">{product.category}</span>}
              <span className="text-xs font-mono text-gray-400">{product.sku}</span>
              <span className="text-xs px-1.5 py-0.5 rounded text-white text-[10px] font-medium"
                style={{ background: stockColor }}>{stockLabel}</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 leading-tight">{product.name}</h2>
            {product.description && <p className="text-sm text-gray-500 mt-1 leading-relaxed">{product.description}</p>}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100">
              {[
                { label: "Единица",        value: product.unit },
                { label: "Место хранения", value: product.location || "—" },
                { label: "Поставщик",      value: supplier?.name ?? "—" },
                { label: "Контакт",        value: supplier?.contact ?? "—" },
              ].map(m => (
                <div key={m.label}>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">{m.label}</p>
                  <p className="text-sm font-medium text-gray-800 mt-0.5 truncate">{m.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* ── Financial KPIs ── */}
      <div>
        <SectionAnchor id="financials" label="Финансы"/>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiPill label="Себестоимость" value={`${fmt(product.costPrice)} ${currency}`} sub={`за ${product.unit}`}/>
          <KpiPill label="Цена продажи"  value={`${fmt(product.sellPrice)} ${currency}`} sub={`за ${product.unit}`} accent/>
          <KpiPill label="Маржа"         value={`${margin}%`} ok={margin >= 25} red={margin < 10}/>
          <KpiPill label="Наценка"       value={`+${fmt(product.sellPrice - product.costPrice)} ${currency}`} ok={(product.sellPrice - product.costPrice) > 0}/>
        </div>
      </div>

      {/* ── Stock ── */}
      <div>
        <SectionAnchor id="stock" label="Запасы на складе"/>
        <Card>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Текущий остаток</p>
                <p className="text-2xl font-bold tabular-nums mt-0.5" style={{ color: stockColor }}>
                  {product.stock} <span className="text-base font-normal text-gray-400">{product.unit}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Стоимость запаса</p>
                <p className="text-lg font-semibold text-gray-900 tabular-nums mt-0.5">{fmt(product.stock * product.costPrice)} {currency}</p>
              </div>
            </div>
            <div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${stockPct}%`, backgroundColor: stockColor }}/>
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1.5">
                <span>0</span>
                <span>мин: {product.minStock} {product.unit}</span>
                <span>макс: {product.maxStock || "∞"} {product.unit}</span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-gray-100">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Поставлено</p>
                <p className="text-sm font-semibold text-gray-800 mt-0.5 tabular-nums">{totalDelivered} {product.unit}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Отгружено</p>
                <p className="text-sm font-semibold text-gray-800 mt-0.5 tabular-nums">{totalShipped} {product.unit}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">Баланс</p>
                <p className={`text-sm font-semibold mt-0.5 tabular-nums ${totalDelivered - totalShipped >= 0 ? "text-green-600" : "text-red-500"}`}>
                  {totalDelivered - totalShipped >= 0 ? "+" : ""}{totalDelivered - totalShipped} {product.unit}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Deliveries ── */}
      <div>
        <SectionAnchor id="deliveries" label={`Поставки · ${linkedDeliveries.length}`}/>
        {linkedDeliveries.length === 0
          ? <Card><p className="text-sm text-gray-400 text-center py-5">Поставок по этой позиции не найдено</p></Card>
          : <Card>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                    {["Номер","Поставщик","Дата","Кол-во","Статус","Стоимость"].map(h => (
                      <th key={h} className="text-left pb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {linkedDeliveries.map(d => {
                    const it  = d.items.find(i => i.productId === product.id);
                    const sup = suppliers.find(s => s.id === d.supplierId);
                    return (
                      <tr key={d.id} onClick={() => onOpenDoc?.("delivery", d.id)}
                        className={onOpenDoc ? "cursor-pointer hover:bg-gray-50 transition-colors" : ""}>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-gray-700">{d.ref}</td>
                        <td className="py-3 pr-4 text-gray-700 text-xs">{sup?.name ?? "—"}</td>
                        <td className="py-3 pr-4 text-gray-400 text-xs">{fmtDate(d.expectedDate)}</td>
                        <td className="py-3 pr-4 font-bold tabular-nums text-gray-900">{it?.qty ?? 0} {product.unit}</td>
                        <td className="py-3 pr-4">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${delivStatusCls[d.status]}`}>
                            {delivStatusLabel[d.status]}
                          </span>
                        </td>
                        <td className="py-3 text-gray-700 font-semibold tabular-nums">
                          {fmt((it?.qty ?? 0) * product.costPrice)} {currency}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>}
      </div>

      {/* ── Shipments ── */}
      <div>
        <SectionAnchor id="shipments" label={`Отгрузки · ${linkedShipments.length}`}/>
        {linkedShipments.length === 0
          ? <Card><p className="text-sm text-gray-400 text-center py-5">Отгрузок по этой позиции не найдено</p></Card>
          : <Card>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                    {["Номер","Направление","Дата","Кол-во","Статус","Выручка"].map(h => (
                      <th key={h} className="text-left pb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 pr-4">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {linkedShipments.map(s => {
                    const it = s.items.find(i => i.productId === product.id);
                    return (
                      <tr key={s.id} onClick={() => onOpenDoc?.("shipment", s.id)}
                        className={onOpenDoc ? "cursor-pointer hover:bg-gray-50 transition-colors" : ""}>
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-gray-700">{s.ref}</td>
                        <td className="py-3 pr-4 text-gray-600 text-xs max-w-[150px] truncate">{s.destination}</td>
                        <td className="py-3 pr-4 text-gray-400 text-xs">{fmtDate(s.date)}</td>
                        <td className="py-3 pr-4 font-bold tabular-nums text-gray-900">{it?.qty ?? 0} {product.unit}</td>
                        <td className="py-3 pr-4">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${shipStatusCls[s.status]}`}>
                            {shipStatusLabel[s.status]}
                          </span>
                        </td>
                        <td className="py-3 text-emerald-600 font-semibold tabular-nums">
                          {fmt((it?.qty ?? 0) * product.sellPrice)} {currency}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>}
      </div>

      {/* ── Orders ── */}
      {linkedOrders.length > 0 && (
        <div>
          <SectionAnchor id="orders" label={`Заказы · ${linkedOrders.length}`}/>
          <Card>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                  {["Номер","Клиент","Изделие","Стадия","Создан"].map(h => (
                    <th key={h} className="text-left pb-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {linkedOrders.map(o => {
                  const st = STAGES.find(s => s.key === o.stage);
                  return (
                    <tr key={o.id} onClick={() => onOpenDoc?.("order", o.id)}
                      className={onOpenDoc ? "cursor-pointer hover:bg-gray-50 transition-colors" : ""}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-gray-700">{o.ref}</td>
                      <td className="py-3 pr-4 text-gray-600 text-xs">{o.clientName}</td>
                      <td className="py-3 pr-4 text-gray-800 font-medium text-xs">{o.productName}</td>
                      <td className="py-3 pr-4">
                        {st && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${st.bg} ${st.color} ${st.border}`}>{st.label}</span>}
                      </td>
                      <td className="py-3 text-gray-400 text-xs">{fmtDate(o.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* ── Supplier ── */}
      {supplier && (
        <div>
          <SectionAnchor id="supplier" label="Поставщик"/>
          <Card>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-gray-800 font-black text-base"
                style={{ background: "#F3F4F6" }}>
                {supplier.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Название",      value: supplier.name },
                  { label: "Контакт",       value: supplier.contact || "—" },
                  { label: "Email",         value: supplier.email || "—" },
                  { label: "Телефон",       value: supplier.phone || "—" },
                  { label: "Страна",        value: supplier.country || "—" },
                  { label: "Адрес",         value: supplier.address || "—" },
                  { label: "Рейтинг",       value: supplier.rating ? `${supplier.rating}/5 ★` : "—" },
                  { label: "Всего заказов", value: String(supplier.totalOrders || 0) },
                ].map(m => (
                  <div key={m.label}>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{m.label}</p>
                    <p className="text-sm font-medium text-gray-800 mt-0.5">{m.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── Nav sidebar (desktop) ────────────────────────────────────────────────────
const ORDER_NAV = [
  { id: "financials", label: "Финансы" },
  { id: "samples",    label: "Образцы" },
  { id: "timeline",   label: "Хронология" },
  { id: "materials",  label: "Материалы" },
  { id: "items",      label: "Позиции" },
  { id: "linked",     label: "Склад" },
];
const DELIVERY_NAV = [{ id: "items", label: "Позиции" }];
const SHIPMENT_NAV = [
  { id: "financials", label: "Финансы" },
  { id: "items",      label: "Состав" },
  { id: "timeline",   label: "История" },
];
const PRODUCT_NAV = [
  { id: "financials", label: "Финансы" },
  { id: "stock",      label: "Запасы" },
  { id: "deliveries", label: "Поставки" },
  { id: "shipments",  label: "Отгрузки" },
  { id: "orders",     label: "Заказы" },
  { id: "supplier",   label: "Поставщик" },
];

function SideNav({ items }: { items: { id: string; label: string }[] }) {
  const scroll = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <nav className="flex flex-col gap-1">
      {items.map(it => (
        <button key={it.id} onClick={() => scroll(it.id)}
          className="text-left px-3 py-2 rounded-lg text-sm font-medium text-gray-500 hover:bg-white hover:text-gray-900 transition-all">
          {it.label}
        </button>
      ))}
    </nav>
  );
}

// ─── Main DocView ─────────────────────────────────────────────────────────────
type DocType = "order" | "delivery" | "shipment" | "product";

export default function DocView({ type, id, state, onClose, onOpenDoc }: {
  type: DocType; id: string; state: AppState; onClose: () => void; onOpenDoc?: OpenDoc;
}) {
  const contentRef = useRef<HTMLDivElement>(null);

  const order    = type === "order"    ? state.orders.find(o => o.id === id)        : null;
  const delivery = type === "delivery" ? state.deliveries.find(d => d.id === id)    : null;
  const shipment = type === "shipment" ? state.shipments.find(s => s.id === id)     : null;
  const product  = type === "product"  ? state.products.find(p => p.id === id)      : null;

  const entity = order ?? delivery ?? shipment ?? product;
  if (!entity) return null;

  const typeLabel = type === "order" ? "Заказ" : type === "delivery" ? "Поставка" : type === "shipment" ? "Отгрузка" : "Товар";
  const ref = (entity as Order | Delivery | Shipment).ref ?? (entity as Product).name;
  const navItems = type === "order" ? ORDER_NAV : type === "delivery" ? DELIVERY_NAV : type === "product" ? PRODUCT_NAV : SHIPMENT_NAV;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-gray-50">

      {/* ── Topbar ── */}
      <div className="h-14 shrink-0 flex items-center gap-2 sm:gap-4 px-3 sm:px-5 bg-white border-b border-gray-200 min-w-0"
        style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
        <button onClick={onClose}
          className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 px-2 sm:px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-all shrink-0">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          <span className="hidden sm:inline">Назад</span>
        </button>
        <div className="h-5 w-px bg-gray-200 shrink-0 hidden sm:block"/>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded text-gray-600 shrink-0"
            style={{ background: "rgba(0,0,0,0.06)" }}>{typeLabel}</span>
          <span className="font-mono text-sm font-bold text-gray-900 truncate">{ref}</span>
        </div>
        <div className="flex-1"/>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-gray-700 px-2 sm:px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-all shrink-0">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="w-4 h-4">
            <path d="M6 9V2h12v7 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v8H6z"/>
          </svg>
          <span className="hidden sm:inline">Печать</span>
        </button>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 min-h-0">

        {/* Left sidebar - desktop only */}
        <aside className="hidden lg:flex w-48 shrink-0 flex-col p-4 gap-2 border-r border-gray-200 bg-white sticky top-0 self-start h-[calc(100vh-3.5rem)] overflow-y-auto">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-3 mb-1">Разделы</p>
          <SideNav items={navItems}/>
        </aside>

        {/* Main content */}
        <main ref={contentRef} className="flex-1 overflow-y-auto">
          <div className="w-full p-4 sm:p-6 lg:p-8 pb-20">
            {order    && <OrderDoc    order={order}       state={state} onOpenDoc={onOpenDoc}/>}
            {delivery && <DeliveryDoc delivery={delivery} state={state} onOpenDoc={onOpenDoc}/>}
            {shipment && <ShipmentDoc shipment={shipment} state={state} onOpenDoc={onOpenDoc}/>}
            {product  && <ProductDoc  product={product}   state={state} onOpenDoc={onOpenDoc}/>}
          </div>
        </main>
      </div>
    </div>
  );
}
