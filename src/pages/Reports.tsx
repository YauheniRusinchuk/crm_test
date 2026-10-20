import { useMemo, useState } from "react";
import type { AppState, Order, Product } from "../types";
import { Btn, PageHeader, SearchInput } from "../components/ui";
import { STAGES } from "../config/stages";

type ReportId = "shop" | "cut" | "fabric" | "margin" | "stock";

const SIZE_GRID = ["42", "44", "46", "48", "50", "52"] as const;
const METERS_PER_PC = 2.2;
const SHOP_STAGES = new Set(["materials", "sewing", "finishing"]);
const OPEN_STAGES = new Set(["request", "approval", "sample", "contract", "materials", "sewing", "finishing", "shipping"]);

const TABS: { id: ReportId; label: string; hint: string }[] = [
  { id: "shop",   label: "Цех",           hint: "Какие партии сейчас шьются и кто срывает срок" },
  { id: "cut",    label: "Раскрой",       hint: "Сколько изделий какого размера кроить" },
  { id: "fabric", label: "Ткань на пошив", hint: "Хватит ли метров на партии в работе" },
  { id: "margin", label: "Маржа партий",  hint: "Выручка, себестоимость и прибыль по заказам" },
  { id: "stock",  label: "Склад",         hint: "Остатки и позиции, которых не хватает" },
];

const money = (n: number) => Math.round(n).toLocaleString("ru-RU");
const todayISO = () => new Date().toISOString().slice(0, 10);
const overdue = (o: Order) => o.dueDate < todayISO() && o.stage !== "payment";
const stageInfo = (key: string) => STAGES.find(s => s.key === key);

function sizeQty(o: Order, sz: string) {
  return (o.lineItems ?? []).filter(it => it.size === sz).reduce((a, it) => a + it.qty, 0);
}

function sizeLine(o: Order) {
  const parts = SIZE_GRID.filter(sz => sizeQty(o, sz) > 0).map(sz => `${sz}×${sizeQty(o, sz)}`);
  return parts.length ? parts.join(" · ") : `${o.totalQty} шт.`;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, "\"\"")}"`).join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

type FabricRow = {
  id: string; name: string; sku: string; unit: string; stock: number;
  need: number; refs: string[]; estimated: boolean;
};

function fabricNeed(orders: Order[], products: Product[]): FabricRow[] {
  const map = new Map<string, FabricRow>();
  const add = (p: Product, qty: number, ref: string, estimated: boolean) => {
    const cur = map.get(p.id);
    if (cur) {
      cur.need += qty;
      if (!cur.refs.includes(ref)) cur.refs.push(ref);
      cur.estimated = cur.estimated || estimated;
    } else {
      map.set(p.id, {
        id: p.id, name: p.name, sku: p.sku, unit: p.unit,
        stock: p.stock, need: qty, refs: [ref], estimated,
      });
    }
  };

  for (const o of orders.filter(x => SHOP_STAGES.has(x.stage))) {
    if (o.materialsUsed?.length) {
      for (const u of o.materialsUsed) {
        const p = products.find(x => x.id === u.productId);
        if (p) add(p, u.qty, o.ref, false);
      }
      continue;
    }
    const linked = (o.linkedProductIds ?? [])
      .map(id => products.find(p => p.id === id))
      .filter((p): p is Product => !!p && p.unit === "м");
    if (linked.length) {
      const per = Math.round((o.totalQty * METERS_PER_PC) / linked.length * 10) / 10;
      linked.forEach(p => add(p, per, o.ref, true));
    } else {
      const words = o.fabric.toLowerCase().split(/[\s+/·,%]+/).filter(w => w.length >= 4);
      const p = products.find(x => x.unit === "м" && words.some(w => x.name.toLowerCase().includes(w)));
      if (p) add(p, Math.round(o.totalQty * METERS_PER_PC * 10) / 10, o.ref, true);
    }
  }
  return [...map.values()].sort((a, b) => (a.stock - a.need) - (b.stock - b.need));
}

function Th({ children, right }: { children: string; right?: boolean }) {
  return (
    <th className={`px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400 ${right ? "text-right" : "text-left"}`}>
      {children}
    </th>
  );
}

function Kpi({ label, value, sub, danger }: { label: string; value: string | number; sub?: string; danger?: boolean }) {
  return (
    <div className="bg-white rounded-lg border border-gray-100 px-4 py-3">
      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
      <p className={`text-lg font-semibold tabular-nums ${danger ? "text-red-600" : "text-gray-900"}`}>{value}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function Reports({ state }: { state: AppState }) {
  const { orders, products, users, currency, suppliers } = state;
  const [tab, setTab] = useState<ReportId>("shop");
  const [q, setQ] = useState("");

  const shopOrders = useMemo(() => orders.filter(o => OPEN_STAGES.has(o.stage)), [orders]);
  const sewingNow = useMemo(() => orders.filter(o => SHOP_STAGES.has(o.stage)), [orders]);
  const overdueList = useMemo(() => shopOrders.filter(overdue), [shopOrders]);
  const fabrics = useMemo(() => fabricNeed(orders, products), [orders, products]);
  const lowStock = useMemo(() => products.filter(p => p.stock <= p.minStock), [products]);

  const match = (o: Order, t: string) => {
    if (!t) return true;
    return [o.ref, o.clientName, o.article, o.productName, o.fabric].join(" ").toLowerCase().includes(t);
  };

  const filteredShop = shopOrders.filter(o => match(o, q.trim().toLowerCase()));
  const filteredCut = sewingNow.filter(o => match(o, q.trim().toLowerCase()));

  const cutTotals = SIZE_GRID.map(sz => filteredCut.reduce((a, o) => a + sizeQty(o, sz), 0));
  const cutPcs = filteredCut.reduce((a, o) => a + o.totalQty, 0);

  const marginRows = [...orders].sort((a, b) => b.totalQty * b.unitPrice - a.totalQty * a.unitPrice);
  const filteredMargin = marginRows.filter(o => match(o, q.trim().toLowerCase()));
  const rev = filteredMargin.reduce((a, o) => a + o.totalQty * o.unitPrice, 0);
  const cost = filteredMargin.reduce((a, o) => a + o.totalQty * o.unitCost, 0);

  const stockValue = products.reduce((a, p) => a + p.stock * p.costPrice, 0);
  const stockQ = q.trim().toLowerCase();
  const filteredStock = products.filter(p =>
    !stockQ || [p.name, p.sku, p.category, p.location].join(" ").toLowerCase().includes(stockQ)
  );

  const exportCsv = () => {
    const now = new Date().toISOString().slice(0, 10);
    if (tab === "shop") {
      downloadCsv(`ceh_${now}.csv`, [
        ["Номер", "Клиент", "Артикул", "Изделие", "Ткань", "Размеры", "Шт.", "Стадия", "Срок", "Менеджер", "Просрочка"],
        ...filteredShop.map(o => [
          o.ref, o.clientName, o.article, o.productName, o.fabric, sizeLine(o),
          String(o.totalQty), stageInfo(o.stage)?.label ?? o.stage, o.dueDate,
          users.find(u => u.id === o.managerId)?.name ?? "—",
          overdue(o) ? "да" : "",
        ]),
      ]);
    } else if (tab === "cut") {
      downloadCsv(`raskroy_${now}.csv`, [
        ["Номер", "Изделие", "Ткань", "Цвет", ...SIZE_GRID, "Итого"],
        ...filteredCut.map(o => [
          o.ref, o.productName, o.fabric, o.color,
          ...SIZE_GRID.map(sz => String(sizeQty(o, sz) || "")),
          String(o.totalQty),
        ]),
        ["Итого", "", "", "", ...cutTotals.map(String), String(cutPcs)],
      ]);
    } else if (tab === "fabric") {
      downloadCsv(`tkan_${now}.csv`, [
        ["Артикул", "Ткань", "Нужно", "На складе", "Разница", "Ед.", "Партии", "Оценка"],
        ...fabrics.map(r => [
          r.sku, r.name, String(r.need), String(r.stock), String(Math.round((r.stock - r.need) * 10) / 10),
          r.unit, r.refs.join(", "), r.estimated ? "оценка 2,2 м/шт" : "по наряду",
        ]),
      ]);
    } else if (tab === "margin") {
      downloadCsv(`marzha_${now}.csv`, [
        ["Номер", "Клиент", "Изделие", "Шт.", `Выручка (${currency})`, `Себест. (${currency})`, `Прибыль (${currency})`, "Маржа %", "Стадия"],
        ...filteredMargin.map(o => {
          const r = o.totalQty * o.unitPrice;
          const c = o.totalQty * o.unitCost;
          const p = r - c;
          return [
            o.ref, o.clientName, o.productName, String(o.totalQty),
            String(Math.round(r)), String(Math.round(c)), String(Math.round(p)),
            r > 0 ? String(Math.round((p / r) * 100)) : "0",
            stageInfo(o.stage)?.label ?? o.stage,
          ];
        }),
      ]);
    } else {
      downloadCsv(`sklad_${now}.csv`, [
        ["Артикул", "Наименование", "Категория", "Остаток", "Мин.", "Нехватка", "Себест.", "Сумма", "Место", "Поставщик"],
        ...filteredStock.map(p => [
          p.sku, p.name, p.category, String(p.stock), String(p.minStock),
          String(Math.max(0, p.minStock - p.stock)),
          String(p.costPrice), String(Math.round(p.stock * p.costPrice)),
          p.location, suppliers.find(s => s.id === p.supplierId)?.name ?? "—",
        ]),
      ]);
    }
  };

  const searchPlaceholder =
    tab === "stock" ? "Найти ткань, артикул или место на складе…"
    : tab === "fabric" ? "Поиск по тканям в этом отчёте не нужен — список уже по партиям в работе"
    : "Найти партию по клиенту, артикулу или изделию…";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Отчёты цеха"
        sub="Без «сформировать»: открыли — сразу видно. CSV — если нужно отдать раскройщику или бухгалтеру."
        action={<Btn variant="outline" onClick={exportCsv}>↓ Скачать CSV</Btn>}
      />

      <div className="flex gap-1 overflow-x-auto bg-white border border-gray-100 rounded-xl p-1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setQ(""); }}
            className={`flex-1 min-w-[8.5rem] px-3 py-2.5 rounded-lg text-left transition-colors ${
              tab === t.id ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50"
            }`}>
            <p className="text-sm font-semibold whitespace-nowrap">{t.label}</p>
            <p className={`text-[11px] mt-0.5 leading-snug ${tab === t.id ? "text-white/60" : "text-gray-400"}`}>{t.hint}</p>
          </button>
        ))}
      </div>

      {tab !== "fabric" && (
        <SearchInput
          value={q}
          onChange={setQ}
          placeholder={searchPlaceholder}
          found={tab === "shop" ? filteredShop.length : tab === "cut" ? filteredCut.length : tab === "margin" ? filteredMargin.length : filteredStock.length}
          total={tab === "shop" ? shopOrders.length : tab === "cut" ? sewingNow.length : tab === "margin" ? orders.length : products.length}
          idleHint={
            tab === "shop" ? `${shopOrders.length} партий в работе`
            : tab === "cut" ? `${sewingNow.length} партий на раскрой/пошив`
            : tab === "margin" ? `${orders.length} партий`
            : `${products.length} позиций на складе`
          }
        />
      )}

      {tab === "shop" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="В работе" value={shopOrders.length} sub={`${shopOrders.reduce((a, o) => a + o.totalQty, 0)} шт.`} />
            <Kpi label="На пошиве / ВТО" value={sewingNow.length} sub="закупка, пошив, упаковка" />
            <Kpi label="Просрочено" value={overdueList.length} danger={overdueList.length > 0} sub="срок уже прошёл" />
            <Kpi label="Сумма в работе" value={`${money(shopOrders.reduce((a, o) => a + o.totalQty * o.unitPrice, 0))} ${currency}`} />
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {["Партия", "Клиент / изделие", "Размеры", "Шт.", "Стадия", "Срок"].map(h => <Th key={h}>{h}</Th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredShop.map(o => {
                  const st = stageInfo(o.stage);
                  const late = overdue(o);
                  return (
                    <tr key={o.id} className={late ? "bg-rose-50/40" : "hover:bg-gray-50/80"}>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-gray-900">{o.ref}</p>
                        <p className="text-[11px] text-gray-400">{users.find(u => u.id === o.managerId)?.name ?? "—"}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-gray-900">{o.clientName}</p>
                        <p className="text-xs text-gray-500">{o.productName}</p>
                        <p className="text-[11px] text-gray-400">{o.fabric} · {o.color}</p>
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-600 tabular-nums whitespace-nowrap">{sizeLine(o)}</td>
                      <td className="px-3 py-3 text-sm font-semibold tabular-nums">{o.totalQty}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${st?.color ?? "text-gray-600"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st?.dot ?? "bg-gray-400"}`} />
                          {st?.label ?? o.stage}
                        </span>
                      </td>
                      <td className={`px-3 py-3 text-xs tabular-nums whitespace-nowrap ${late ? "text-red-600 font-semibold" : "text-gray-500"}`}>
                        {o.dueDate}{late ? " · просрочено" : ""}
                      </td>
                    </tr>
                  );
                })}
                {filteredShop.length === 0 && (
                  <tr><td colSpan={6} className="py-12 text-center text-sm text-gray-400">
                    {q ? `Ничего не найдено по запросу «${q}»` : "Нет партий в работе"}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "cut" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <Kpi label="Кроить всего" value={`${cutPcs} шт.`} sub={`${filteredCut.length} партий`} />
            {SIZE_GRID.map((sz, i) => (
              <Kpi key={sz} label={`Размер ${sz}`} value={cutTotals[i]} />
            ))}
          </div>
          <p className="text-xs text-gray-400">Только закупка, пошив и ВТО — то, что уже ушло в цех. Для раскройного стола скачайте CSV.</p>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <Th>Партия / изделие</Th>
                  <Th>Ткань</Th>
                  {SIZE_GRID.map(sz => <Th key={sz} right>{sz}</Th>)}
                  <Th right>Итого</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredCut.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50/80">
                    <td className="px-3 py-3">
                      <p className="font-mono text-xs font-semibold text-gray-900">{o.ref}</p>
                      <p className="text-sm text-gray-800">{o.productName}</p>
                      <p className="text-[11px] text-gray-400">{o.clientName}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-600">{o.fabric}<br/><span className="text-gray-400">{o.color}</span></td>
                    {SIZE_GRID.map(sz => {
                      const n = sizeQty(o, sz);
                      return (
                        <td key={sz} className={`px-3 py-3 text-right tabular-nums ${n ? "font-semibold text-gray-900" : "text-gray-300"}`}>{n || "—"}</td>
                      );
                    })}
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{o.totalQty}</td>
                  </tr>
                ))}
                {filteredCut.length === 0 && (
                  <tr><td colSpan={9} className="py-12 text-center text-sm text-gray-400">
                    {q ? `Ничего не найдено по запросу «${q}»` : "В цехе сейчас нечего кроить"}
                  </td></tr>
                )}
              </tbody>
              {filteredCut.length > 0 && (
                <tfoot>
                  <tr className="border-t border-gray-200 bg-gray-50 font-semibold">
                    <td className="px-3 py-3 text-xs text-gray-500" colSpan={2}>Итого к раскрою</td>
                    {cutTotals.map((n, i) => (
                      <td key={SIZE_GRID[i]} className="px-3 py-3 text-right tabular-nums">{n}</td>
                    ))}
                    <td className="px-3 py-3 text-right tabular-nums">{cutPcs}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {tab === "fabric" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Kpi label="Тканей в работе" value={fabrics.length} sub={`норма ${METERS_PER_PC.toLocaleString("ru-RU")} м на изделие, если расход не указан`} />
            <Kpi label="Не хватает" value={fabrics.filter(r => r.need > r.stock).length} danger={fabrics.some(r => r.need > r.stock)} sub="склад меньше, чем нужно партиям" />
            <Kpi label="Партий в цехе" value={sewingNow.length} />
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {["Ткань", "Нужно", "На складе", "Разница", "Партии"].map(h => <Th key={h}>{h}</Th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {fabrics.map(r => {
                  const diff = Math.round((r.stock - r.need) * 10) / 10;
                  const short = diff < 0;
                  return (
                    <tr key={r.id} className={short ? "bg-rose-50/40" : "hover:bg-gray-50/80"}>
                      <td className="px-3 py-3">
                        <p className="font-medium text-gray-900">{r.name}</p>
                        <p className="text-[11px] text-gray-400 font-mono">{r.sku}{r.estimated ? " · оценка расхода" : " · по наряду"}</p>
                      </td>
                      <td className="px-3 py-3 tabular-nums font-semibold">{r.need.toLocaleString("ru-RU")} {r.unit}</td>
                      <td className="px-3 py-3 tabular-nums text-gray-600">{r.stock.toLocaleString("ru-RU")} {r.unit}</td>
                      <td className={`px-3 py-3 tabular-nums font-semibold ${short ? "text-red-600" : "text-emerald-600"}`}>
                        {short ? `не хватает ${Math.abs(diff).toLocaleString("ru-RU")} ${r.unit}` : `запас +${diff.toLocaleString("ru-RU")} ${r.unit}`}
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-500">{r.refs.join(", ")}</td>
                    </tr>
                  );
                })}
                {fabrics.length === 0 && (
                  <tr><td colSpan={5} className="py-12 text-center text-sm text-gray-400">Нет партий на закупке, пошиве или ВТО</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "margin" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="Выручка" value={`${money(rev)} ${currency}`} />
            <Kpi label="Себестоимость" value={`${money(cost)} ${currency}`} />
            <Kpi label="Прибыль" value={`${money(rev - cost)} ${currency}`} />
            <Kpi label="Маржа" value={rev > 0 ? `${Math.round(((rev - cost) / rev) * 100)}%` : "—"} />
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {["Партия", "Клиент", "Шт.", "Выручка", "Себест.", "Прибыль", "Маржа"].map(h => <Th key={h} right={!["Партия","Клиент"].includes(h)}>{h}</Th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredMargin.map(o => {
                  const r = o.totalQty * o.unitPrice;
                  const c = o.totalQty * o.unitCost;
                  const p = r - c;
                  const m = r > 0 ? Math.round((p / r) * 100) : 0;
                  return (
                    <tr key={o.id} className="hover:bg-gray-50/80">
                      <td className="px-3 py-3">
                        <p className="font-mono text-xs font-semibold">{o.ref}</p>
                        <p className="text-xs text-gray-500">{o.productName}</p>
                      </td>
                      <td className="px-3 py-3 text-sm">{o.clientName}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{o.totalQty}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{money(r)}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-gray-500">{money(c)}</td>
                      <td className={`px-3 py-3 text-right tabular-nums font-semibold ${p >= 0 ? "text-emerald-600" : "text-red-600"}`}>{money(p)}</td>
                      <td className={`px-3 py-3 text-right tabular-nums font-semibold ${m >= 30 ? "text-emerald-600" : m >= 15 ? "text-amber-600" : "text-red-600"}`}>{m}%</td>
                    </tr>
                  );
                })}
                {filteredMargin.length === 0 && (
                  <tr><td colSpan={7} className="py-12 text-center text-sm text-gray-400">
                    {q ? `Ничего не найдено по запросу «${q}»` : "Нет партий"}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "stock" && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="Позиций" value={products.length} />
            <Kpi label="Стоимость склада" value={`${money(stockValue)} ${currency}`} />
            <Kpi label="Ниже минимума" value={lowStock.filter(p => p.stock > 0).length} danger={lowStock.some(p => p.stock > 0)} />
            <Kpi label="Нет на складе" value={lowStock.filter(p => p.stock === 0).length} danger={lowStock.some(p => p.stock === 0)} />
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  {["Артикул", "Наименование", "Остаток", "Мин.", "Сумма", "Место"].map(h => <Th key={h}>{h}</Th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredStock.map(p => {
                  const low = p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className={low ? "bg-rose-50/40" : "hover:bg-gray-50/80"}>
                      <td className="px-3 py-3 font-mono text-xs font-semibold">{p.sku}</td>
                      <td className="px-3 py-3">
                        <p className="font-medium">{p.name}</p>
                        <p className="text-[11px] text-gray-400">{p.category}</p>
                      </td>
                      <td className={`px-3 py-3 tabular-nums font-semibold ${low ? "text-red-600" : "text-gray-900"}`}>
                        {p.stock} {p.unit}
                      </td>
                      <td className="px-3 py-3 tabular-nums text-gray-500">{p.minStock}</td>
                      <td className="px-3 py-3 tabular-nums">{money(p.stock * p.costPrice)} {currency}</td>
                      <td className="px-3 py-3 text-xs text-gray-400 font-mono">{p.location}</td>
                    </tr>
                  );
                })}
                {filteredStock.length === 0 && (
                  <tr><td colSpan={6} className="py-12 text-center text-sm text-gray-400">
                    {q ? `Ничего не найдено по запросу «${q}»` : "Склад пуст"}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
