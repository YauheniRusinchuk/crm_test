import { useCounter, useInView } from "../hooks";
import type { AppState, Order, Page } from "../types";
import { BarChart, Card, CardHeader, PageHeader } from "../components/ui";
import { STAGES } from "../config/stages";
import { shopRisk, SHOP_STAGES, buildPurchaseSuggestions, loadAiRules, loadAiPrefs, isConsumable } from "../lib/productionNeed";

function lastActivityDate(o: Order): string {
  const dates = [o.createdAt, ...(o.timeline ?? []).map(e => e.date.slice(0, 10))];
  return dates.sort().at(-1) ?? o.createdAt;
}

function StockRing({ label, value, total, color }: {
  label: string; value: number; total: number; color: string;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const r = 32; const circ = 2 * Math.PI * r;
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 flex items-center gap-4">
      <svg viewBox="0 0 72 72" className="w-12 h-12 -rotate-90 shrink-0">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#E5E7EB" strokeWidth="6"/>
        <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={circ - (pct / 100) * circ}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.8s ease" }}/>
      </svg>
      <div>
        <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
        <p className="text-xs text-gray-500 mt-0.5">{label}</p>
        <p className="text-[10px] text-gray-400">{pct}%</p>
      </div>
    </div>
  );
}

function Metric({ label, value, suffix = "", sub, delay = 0 }: {
  label: string; value: number; suffix?: string; sub?: string; delay?: number;
}) {
  const { ref, inView } = useInView();
  const count = useCounter(value, 900, inView);
  return (
    <div ref={ref} className="bg-white border border-gray-200 rounded-lg p-5"
      style={{ opacity: inView ? 1 : 0, transition: `opacity 0.3s ease ${delay}s` }}>
      <p className="text-xs text-gray-500 mb-2">{label}</p>
      <p className="text-2xl font-bold text-gray-900 tabular-nums">{count.toLocaleString("ru-RU")}</p>
      {(suffix || sub) && (
        <p className="text-xs text-gray-400 mt-1">
          {suffix.trim()}
          {suffix && sub ? " · " : ""}
          {sub}
        </p>
      )}
    </div>
  );
}

export default function Dashboard({ state, setPage, onOpenDoc }: {
  state: AppState; setPage?: (p: Page) => void; onOpenDoc?: (id: string) => void;
}) {
  const { products, shipments, deliveries, orders, suppliers, currency } = state;

  const totalCost  = products.reduce((a, p) => a + p.stock * p.costPrice, 0);
  const totalSell  = products.reduce((a, p) => a + p.stock * p.sellPrice, 0);
  const dispatched = shipments.filter(s => s.status === "dispatched").length;
  const expected   = deliveries.filter(d => d.status === "expected").length;
  const revenue    = shipments
    .filter(s => s.status === "delivered")
    .reduce((a, s) => a + s.items.reduce((b, it) => {
      const p = products.find(x => x.id === it.productId);
      return b + (p ? it.qty * p.sellPrice : 0);
    }, 0), 0);

  const catMap: Record<string, number> = {};
  products.forEach(p => { catMap[p.category] = (catMap[p.category] ?? 0) + p.stock * p.costPrice; });
  const catData = Object.entries(catMap).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value: Math.round(value) }));

  const recentOrders = [...orders]
    .sort((a, b) => lastActivityDate(b).localeCompare(lastActivityDate(a)))
    .slice(0, 8);

  const materials = products.filter(isConsumable);
  const healthy = materials.filter(p => p.stock > p.minStock).length;
  const low     = materials.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
  const out     = materials.filter(p => p.stock === 0).length;
  const needsReorder = buildPurchaseSuggestions(products, suppliers, orders, deliveries, loadAiRules(), loadAiPrefs());
  const inShop = orders.filter(o => SHOP_STAGES.has(o.stage));
  const shopPcs = inShop.reduce((a, o) => a + o.totalQty, 0);
  const overdueShop = orders.filter(o => o.dueDate && new Date(o.dueDate) < new Date() && o.stage !== "payment").length;
  const risk = shopRisk(orders, products, deliveries);

  return (
    <div className="flex flex-col gap-5">

      <PageHeader
        title="Производство и склад"
        sub={new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        action={needsReorder.length > 0 ? (
          <button onClick={() => setPage?.("ai_orders")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
            style={{ background: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)" }}>
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path d="M10 2l1.5 4.5L16 8l-4.5 1.5L10 14l-1.5-4.5L4 8l4.5-1.5L10 2z"/>
            </svg>
            ИИ-закупки · {needsReorder.length} {needsReorder.length === 1 ? "позиция" : needsReorder.length < 5 ? "позиции" : "позиций"}
          </button>
        ) : undefined}
      />

      {risk.length > 0 && (
        <button type="button" onClick={() => setPage?.("ai_orders")}
          className="text-left rounded-xl border border-red-100 bg-red-50 px-4 py-3 flex items-start gap-3 hover:bg-red-100/60 transition-colors">
          <span className="text-red-500 font-bold">!</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-red-800">Не хватает ткани на пошив — {risk.length} {risk.length === 1 ? "позиция" : "позиций"}</p>
            <p className="text-xs text-red-700/80 mt-0.5 truncate">
              {risk.map(r => r.name).join(", ")} · открыть ИИ-закупки
            </p>
          </div>
        </button>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button type="button" onClick={() => setPage?.("orders")} className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:border-gray-300 transition-colors">
          <p className="text-xs text-gray-500 mb-1">В цехе сейчас</p>
          <p className="text-2xl font-bold tabular-nums text-gray-900">{inShop.length}</p>
          <p className="text-xs text-gray-400 mt-1">{shopPcs} шт. на закупке, пошиве и ВТО</p>
        </button>
        <button type="button" onClick={() => setPage?.("orders")} className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:border-gray-300 transition-colors">
          <p className="text-xs text-gray-500 mb-1">Просроченные партии</p>
          <p className={`text-2xl font-bold tabular-nums ${overdueShop ? "text-red-600" : "text-gray-900"}`}>{overdueShop}</p>
          <p className="text-xs text-gray-400 mt-1">срок вышел, ещё не оплачены</p>
        </button>
        <button type="button" onClick={() => setPage?.("reports")} className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:border-gray-300 transition-colors">
          <p className="text-xs text-gray-500 mb-1">Ткани на пошив</p>
          <p className={`text-2xl font-bold tabular-nums ${risk.length ? "text-red-600" : "text-gray-900"}`}>{risk.length}</p>
          <p className="text-xs text-gray-400 mt-1">{risk.length ? "не хватает метров — отчёт" : "на партии в цехе хватает"}</p>
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric label="Стоимость остатков"  value={totalCost}  suffix={` ${currency}`} sub="по себестоимости"   delay={0}/>
        <Metric label="Потенц. выручка"     value={totalSell}  suffix={` ${currency}`} sub="по ценам продажи"   delay={0.05}/>
        <Metric label="Выручка отгрузок"    value={revenue}    suffix={` ${currency}`} sub="по доставленным"    delay={0.1}/>
        <Metric label="В пути / ожидается"  value={dispatched + expected}               sub={`${dispatched} отгрузок · ${expected} поставок`} delay={0.15}/>
      </div>

      {/* Stock health */}
      <div>
        <p className="text-xs text-gray-500 mb-3">Состояние запасов</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StockRing label="В норме"        value={healthy} total={materials.length} color="#6B7280"/>
          <StockRing label="Ниже минимума"  value={low}     total={materials.length} color="#9CA3AF"/>
          <StockRing label="Нет на складе"  value={out}     total={materials.length} color="#D1D5DB"/>
        </div>
      </div>

      {/* Category chart */}
      <Card>
        <CardHeader title="Запасы по категориям"/>
        <div className="p-5">
          <BarChart data={catData} suffix={currency}/>
        </div>
      </Card>

      {/* Activity table — from orders */}
      <Card>
        <CardHeader
          title="Последние операции"
          action={
            <button onClick={() => setPage?.("orders")}
              className="text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors">
              Все заказы →
            </button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                {["Заказ", "Клиент", "Партия", "Срок", "Статус"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-xs text-gray-400 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentOrders.length === 0
                ? <tr><td colSpan={5} className="py-10 text-center text-sm text-gray-400">Нет заказов</td></tr>
                : recentOrders.map(o => {
                  const stage = STAGES.find(s => s.key === o.stage);
                  const overdue = o.dueDate && new Date(o.dueDate) < new Date() && o.stage !== "payment";
                  return (
                    <tr key={o.id} onClick={() => onOpenDoc?.(o.id)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-gray-700">{o.ref}</td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-semibold text-gray-900 truncate max-w-[180px]">{o.clientName}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm text-gray-700 truncate max-w-[200px]">{o.productName}</p>
                        <p className="text-[10px] text-gray-400 truncate">{o.totalQty} шт.{o.fabric ? ` · ${o.fabric}` : ""}{o.color ? ` · ${o.color}` : ""}</p>
                      </td>
                      <td className={`px-5 py-3.5 text-xs tabular-nums ${overdue ? "text-red-500 font-semibold" : "text-gray-400"}`}>
                        {o.dueDate || lastActivityDate(o)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-medium rounded border ${stage?.bg ?? "bg-gray-100"} ${stage?.color ?? "text-gray-600"} ${stage?.border ?? "border-gray-200"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${stage?.dot ?? "bg-gray-400"}`}/>
                          {stage?.label ?? o.stage}
                        </span>
                      </td>
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      </Card>

    </div>
  );
}
