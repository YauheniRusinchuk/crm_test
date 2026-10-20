import type { AppState } from "../types";
import { PageHeader } from "../components/ui";
import { STAGES } from "../config/stages";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";

const PURPLE = "#7C3AED";
const VIOLET = "#8B5CF6";
const PINK = "#EC4899";
const EMERALD = "#10B981";
const AMBER = "#F59E0B";
const BLUE = "#3B82F6";
const PIE_COLORS = [PURPLE, VIOLET, PINK, EMERALD, AMBER, BLUE, "#F97316", "#06B6D4"];

const fmt = (v: number) => Math.round(v).toLocaleString("ru-RU");

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-base font-bold text-gray-900">{children}</h2>;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl border p-5 ${className}`}
      style={{ borderColor: "rgba(124,58,237,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
      {children}
    </div>
  );
}

function KpiCard({ label, value, sub, accent = false }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="rounded-xl p-5 border"
      style={accent
        ? { background: "linear-gradient(135deg, #7C3AED, #8B5CF6)", borderColor: "transparent", boxShadow: "0 4px 16px rgba(124,58,237,0.3)" }
        : { background: "white", borderColor: "rgba(124,58,237,0.1)", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      <p className={`text-[10px] font-mono font-semibold uppercase tracking-widest ${accent ? "text-white/60" : "text-gray-400"}`}>{label}</p>
      <p className={`text-2xl font-bold mt-1 tabular-nums ${accent ? "text-white" : "text-gray-900"}`}>{value}</p>
      {sub && <p className={`text-xs mt-1 ${accent ? "text-white/60" : "text-gray-400"}`}>{sub}</p>}
    </div>
  );
}

export default function Analytics({ state }: { state: AppState }) {
  const { products, shipments, deliveries, suppliers, orders, currency } = state;

  const costValue = products.reduce((a, p) => a + p.stock * p.costPrice, 0);
  const sellValue = products.reduce((a, p) => a + p.stock * p.sellPrice, 0);
  const margin = sellValue - costValue;
  const marginPct = sellValue > 0 ? Math.round((margin / sellValue) * 100) : 0;
  const revenue = shipments.filter(s => s.status === "delivered").reduce((a, s) =>
    a + s.items.reduce((b, it) => { const p = products.find(x => x.id === it.productId); return b + (p ? it.qty * p.sellPrice : 0); }, 0), 0);

  // Orders by stage
  const stageData = STAGES.map(s => ({
    name: s.label, count: orders.filter(o => o.stage === s.key).length,
  }));

  // Orders profit data
  const orderProfit = orders.map(o => ({
    name: o.ref, revenue: o.totalQty * o.unitPrice, cost: o.totalQty * o.unitCost,
    profit: o.totalQty * (o.unitPrice - o.unitCost),
  })).sort((a, b) => b.profit - a.profit).slice(0, 8);

  // Materials by category donut
  const catMap: Record<string, number> = {};
  products.forEach(p => { catMap[p.category] = (catMap[p.category] ?? 0) + Math.round(p.stock * p.costPrice); });
  const catData = Object.entries(catMap).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }));
  const catTotal = catData.reduce((a, s) => a + s.value, 0);

  // Supplier reliability
  const supPerf = suppliers.map(s => {
    const dels = deliveries.filter(d => d.supplierId === s.id);
    const received = dels.filter(d => d.status === "received").length;
    const rate = dels.length > 0 ? Math.round((received / dels.length) * 100) : 0;
    return { name: s.name.split(" ")[0], rate, total: dels.length };
  }).filter(x => x.total > 0);

  // Shipment status bar
  const shipStatusData = [
    { name: "Черновик", value: shipments.filter(s => s.status === "draft").length },
    { name: "В пути", value: shipments.filter(s => s.status === "dispatched").length },
    { name: "Доставлено", value: shipments.filter(s => s.status === "delivered").length },
    { name: "Отменено", value: shipments.filter(s => s.status === "cancelled").length },
  ];

  // Stock health
  const healthy = products.filter(p => p.stock > p.minStock).length;
  const low = products.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
  const out = products.filter(p => p.stock === 0).length;
  const stockPie = [
    { name: "Норма", value: healthy },
    { name: "Ниже мин.", value: low },
    { name: "Нет на складе", value: out },
  ].filter(x => x.value > 0);
  const stockColors = [EMERALD, AMBER, "#EF4444"];

  // Revenue trend (mock monthly from existing data)
  const months = ["Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен"];
  const revTrend = months.map((m, i) => ({
    month: m,
    revenue: Math.round(revenue * (0.4 + (i * 0.1)) + Math.random() * 20000),
    orders: Math.round(orders.length * (0.5 + i * 0.08)),
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Аналитика" sub="Финансовые показатели · производство · склад" />

      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Потенц. выручка склад" value={`${fmt(sellValue)} ${currency}`} sub={`маржа ${marginPct}%`} accent />
        <KpiCard label="Выручка отгрузок" value={`${fmt(revenue)} ${currency}`} />
        <KpiCard label="Маржа склада" value={`${fmt(margin)} ${currency}`} />
        <KpiCard label="Заказов производства" value={String(orders.length)} sub={`${orders.filter(o => o.stage === "payment").length} оплачено`} />
      </div>

      {/* Revenue trend + orders by stage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <SectionTitle>Тренд выручки</SectionTitle>
          <p className="text-xs text-gray-400 mt-0.5 mb-4">Динамика за последние месяцы</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={revTrend} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6"/>
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false}/>
              <YAxis width={56} tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} tickFormatter={fmt}/>
              <Tooltip formatter={(v) => `${Number(v).toLocaleString("ru-RU")} ${currency}`}
                contentStyle={{ borderRadius: 10, border: "1px solid #EDE9FE", fontSize: 12 }}/>
              <Line type="monotone" dataKey="revenue" stroke={PURPLE} strokeWidth={2.5} dot={{ r: 3, fill: PURPLE }} name="Выручка"/>
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle>Заказы по стадиям</SectionTitle>
          <p className="text-xs text-gray-400 mt-0.5 mb-4">Количество заказов в каждой стадии пайплайна</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stageData} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6"/>
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#9CA3AF" }} axisLine={false} tickLine={false}/>
              <YAxis width={28} tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} allowDecimals={false}/>
              <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #EDE9FE", fontSize: 12 }}/>
              <Bar dataKey="count" name="Заказов" radius={[6, 6, 0, 0]}>
                {stageData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Order profitability + stock pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <SectionTitle>Прибыльность заказов</SectionTitle>
          <p className="text-xs text-gray-400 mt-0.5 mb-4">Выручка и прибыль по топ-8 заказам</p>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={orderProfit} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6"/>
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#9CA3AF" }} axisLine={false} tickLine={false}/>
              <YAxis width={56} tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} tickFormatter={fmt}/>
              <Tooltip formatter={(v) => `${Number(v).toLocaleString("ru-RU")} ${currency}`}
                contentStyle={{ borderRadius: 10, border: "1px solid #EDE9FE", fontSize: 12 }}/>
              <Bar dataKey="revenue" name="Выручка" fill={VIOLET} radius={[4, 4, 0, 0]} fillOpacity={0.8}/>
              <Bar dataKey="profit" name="Прибыль" fill={EMERALD} radius={[4, 4, 0, 0]}/>
              <Legend wrapperStyle={{ fontSize: 11 }}/>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionTitle>Состояние склада</SectionTitle>
          <p className="text-xs text-gray-400 mt-0.5 mb-3">Распределение позиций</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={stockPie} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                {stockPie.map((_, i) => <Cell key={i} fill={stockColors[i]}/>)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }}/>
              <Legend wrapperStyle={{ fontSize: 11 }}/>
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-2">
            {stockPie.map((s, i) => (
              <div key={s.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: stockColors[i] }}/>
                  <span className="text-gray-600">{s.name}</span>
                </div>
                <span className="font-semibold tabular-nums">{s.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Materials by category + supplier reliability */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <SectionTitle>Склад по категориям (Br)</SectionTitle>
          <p className="text-xs text-gray-400 mt-0.5 mb-4">Стоимость запасов в разрезе категорий материалов</p>
          <div className="flex flex-col items-center gap-4">
            <div className="w-[200px] h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={catData} cx="50%" cy="50%" innerRadius={52} outerRadius={80} paddingAngle={3} dataKey="value">
                    {catData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]}/>)}
                  </Pie>
                  <Tooltip formatter={(v) => `${Number(v).toLocaleString("ru-RU")} ${currency}`} contentStyle={{ borderRadius: 10, fontSize: 12 }}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full space-y-2">
              {catData.map((s, i) => {
                const share = catTotal > 0 ? Math.round((s.value / catTotal) * 100) : 0;
                return (
                  <div key={s.name} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}/>
                    <span className="flex-1 min-w-0 text-gray-700 truncate">{s.name}</span>
                    <span className="tabular-nums text-gray-400 shrink-0">{share}%</span>
                    <span className="tabular-nums font-semibold text-gray-900 shrink-0">{s.value.toLocaleString("ru-RU")} {currency}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card>
          <SectionTitle>Надёжность поставщиков</SectionTitle>
          <p className="text-xs text-gray-400 mt-0.5 mb-4">% своевременно выполненных поставок</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={supPerf} layout="vertical" margin={{ top: 4, right: 30, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" horizontal={false}/>
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`}/>
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#6B7280" }} axisLine={false} tickLine={false} width={80}/>
              <Tooltip formatter={(v) => `${Number(v)}%`} contentStyle={{ borderRadius: 10, fontSize: 12 }}/>
              <Bar dataKey="rate" name="Выполнено" radius={[0, 6, 6, 0]}>
                {supPerf.map((s, i) => <Cell key={i} fill={s.rate >= 80 ? EMERALD : s.rate >= 50 ? AMBER : "#EF4444"}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Shipment status mini bar */}
          <div className="mt-5 pt-4 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-600 mb-3">Статусы отгрузок</p>
            <div className="flex gap-2">
              {shipStatusData.map((s, i) => (
                <div key={s.name} className="flex-1 text-center">
                  <div className="text-lg font-bold tabular-nums" style={{ color: PIE_COLORS[i] }}>{s.value}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{s.name}</div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
