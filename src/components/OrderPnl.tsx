import { useState } from "react";
import type { Order } from "../types";

// ─── Cost row editor ──────────────────────────────────────────────────────────
function CostRow({ label, value, color, hint, onChange }: {
  label: string; value: number; color: string; hint?: string;
  onChange: (v: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState("");
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0 group">
      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${color}`}/>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-gray-800">{label}</p>
        {hint && <p className="text-[10px] text-gray-400">{hint}</p>}
      </div>
      {editing ? (
        <input
          autoFocus
          type="number"
          value={raw}
          onChange={e => setRaw(e.target.value)}
          onBlur={() => { onChange(+raw || 0); setEditing(false); }}
          onKeyDown={e => { if (e.key === "Enter") { onChange(+raw || 0); setEditing(false); } if (e.key === "Escape") setEditing(false); }}
          className="w-28 text-right text-sm font-bold tabular-nums px-2 py-1 rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-200"
        />
      ) : (
        <button
          onClick={() => { setRaw(String(value || "")); setEditing(true); }}
          className={`text-sm font-bold tabular-nums px-3 py-1 rounded-lg transition-all hover:bg-gray-100 ${value > 0 ? "text-gray-900" : "text-gray-300"}`}
          title="Нажмите для изменения"
        >
          {value > 0 ? value.toLocaleString("ru-RU") : "—"}
          <span className="ml-0.5 opacity-0 group-hover:opacity-40 text-[10px] font-normal"> ✏</span>
        </button>
      )}
    </div>
  );
}

// ─── Donut chart (pure SVG) ───────────────────────────────────────────────────
function DonutChart({ slices }: { slices: { value: number; color: string; label: string }[] }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  if (total === 0) return (
    <div className="w-32 h-32 rounded-full border-8 border-gray-100 flex items-center justify-center">
      <p className="text-[10px] text-gray-400 text-center">нет данных</p>
    </div>
  );
  let offset = -90;
  const R = 54; const cx = 64; const cy = 64; const stroke = 18;
  const circ = 2 * Math.PI * R;
  const segs = slices.filter(s => s.value > 0).map(s => {
    const pct = s.value / total;
    const dash = pct * circ;
    const gap = circ - dash;
    const seg = { ...s, pct, dash, gap, offset };
    offset += pct * 360;
    return seg;
  });
  return (
    <svg viewBox="0 0 128 128" className="w-32 h-32">
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="#F3F4F6" strokeWidth={stroke}/>
      {segs.map((s, i) => (
        <circle key={i} cx={cx} cy={cy} r={R} fill="none"
          stroke={s.color} strokeWidth={stroke}
          strokeDasharray={`${s.dash} ${s.gap}`}
          strokeDashoffset={-(s.offset / 360) * circ - circ * 0.25}
          strokeLinecap="butt"
          style={{ transition: "stroke-dasharray 0.5s ease" }}
        />
      ))}
      <circle cx={cx} cy={cy} r={R - stroke / 2 - 2} fill="white"/>
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function OrderPnl({ order, currency, onUpdate }: {
  order: Order; currency: string; onUpdate: (updated: Order) => void;
}) {
  const qty = order.totalQty || 1;
  const revenue = qty * order.unitPrice;

  const mat = order.materialCostDirect ?? 0;
  const labor = order.laborCostTotal ?? 0;
  const overhead = order.overheadTotal ?? 0;
  const other = order.otherCosts ?? 0;
  const paid = order.paidTotal ?? 0;
  const advance = order.advancePayment ?? 0;

  const totalCosts = mat + labor + overhead + other;
  const profit = revenue - totalCosts;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const roi = totalCosts > 0 ? (profit / totalCosts) * 100 : 0;
  const unitProfit = profit / qty;
  const balance = paid > 0 ? revenue - paid : revenue - advance;

  const upd = (patch: Partial<Order>) => onUpdate({ ...order, ...patch });

  const costSlices = [
    { value: mat,      color: "#F97316", label: "Материалы"    },
    { value: labor,    color: "#6366F1", label: "Работа"       },
    { value: overhead, color: "#A855F7", label: "Накладные"    },
    { value: other,    color: "#94A3B8", label: "Прочее"       },
  ];

  const profitSlices = [
    { value: Math.max(profit, 0), color: "#10B981", label: "Прибыль" },
    { value: totalCosts,          color: "#F3F4F6", label: "Затраты" },
  ];

  const marginColor = margin >= 30 ? "#10B981" : margin >= 15 ? "#F59E0B" : "#EF4444";
  const marginLabel = margin >= 30 ? "Отличная маржа" : margin >= 15 ? "Средняя маржа" : margin > 0 ? "Низкая маржа" : "Убыток";

  return (
    <div className="flex flex-col gap-5">

      {/* Hero P&L card */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(135deg, #1E1035 0%, #2D1A5E 50%, #1A2A4A 100%)" }}>
        <div className="px-5 pt-5 pb-3">
          <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-white/40 mb-1">P&L · {order.ref}</p>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] text-white/50 mb-0.5">Прибыль с заказа</p>
              <p className={`text-3xl font-black tabular-nums ${profit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {profit >= 0 ? "+" : ""}{profit.toLocaleString("ru-RU")}
                <span className="text-base font-semibold ml-1 opacity-70">{currency}</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-white/50 mb-0.5">Маржа</p>
              <p className="text-2xl font-black" style={{ color: marginColor }}>{margin.toFixed(1)}%</p>
            </div>
          </div>
          {/* Margin bar */}
          <div className="mt-3 h-2 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.min(Math.max(margin, 0), 100)}%`, background: marginColor, boxShadow: `0 0 8px ${marginColor}80` }}/>
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[9px] text-white/30">0%</span>
            <span className="text-[9px] font-semibold" style={{ color: marginColor }}>{marginLabel}</span>
            <span className="text-[9px] text-white/30">100%</span>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/10">
          {[
            { label: "Выручка",    value: revenue.toLocaleString("ru-RU"),       sub: `${qty} шт. × ${order.unitPrice.toLocaleString("ru-RU")}` },
            { label: "Затраты",    value: totalCosts.toLocaleString("ru-RU"),     sub: totalCosts > 0 ? `${((totalCosts/revenue)*100).toFixed(0)}% от выручки` : "не указаны" },
            { label: "На ед.",     value: unitProfit.toLocaleString("ru-RU", { maximumFractionDigits: 0 }), sub: `${currency}/шт.` },
            { label: "ROI",        value: `${roi.toFixed(0)}%`,                  sub: "возврат инвест." },
          ].map((m, i) => (
            <div key={i} className={`px-3 sm:px-4 py-3 border-white/10 ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t sm:border-t-0" : ""} ${i > 0 ? "sm:border-l" : ""}`}>
              <p className="text-[9px] font-mono text-white/40 uppercase tracking-wider">{m.label}</p>
              <p className="text-sm font-bold text-white tabular-nums mt-0.5">{m.value}</p>
              <p className="text-[9px] text-white/30 mt-0.5">{m.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Cost breakdown editor */}
      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: "rgba(124,58,237,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
        <div className="flex items-center justify-between px-5 py-3 border-b" style={{ background: "rgba(244,243,255,0.6)", borderColor: "rgba(124,58,237,0.08)" }}>
          <div>
            <p className="text-xs font-bold text-gray-800">Себестоимость партии</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Нажмите на сумму для редактирования</p>
          </div>
          <span className="text-sm font-black text-gray-900 tabular-nums">{totalCosts.toLocaleString("ru-RU")} {currency}</span>
        </div>
        <div className="px-5">
          <CostRow
            label="Ткань и материалы"
            hint={`≈ ${qty} шт. × ${mat > 0 ? Math.round(mat / qty).toLocaleString("ru-RU") : "—"} ${currency}/шт.`}
            value={mat} color="bg-orange-400"
            onChange={v => upd({ materialCostDirect: v })}
          />
          <CostRow
            label="Трудозатраты (пошив, ВТО)"
            hint={`≈ ${qty} шт. × ${labor > 0 ? Math.round(labor / qty).toLocaleString("ru-RU") : "—"} ${currency}/шт.`}
            value={labor} color="bg-indigo-400"
            onChange={v => upd({ laborCostTotal: v })}
          />
          <CostRow
            label="Накладные расходы"
            hint="Аренда, коммунальные, логистика"
            value={overhead} color="bg-purple-400"
            onChange={v => upd({ overheadTotal: v })}
          />
          <CostRow
            label="Прочие расходы"
            hint="Образцы, правки, дополнительно"
            value={other} color="bg-slate-300"
            onChange={v => upd({ otherCosts: v })}
          />
        </div>

        {/* Per-unit breakdown */}
        {totalCosts > 0 && (
          <div className="mx-5 mb-4 mt-2 rounded-xl bg-gray-50 px-4 py-3">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Разбивка на единицу товара</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
              {[
                { label: "Материалы/шт.", value: mat / qty,      color: "text-orange-500" },
                { label: "Работа/шт.",    value: labor / qty,    color: "text-indigo-500" },
                { label: "Накладные/шт.", value: overhead / qty, color: "text-purple-500" },
                { label: "Прочие/шт.",    value: other / qty,    color: "text-slate-400"  },
              ].filter(r => r.value > 0).map(r => (
                <div key={r.label} className="flex items-center justify-between">
                  <span className="text-[10px] text-gray-500">{r.label}</span>
                  <span className={`text-[10px] font-bold tabular-nums ${r.color}`}>{r.value.toLocaleString("ru-RU", { maximumFractionDigits: 0 })} {currency}</span>
                </div>
              ))}
              <div className="col-span-1 sm:col-span-2 border-t border-gray-200 pt-1.5 mt-0.5 flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700">Итого/шт.</span>
                <span className="text-xs font-black text-gray-900 tabular-nums">{(totalCosts / qty).toLocaleString("ru-RU", { maximumFractionDigits: 0 })} {currency}</span>
              </div>
              <div className="col-span-1 sm:col-span-2 flex items-center justify-between">
                <span className="text-xs text-emerald-600 font-semibold">Прибыль/шт.</span>
                <span className={`text-xs font-black tabular-nums ${unitProfit >= 0 ? "text-emerald-600" : "text-red-500"}`}>{unitProfit.toLocaleString("ru-RU", { maximumFractionDigits: 0 })} {currency}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Visual cost split */}
      {totalCosts > 0 && (
        <div className="bg-white rounded-2xl border p-5" style={{ borderColor: "rgba(124,58,237,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
          <p className="text-xs font-bold text-gray-800 mb-4">Структура затрат</p>
          <div className="flex items-center gap-6">
            <DonutChart slices={costSlices}/>
            <div className="flex-1 flex flex-col gap-2">
              {costSlices.filter(s => s.value > 0).map(s => (
                <div key={s.label}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }}/>
                      <span className="font-medium text-gray-700">{s.label}</span>
                    </div>
                    <span className="font-bold text-gray-900 tabular-nums">{((s.value / totalCosts) * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${(s.value / totalCosts) * 100}%`, background: s.color }}/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Payments tracker */}
      <div className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: "rgba(124,58,237,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
        <div className="px-5 py-3 border-b" style={{ background: "rgba(244,243,255,0.6)", borderColor: "rgba(124,58,237,0.08)" }}>
          <p className="text-xs font-bold text-gray-800">Расчёты с клиентом</p>
        </div>
        <div className="px-5">
          <CostRow
            label="Аванс получен"
            hint={revenue > 0 ? `${((advance / revenue) * 100).toFixed(0)}% от суммы` : undefined}
            value={advance} color="bg-emerald-400"
            onChange={v => upd({ advancePayment: v })}
          />
          <CostRow
            label="Итого оплачено"
            hint="Аванс + все поступления"
            value={paid} color="bg-green-500"
            onChange={v => upd({ paidTotal: v })}
          />
        </div>
        <div className="mx-5 mb-4 mt-1">
          <div className="flex items-center justify-between px-4 py-3 rounded-xl" style={{ background: balance > 0 ? "rgba(239,68,68,0.06)" : "rgba(16,185,129,0.06)", border: `1px solid ${balance > 0 ? "rgba(239,68,68,0.15)" : "rgba(16,185,129,0.15)"}` }}>
            <span className="text-sm font-bold text-gray-700">
              {balance > 0 ? "Остаток к получению" : "Переплата"}
            </span>
            <span className={`text-base font-black tabular-nums ${balance > 0 ? "text-red-500" : "text-emerald-600"}`}>
              {balance > 0 ? "" : "+"}{(Math.abs(balance)).toLocaleString("ru-RU")} {currency}
            </span>
          </div>
          {revenue > 0 && (paid > 0 || advance > 0) && (
            <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-700 bg-emerald-400"
                style={{ width: `${Math.min(((paid || advance) / revenue) * 100, 100)}%` }}/>
            </div>
          )}
        </div>
      </div>

      {/* Quick tip */}
      {totalCosts === 0 && (
        <div className="rounded-xl border border-dashed border-gray-200 px-4 py-3 text-xs text-gray-400 text-center">
          Введите затраты выше, чтобы увидеть реальную прибыль по заказу
        </div>
      )}
    </div>
  );
}
