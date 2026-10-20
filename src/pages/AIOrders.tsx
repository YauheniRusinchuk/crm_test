import { useMemo, useState } from "react";
import type { AppState, Delivery } from "../types";
import { Btn, Modal, Field, inputCls, PageHeader, SearchInput } from "../components/ui";

type Urgency = "critical" | "warning";
type Suggestion = {
  productId: string; sku: string; name: string; category: string;
  photo: string; unit: string; currentStock: number; minStock: number; maxStock: number;
  supplierId: string; supplierName: string; supplierActive: boolean;
  recommendedQty: number; unitCost: number; urgency: Urgency;
};
type AutoRule = { id: string; title: string; desc: string; enabled: boolean };
type Tab = "need" | "auto" | "history";

const STATUS_LABEL: Record<string, string> = {
  expected: "Ожидается", received: "Получено", partial: "Частично", cancelled: "Отменено",
};
const STATUS_CLS: Record<string, string> = {
  expected:  "bg-amber-50 text-amber-700 border-amber-200",
  received:  "bg-emerald-50 text-emerald-700 border-emerald-200",
  partial:   "bg-orange-50 text-orange-700 border-orange-200",
  cancelled: "bg-gray-100 text-gray-500 border-gray-200",
};

function Icon({ d, cls = "w-5 h-5" }: { d: string | string[]; cls?: string }) {
  const paths = Array.isArray(d) ? d : [d];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={cls}>
      {paths.map((p, i) => <path key={i} d={p}/>)}
    </svg>
  );
}

function ru(n: number, one: string, few: string, many: string) {
  const n10 = n % 10, n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return `${n} ${one}`;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!on)}
      className={`w-11 h-6 rounded-full relative transition-colors shrink-0 ${on ? "bg-gray-900" : "bg-gray-200"}`}>
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`}/>
    </button>
  );
}

export default function AIOrders({ state, setDeliveries }: {
  state: AppState; setDeliveries: (d: Delivery[]) => void;
}) {
  const { products, suppliers, deliveries, currency } = state;

  const [tab, setTab] = useState<Tab>("need");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [qtyById, setQtyById] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<"all" | Urgency>("all");
  const [q, setQ] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [createdRefs, setCreatedRefs] = useState<string[]>([]);
  const [leadDays, setLeadDays] = useState(14);
  const [autoRules, setAutoRules] = useState<AutoRule[]>([
    { id: "r1", title: "Если кончилось — сразу предлагать заказ", desc: "Позиция с нулевым остатком попадает в список «Что докупить».", enabled: true },
    { id: "r2", title: "Проверять склад каждый понедельник", desc: "Утром система смотрит, что ушло ниже минимума.", enabled: true },
    { id: "r3", title: "Писать менеджеру, когда на складе пусто", desc: "Короткое уведомление, если ткань или фурнитура закончились.", enabled: false },
    { id: "r4", title: "Округлять до упаковки поставщика", desc: "Не заказывать 17 молний, если продают пачками по 50.", enabled: true },
    { id: "r5", title: "Брать поставщика с лучшим рейтингом", desc: "Если материал можно взять у нескольких — выбираем надёжного.", enabled: true },
  ]);

  const suggestions = useMemo<Suggestion[]>(() => products
    .filter(p => p.stock <= p.minStock)
    .map(p => {
      const sup = suppliers.find(s => s.id === p.supplierId);
      return {
        productId: p.id, sku: p.sku, name: p.name, category: p.category,
        photo: p.photo, unit: p.unit, currentStock: p.stock, minStock: p.minStock, maxStock: p.maxStock,
        supplierId: p.supplierId, supplierName: sup?.name ?? "Поставщик не указан",
        supplierActive: sup?.active ?? false,
        recommendedQty: Math.max(p.maxStock - p.stock, p.minStock * 2 || 1),
        unitCost: p.costPrice,
        urgency: (p.stock === 0 ? "critical" : "warning") as Urgency,
      };
    })
    .sort((a, b) => Number(b.urgency === "critical") - Number(a.urgency === "critical")),
  [products, suppliers]);

  const visible = suggestions.filter(s => {
    if (filter !== "all" && s.urgency !== filter) return false;
    const t = q.trim().toLowerCase();
    if (!t) return true;
    return s.name.toLowerCase().includes(t) || s.sku.toLowerCase().includes(t) ||
      s.supplierName.toLowerCase().includes(t) || s.category.toLowerCase().includes(t);
  });
  const critical = suggestions.filter(s => s.urgency === "critical");
  const warning = suggestions.filter(s => s.urgency === "warning");
  const qtyOf = (s: Suggestion) => qtyById[s.productId] ?? s.recommendedQty;
  const costOf = (s: Suggestion) => qtyOf(s) * s.unitCost;
  const selectedItems = suggestions.filter(s => selected.has(s.productId));
  const selectedCost = selectedItems.reduce((a, s) => a + costOf(s), 0);
  const autoHistory = deliveries.filter(d => d.notes.includes("Автозаказ"));
  const activeRules = autoRules.filter(r => r.enabled).length;

  const bySupplier = useMemo(() => {
    const map = new Map<string, { id: string; name: string; active: boolean; items: Suggestion[] }>();
    visible.forEach(s => {
      const key = s.supplierId || "none";
      if (!map.has(key)) map.set(key, { id: key, name: s.supplierName, active: s.supplierActive, items: [] });
      map.get(key)!.items.push(s);
    });
    return [...map.values()].sort((a, b) => b.items.length - a.items.length);
  }, [visible]);

  const supplierGroupsOfSelection = useMemo(() => {
    const map = new Map<string, Suggestion[]>();
    selectedItems.forEach(s => {
      const key = s.supplierId || "none";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    });
    return [...map.entries()].map(([id, items]) => ({
      id, name: items[0]?.supplierName ?? "—", items,
    }));
  }, [selectedItems]);

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const toggleGroup = (items: Suggestion[]) => {
    const ids = items.map(s => s.productId);
    const allOn = ids.every(id => selected.has(id));
    setSelected(prev => {
      const next = new Set(prev);
      ids.forEach(id => { if (allOn) next.delete(id); else next.add(id); });
      return next;
    });
  };
  const toggleAll = () => {
    if (selected.size === visible.length && visible.length > 0) setSelected(new Set());
    else setSelected(new Set(visible.map(s => s.productId)));
  };

  const createOrders = () => {
    if (!selectedItems.length) return;
    const year = new Date().getFullYear();
    let n = deliveries.length;
    const created: Delivery[] = [];
    const refs: string[] = [];
    supplierGroupsOfSelection.forEach(g => {
      n += 1;
      const ref = `АИ-${year}-${String(n).padStart(3, "0")}`;
      refs.push(ref);
      created.push({
        id: `d${Date.now()}-${g.id}`,
        ref,
        supplierId: g.id === "none" ? "" : g.id,
        items: g.items.map(s => ({ productId: s.productId, qty: qtyOf(s) })),
        status: "expected",
        expectedDate: new Date(Date.now() + leadDays * 86400000).toISOString().slice(0, 10),
        invoiceNumber: "",
        notes: "Автозаказ сформирован ИИ-системой АтельеHQ",
      });
    });
    setDeliveries([...created, ...deliveries]);
    setCreatedRefs(refs);
    setShowConfirm(false);
    setSelected(new Set());
    setTab("history");
  };

  return (
    <div className="flex flex-col gap-5 pb-24">
      <PageHeader
        title="ИИ-закупки"
        sub={`${ru(suggestions.length, "позиция пора докупить", "позиции пора докупить", "позиций пора докупить")} · ${ru(activeRules, "правило автозаказа", "правила автозаказа", "правил автозаказа")}`}
      />

      <div className="rounded-xl border border-violet-100 bg-violet-50/60 px-4 py-3.5">
        <p className="text-xs font-semibold text-violet-800 mb-2">Как это работает</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { n: "1", t: "Смотрим склад", d: "Берём материалы, у которых остаток ниже минимума или уже ноль." },
            { n: "2", t: "Собираем заявку", d: "Отмечаете позиции, правите количество — система считает сумму." },
            { n: "3", t: "Отправляем поставщику", d: "Заявка появляется в Поставках, как обычный ожидаемый приход." },
          ].map(step => (
            <div key={step.n} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">{step.n}</span>
              <div>
                <p className="text-sm font-semibold text-gray-900">{step.t}</p>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{step.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Кончилось", value: critical.length, hint: "ноль на складе", color: critical.length ? "text-red-600" : "text-gray-900" },
          { label: "Мало", value: warning.length, hint: "ниже минимума", color: warning.length ? "text-amber-600" : "text-gray-900" },
          { label: "На все докупки", value: `${Math.round(suggestions.reduce((a, s) => a + s.recommendedQty * s.unitCost, 0)).toLocaleString("ru-RU")} ${currency}`, hint: "если заказать всё", color: "text-gray-900" },
          { label: "Автозаказ", value: `${activeRules} из ${autoRules.length}`, hint: "правил включено", color: "text-gray-900" },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-lg border border-gray-100 px-4 py-3">
            <p className="text-xs text-gray-400 mb-0.5">{k.label}</p>
            <p className={`text-lg font-semibold tabular-nums ${k.color}`}>{k.value}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{k.hint}</p>
          </div>
        ))}
      </div>

      <div className="flex border-b border-gray-200 overflow-x-auto">
        {([
          { id: "need" as Tab, label: "Что докупить", count: suggestions.length },
          { id: "auto" as Tab, label: "Автозаказ" },
          { id: "history" as Tab, label: "Заявки ИИ", count: autoHistory.length },
        ]).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px whitespace-nowrap ${
              tab === t.id ? "border-gray-900 text-gray-900" : "border-transparent text-gray-400 hover:text-gray-700"
            }`}>
            {t.label}
            {"count" in t && t.count !== undefined && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-gray-100 text-[11px] font-bold text-gray-600 flex items-center justify-center">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {tab === "need" && (
        suggestions.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-xl py-16 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Icon d="M20 6L9 17l-5-5" cls="w-6 h-6 text-emerald-500"/>
            </div>
            <p className="font-semibold text-gray-900">Всё в норме</p>
            <p className="text-sm text-gray-400">Ни одна позиция не ушла ниже минимума — заказывать пока нечего.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <SearchInput
              value={q}
              onChange={setQ}
              placeholder="Найти материал, артикул или поставщика…"
              found={visible.length}
              total={suggestions.length}
              idleHint={`${suggestions.length} позиций к докупке`}
            />
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex gap-1 bg-white border border-gray-100 rounded-lg p-0.5">
                {([
                  { id: "all" as const, label: "Все", n: suggestions.length },
                  { id: "critical" as const, label: "Кончилось", n: critical.length },
                  { id: "warning" as const, label: "Мало", n: warning.length },
                ]).map(f => (
                  <button key={f.id} onClick={() => setFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      filter === f.id ? "bg-gray-900 text-white" : "text-gray-500 hover:text-gray-800"
                    }`}>
                    {f.label} {f.n}
                  </button>
                ))}
              </div>
              <button type="button" onClick={toggleAll} className="text-xs font-semibold text-gray-600 hover:text-gray-900">
                {selected.size === visible.length && visible.length > 0 ? "Снять выбор" : "Выбрать всё, что на экране"}
              </button>
            </div>

            {bySupplier.length === 0 ? (
              <p className="py-12 text-center text-sm text-gray-400">Ничего не найдено по запросу «{q}»</p>
            ) : bySupplier.map(group => {
              const allOn = group.items.every(s => selected.has(s.productId));
              const someOn = group.items.some(s => selected.has(s.productId));
              const groupCost = group.items.reduce((a, s) => a + costOf(s), 0);
              return (
                <div key={group.id} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-3 bg-gray-50/80 border-b border-gray-100 flex-wrap">
                    <button type="button" onClick={() => toggleGroup(group.items)}
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${
                        allOn ? "bg-gray-900 border-gray-900" : someOn ? "bg-gray-400 border-gray-400" : "border-gray-300"
                      }`}>
                      {(allOn || someOn) && (
                        <svg viewBox="0 0 12 12" fill="none" className="w-2.5 h-2.5"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round"/></svg>
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{group.name}</p>
                      <p className="text-[11px] text-gray-400">{ru(group.items.length, "позиция", "позиции", "позиций")} · {groupCost.toLocaleString("ru-RU")} {currency}</p>
                    </div>
                    {!group.active && group.id !== "none" && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">неактивен</span>
                    )}
                    <button type="button"
                      onClick={() => { setSelected(new Set(group.items.map(s => s.productId))); setShowConfirm(true); }}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-900 text-white hover:bg-gray-800">
                      Заявка этому поставщику
                    </button>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {group.items.map(s => (
                      <NeedRow key={s.productId} s={s} qty={qtyOf(s)} cost={costOf(s)} currency={currency}
                        selected={selected.has(s.productId)}
                        onToggle={() => toggle(s.productId)}
                        onQty={v => setQtyById(prev => ({ ...prev, [s.productId]: v }))}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === "auto" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-500">Правила сами держат список «Что докупить» в актуальном виде. Заявку поставщику по-прежнему подтверждаете вы.</p>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <p className="text-sm font-semibold text-gray-900">Правила</p>
              <p className="text-xs text-gray-400 mt-0.5">Включите только то, чем реально пользуетесь</p>
            </div>
            <div className="divide-y divide-gray-50">
              {autoRules.map(rule => (
                <div key={rule.id} className="flex items-start gap-4 px-5 py-4">
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${rule.enabled ? "text-gray-900" : "text-gray-400"}`}>{rule.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{rule.desc}</p>
                  </div>
                  <Toggle on={rule.enabled} onChange={v => setAutoRules(rs => rs.map(r => r.id === rule.id ? { ...r, enabled: v } : r))}/>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <p className="text-sm font-semibold text-gray-900">Срок новой поставки</p>
              <p className="text-xs text-gray-400 mt-0.5">Сколько дней закладывать, когда ИИ создаёт заявку</p>
            </div>
            <div className="p-5 max-w-xs">
              <Field label="Дней до прихода">
                <input type="number" min={1} max={90} className={inputCls} value={leadDays}
                  onChange={e => setLeadDays(Math.max(1, +e.target.value || 14))}/>
              </Field>
            </div>
          </div>
        </div>
      )}

      {tab === "history" && (
        autoHistory.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-xl py-16 flex flex-col items-center gap-3">
            <p className="font-semibold text-gray-900">Заявок от ИИ ещё не было</p>
            <p className="text-sm text-gray-400">Отметьте позиции во вкладке «Что докупить» и нажмите «Сформировать заявку».</p>
            <Btn variant="outline" onClick={() => setTab("need")}>Перейти к списку</Btn>
          </div>
        ) : (
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60">
                  {["Номер", "Поставщик", "Позиций", "Приход", "Статус"].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-[11px] font-medium text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {autoHistory.map(d => {
                  const sup = suppliers.find(s => s.id === d.supplierId);
                  return (
                    <tr key={d.id} className="hover:bg-gray-50/60">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-gray-800">{d.ref}</td>
                      <td className="px-5 py-3 font-medium text-gray-800">{sup?.name ?? "—"}</td>
                      <td className="px-5 py-3 text-xs text-gray-500">{d.items.length}</td>
                      <td className="px-5 py-3 text-xs text-gray-500">{d.expectedDate}</td>
                      <td className="px-5 py-3">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${STATUS_CLS[d.status]}`}>
                          {STATUS_LABEL[d.status]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {tab === "need" && selected.size > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-4 px-5 py-3 rounded-xl bg-white border border-gray-200 max-w-[calc(100%-2rem)]"
          style={{ boxShadow: "0 10px 40px rgba(0,0,0,0.14)" }}>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900">{ru(selected.size, "позиция", "позиции", "позиций")} · {selectedCost.toLocaleString("ru-RU")} {currency}</p>
            <p className="text-xs text-gray-400 truncate">
              {supplierGroupsOfSelection.length > 1
                ? `${supplierGroupsOfSelection.length} заявки — по одной на каждого поставщика`
                : supplierGroupsOfSelection[0]?.name}
            </p>
          </div>
          <Btn onClick={() => setShowConfirm(true)}>Сформировать заявку</Btn>
        </div>
      )}

      {createdRefs.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-gray-200"
          style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
          <div>
            <p className="text-sm font-semibold text-gray-900">
              {createdRefs.length === 1 ? `Заявка ${createdRefs[0]} создана` : `Создано заявок: ${createdRefs.join(", ")}`}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">Дальше — во вкладке «Заявки ИИ» или в разделе Поставки</p>
          </div>
          <button type="button" onClick={() => setCreatedRefs([])} className="text-gray-300 hover:text-gray-600">
            <Icon d="M18 6L6 18M6 6l12 12" cls="w-4 h-4"/>
          </button>
        </div>
      )}

      {showConfirm && (
        <Modal title="Сформировать заявку поставщику" onClose={() => setShowConfirm(false)}
          footer={<><Btn variant="ghost" onClick={() => setShowConfirm(false)}>Отмена</Btn><Btn onClick={createOrders}>Создать заявку</Btn></>}>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600 leading-relaxed">
              {supplierGroupsOfSelection.length > 1
                ? `Позиции от разных поставщиков — создадим ${ru(supplierGroupsOfSelection.length, "заявку", "заявки", "заявок")} (по одной на каждого). Они сразу появятся в Поставках со статусом «Ожидается».`
                : `Заявка уйдёт ${supplierGroupsOfSelection[0]?.name ?? "поставщику"} и появится в Поставках со статусом «Ожидается».`}
            </p>
            {supplierGroupsOfSelection.map(g => (
              <div key={g.id} className="border border-gray-100 rounded-lg overflow-hidden">
                <div className="px-4 py-2 bg-gray-50 text-xs font-semibold text-gray-700">{g.name}</div>
                {g.items.map(s => (
                  <div key={s.productId} className="flex items-center gap-3 px-4 py-2.5 border-t border-gray-50">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{s.name}</p>
                      <p className="text-[11px] text-gray-400">{s.sku} · сейчас {s.currentStock} {s.unit}</p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums">{qtyOf(s)} {s.unit}</p>
                    <p className="text-xs text-gray-400 tabular-nums w-24 text-right">{costOf(s).toLocaleString("ru-RU")} {currency}</p>
                  </div>
                ))}
              </div>
            ))}
            <p className="text-sm font-semibold text-gray-900">Итого {selectedCost.toLocaleString("ru-RU")} {currency} · приход через ~{leadDays} дн.</p>
          </div>
        </Modal>
      )}
    </div>
  );
}

function NeedRow({ s, qty, cost, currency, selected, onToggle, onQty }: {
  s: Suggestion; qty: number; cost: number; currency: string;
  selected: boolean; onToggle: () => void; onQty: (v: number) => void;
}) {
  const empty = s.urgency === "critical";
  return (
    <div onClick={onToggle} className={`flex items-center gap-3 px-4 py-3 cursor-pointer ${selected ? "bg-violet-50/40" : "hover:bg-gray-50/70"}`}>
      <button type="button" onClick={onToggle}
        className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${selected ? "bg-gray-900 border-gray-900" : "border-gray-300"}`}>
        {selected && (
          <svg viewBox="0 0 12 12" fill="none" className="w-2.5 h-2.5"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round"/></svg>
        )}
      </button>
      <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
        {s.photo
          ? <img src={s.photo} alt="" className="w-full h-full object-cover"/>
          : <span className="flex items-center justify-center h-full text-gray-300 text-xs">—</span>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-gray-900 truncate">{s.name}</p>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${empty ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700"}`}>
            {empty ? "Кончилось" : "Мало"}
          </span>
        </div>
        <p className="text-[11px] text-gray-400 mt-0.5">
          {s.sku} · {s.category} · сейчас {s.currentStock} {s.unit}, минимум {s.minStock} {s.unit}
        </p>
      </div>
      <div className="shrink-0 text-right w-[132px]" onClick={e => e.stopPropagation()}>
        <p className="text-[10px] text-gray-400 mb-1">Заказать</p>
        <div className="flex items-center justify-end gap-1">
          <input type="number" min={1} value={qty}
            onChange={e => onQty(Math.max(1, +e.target.value || 1))}
            className="w-16 px-2 py-1 text-sm font-semibold text-right rounded-md border border-gray-200 focus:outline-none focus:border-gray-400 tabular-nums"/>
          <span className="text-xs text-gray-400">{s.unit}</span>
        </div>
        <p className="text-[11px] text-gray-500 tabular-nums mt-1">{cost.toLocaleString("ru-RU")} {currency}</p>
      </div>
    </div>
  );
}
