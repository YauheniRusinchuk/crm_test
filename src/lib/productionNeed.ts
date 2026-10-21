import type { Delivery, Order, Product, Supplier } from "../types";

export const METERS_PER_PC = 2.2;
export const LINING_PER_PC = 1.6;
export const INTERFACING_PER_PC = 0.35;
export const THREAD_PER_50 = 2;
export const SHOP_STAGES = new Set(["materials", "sewing", "finishing"]);
export const FINISHED_CATEGORY = "Готовые изделия";

export type BomRole = "fabric" | "lining" | "thread" | "overlock" | "zipper" | "buttons" | "interfacing";
export const BOM_ROLE_LABEL: Record<BomRole, string> = {
  fabric: "Ткань",
  lining: "Подкладка",
  thread: "Нитки",
  overlock: "Оверлок",
  zipper: "Молния",
  buttons: "Пуговицы",
  interfacing: "Дублерин",
};

export type BomLine = {
  productId: string;
  qty: number;
  role: BomRole;
  estimated: boolean;
};

export function isConsumable(p: Product) {
  if (p.category === FINISHED_CATEGORY) return false;
  return !/ножниц/.test(p.name.toLowerCase());
}

function colorKey(s: string) {
  const t = s.toLowerCase();
  if (/чёрн|черн|black/.test(t)) return "black";
  if (/бел|айвор|ivory|white/.test(t)) return "white";
  if (/беж|телес|песок|sand/.test(t)) return "beige";
  if (/золот|желт/.test(t)) return "gold";
  if (/розов|pink/.test(t)) return "pink";
  if (/син|голуб|denim|джинс/.test(t)) return "blue";
  if (/сер/.test(t)) return "grey";
  return "";
}

function pickByColor(cands: Product[], color: string) {
  const k = colorKey(color);
  const of = (want: string) => cands.find(p => colorKey(`${p.name} ${p.description}`) === want);
  if (k) {
    const hit = of(k);
    if (hit) return hit;
    if (k === "pink" || k === "white" || k === "gold" || k === "beige") return of("beige") ?? of("white") ?? cands[0];
    if (k === "blue" || k === "grey" || k === "black") return of("black") ?? of("grey") ?? cands[0];
  }
  return cands[0];
}

function garmentKind(name: string, fabric: string) {
  const t = `${name} ${fabric}`.toLowerCase();
  const jacket = /жакет|пиджак|пальто/.test(t);
  const dress = /плать|халат|сарафан/.test(t);
  const skirt = /юбк/.test(t);
  const jeans = /джин/.test(t);
  return { jacket, dress, skirt, jeans, lined: jacket || dress };
}

export function suggestBatchMaterials(
  productName: string,
  fabric: string,
  color: string,
  qty: number,
  products: Product[],
): BomLine[] {
  if (qty <= 0) return [];
  const stock = products.filter(isConsumable);
  const kind = garmentKind(productName, fabric);
  const out: BomLine[] = [];
  const add = (p: Product | undefined, q: number, role: BomRole) => {
    if (!p || q <= 0) return;
    if (out.some(x => x.productId === p.id)) return;
    out.push({ productId: p.id, qty: Math.round(q * 10) / 10, role, estimated: true });
  };

  const words = fabric.toLowerCase().split(/[\s+/·,%]+/).filter(w => w.length >= 4);
  const fabrics = stock.filter(p =>
    p.category === "Ткани" && p.unit === "м" &&
    words.some(w => p.name.toLowerCase().includes(w) || p.description.toLowerCase().includes(w)),
  );
  if (!fabrics.length) {
    const m = matchFabric(fabric, products);
    if (m) fabrics.push(m);
  }
  const fabricQty = qty * METERS_PER_PC;
  if (fabrics.length <= 1) add(fabrics[0], fabricQty, "fabric");
  else fabrics.forEach(f => add(f, fabricQty / fabrics.length, "fabric"));

  if (kind.lined) {
    const linings = stock.filter(p => p.category === "Подкладка" && p.unit === "м");
    add(pickByColor(linings, color), qty * LINING_PER_PC, "lining");
  }
  add(
    stock.find(p => p.category === "Нитки" && /швейн/.test(p.name.toLowerCase()))
      ?? stock.find(p => p.category === "Нитки"),
    Math.max(1, Math.ceil(qty / 50) * THREAD_PER_50),
    "thread",
  );
  if (kind.dress || kind.jacket || kind.skirt) {
    add(stock.find(p => /оверлоч/.test(p.name.toLowerCase())), Math.max(1, Math.ceil(qty / 50)), "overlock");
  }
  if (kind.dress || kind.skirt) {
    add(stock.find(p => /молния/.test(p.name.toLowerCase()) && /потай/.test(p.name.toLowerCase())), Math.max(1, Math.ceil(qty / 50)), "zipper");
  }
  if (kind.jeans) {
    add(stock.find(p => /молния/.test(p.name.toLowerCase()) && /металл|ykk/.test(p.name.toLowerCase())), qty, "zipper");
  }
  if (kind.jacket) {
    add(stock.find(p => /пуговиц/.test(p.name.toLowerCase()) && /металл/.test(p.name.toLowerCase())), qty * 5, "buttons");
    add(stock.find(p => /дублерин/.test(p.name.toLowerCase())), qty * INTERFACING_PER_PC, "interfacing");
  }
  return out;
}

export type FabricNeed = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  stock: number;
  need: number;
  refs: string[];
  estimated: boolean;
};

export type AiRuleId = "empty" | "min" | "notify" | "pack" | "rating" | "sewing";

export type AiRule = { id: AiRuleId; title: string; desc: string; enabled: boolean };

export const DEFAULT_AI_RULES: AiRule[] = [
  { id: "empty",  title: "Если кончилось — сразу предлагать заказ", desc: "Позиция с нулём на складе попадает в «Что докупить».", enabled: true },
  { id: "min",    title: "Держать запас не ниже минимума", desc: "Ткань и фурнитура, которые просели до минимума, тоже в списке.", enabled: true },
  { id: "sewing", title: "Смотреть партии в цехе", desc: "Считаем ткань, подкладку, нитки и фурнитуру на партии в пошиве. Если не хватит — предлагаем докупить, даже если «минимум» ещё не пробит.", enabled: true },
  { id: "pack",   title: "Округлять до поставки", desc: "Метры, фурнитуру и нитки округляем до выбранной фасовки.", enabled: true },
  { id: "rating", title: "Не заказывать у неактивного поставщика", desc: "Если карточка поставщика выключена — заявка уйдёт к активному с лучшим рейтингом.", enabled: true },
  { id: "notify", title: "Предупреждать, когда цех может встать", desc: "Красная плашка, если закончилась ткань, которая нужна на пошив.", enabled: true },
];

export const AI_RULE_GROUPS: { title: string; hint: string; ids: AiRuleId[] }[] = [
  { title: "Когда предлагать", hint: "Что попадает в список «Что докупить»", ids: ["empty", "min", "sewing"] },
  { title: "Как выбирать поставщика", hint: "Если в карточке материала поставщик выключен", ids: ["rating"] },
  { title: "Сигнал по цеху", hint: "Красная плашка наверху, когда метров не хватает", ids: ["notify"] },
];

export type StockTarget = "sewing" | "min" | "double" | "max";
export type SupplierMode = "assigned" | "rating";

export type AiPrefs = {
  categories: string[];
  supplierIds: string[];
  supplierMode: SupplierMode;
  stockTarget: StockTarget;
  minOrderQty: number;
  maxBudget: number;
  leadDays: number;
  packMeters: number;
  packHardware: number;
  packThread: number;
};

export const DEFAULT_AI_PREFS: AiPrefs = {
  categories: [],
  supplierIds: [],
  supplierMode: "assigned",
  stockTarget: "double",
  minOrderQty: 1,
  maxBudget: 0,
  leadDays: 14,
  packMeters: 5,
  packHardware: 50,
  packThread: 5,
};

export const STOCK_TARGETS: { id: StockTarget; title: string; desc: string }[] = [
  { id: "sewing", title: "Только на пошив", desc: "Ровно столько, сколько не хватает партиям в цехе" },
  { id: "min",    title: "До минимума", desc: "Добрать до минимума на карточке материала" },
  { id: "double", title: "Двойной запас", desc: "Минимум × 2 — чтобы не заказывать каждую неделю" },
  { id: "max",    title: "До максимума", desc: "Заполнить склад до максимума с карточки" },
];

const RULES_KEY = "atelyehq_ai_rules";
const PREFS_KEY = "atelyehq_ai_prefs";

export function loadAiRules(): AiRule[] {
  try {
    const raw = localStorage.getItem(RULES_KEY);
    if (!raw) return DEFAULT_AI_RULES;
    const saved = JSON.parse(raw) as AiRule[];
    return DEFAULT_AI_RULES.map(d => {
      const hit = saved.find(s => s.id === d.id);
      return hit ? { ...d, enabled: hit.enabled } : d;
    });
  } catch { return DEFAULT_AI_RULES; }
}

export function saveAiRules(rules: AiRule[]) {
  localStorage.setItem(RULES_KEY, JSON.stringify(rules));
}

export function loadAiPrefs(): AiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_AI_PREFS;
    return { ...DEFAULT_AI_PREFS, ...(JSON.parse(raw) as Partial<AiPrefs>) };
  } catch { return DEFAULT_AI_PREFS; }
}

export function saveAiPrefs(prefs: AiPrefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function fabricNeed(orders: Order[], products: Product[]): FabricNeed[] {
  const map = new Map<string, FabricNeed>();
  const add = (p: Product, qty: number, ref: string, estimated: boolean) => {
    if (qty <= 0) return;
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
    if (o.materialsUsed?.some(m => m.qty > 0)) {
      for (const u of o.materialsUsed) {
        const p = products.find(x => x.id === u.productId);
        if (p && isConsumable(p)) add(p, u.qty, o.ref, false);
      }
      continue;
    }
    const bom = suggestBatchMaterials(o.productName, o.fabric, o.color, o.totalQty, products);
    const linked = (o.linkedProductIds ?? [])
      .map(id => products.find(p => p.id === id))
      .filter((p): p is Product => !!p && isConsumable(p));
    if (linked.length) {
      for (const p of linked) {
        const fromBom = bom.find(b => b.productId === p.id);
        const qty = fromBom?.qty
          ?? (p.unit === "м" ? Math.round((o.totalQty * METERS_PER_PC) / Math.max(1, linked.filter(x => x.unit === "м").length) * 10) / 10 : 0);
        add(p, qty, o.ref, true);
      }
      for (const line of bom) {
        if (linked.some(p => p.id === line.productId)) continue;
        const p = products.find(x => x.id === line.productId);
        if (p) add(p, line.qty, o.ref, true);
      }
    } else if (bom.length) {
      for (const line of bom) {
        const p = products.find(x => x.id === line.productId);
        if (p) add(p, line.qty, o.ref, true);
      }
    } else {
      const p = matchFabric(o.fabric, products);
      if (p) add(p, Math.round(o.totalQty * METERS_PER_PC * 10) / 10, o.ref, true);
    }
  }
  return [...map.values()].sort((a, b) => (a.stock - a.need) - (b.stock - b.need));
}

export function matchFabric(fabric: string, products: Product[]): Product | undefined {
  if (!fabric.trim()) return undefined;
  const words = fabric.toLowerCase().split(/[\s+/·,%]+/).filter(w => w.length >= 4);
  return products.find(x =>
    x.category !== FINISHED_CATEGORY &&
    x.unit === "м" &&
    words.some(w => x.name.toLowerCase().includes(w) || x.description.toLowerCase().includes(w))
  );
}

export function incomingQty(deliveries: Delivery[], productId: string) {
  return deliveries
    .filter(d => d.status === "expected" || d.status === "partial")
    .reduce((a, d) => a + d.items.filter(i => i.productId === productId).reduce((b, i) => b + i.qty, 0), 0);
}

export function packRound(qty: number, unit: string, category: string, prefs: AiPrefs = DEFAULT_AI_PREFS) {
  if (qty <= 0) return 0;
  const u = unit.toLowerCase();
  const cat = category.toLowerCase();
  const step = (n: number) => Math.max(1, n);
  if (u.includes("уп")) return Math.max(1, Math.ceil(qty));
  if (cat.includes("фурнит")) return Math.ceil(qty / step(prefs.packHardware)) * step(prefs.packHardware);
  if (cat.includes("нитк")) return Math.ceil(qty / step(prefs.packThread)) * step(prefs.packThread);
  if (u === "м") return Math.ceil(qty / step(prefs.packMeters)) * step(prefs.packMeters);
  return Math.ceil(qty);
}

export type Urgency = "critical" | "sewing" | "warning";

export type PurchaseSuggestion = {
  productId: string;
  sku: string;
  name: string;
  category: string;
  photo: string;
  unit: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  supplierId: string;
  supplierName: string;
  supplierActive: boolean;
  altSupplierId?: string;
  altSupplierName?: string;
  recommendedQty: number;
  unitCost: number;
  urgency: Urgency;
  reasons: string[];
  reservedNeed: number;
  incoming: number;
  sewingRefs: string[];
};

function stockTargetOf(p: Product, reserved: number, sewingOn: boolean, target: StockTarget) {
  const sewing = sewingOn ? reserved : 0;
  if (target === "sewing") return sewing;
  if (target === "min") return Math.max(sewing, p.minStock);
  if (target === "max") return Math.max(sewing, p.maxStock);
  return Math.max(sewing, p.minStock * 2);
}

export function buildPurchaseSuggestions(
  products: Product[],
  suppliers: Supplier[],
  orders: Order[],
  deliveries: Delivery[],
  rules: AiRule[],
  prefs: AiPrefs = DEFAULT_AI_PREFS,
): PurchaseSuggestion[] {
  const on = (id: AiRuleId) => rules.find(r => r.id === id)?.enabled ?? false;
  const demand = fabricNeed(orders, products);
  const demandById = new Map(demand.map(d => [d.id, d]));

  const bestActive = (category: string, exceptId: string) => {
    const allow = new Set(prefs.supplierIds);
    const candidates = products
      .filter(p => p.category === category && p.supplierId !== exceptId)
      .map(p => suppliers.find(s => s.id === p.supplierId && s.active && (!allow.size || allow.has(s.id))))
      .filter((s): s is Supplier => !!s);
    const unique = [...new Map(candidates.map(s => [s.id, s])).values()];
    return unique.sort((a, b) => b.rating - a.rating)[0];
  };

  const out: PurchaseSuggestion[] = [];
  const catAllow = new Set(prefs.categories);
  const supAllow = new Set(prefs.supplierIds);

  for (const p of products) {
    if (!isConsumable(p)) continue;
    if (catAllow.size && !catAllow.has(p.category)) continue;
    const d = demandById.get(p.id);
    const reserved = d?.need ?? 0;
    const incoming = incomingQty(deliveries, p.id);
    const cover = p.stock + incoming;
    const sewingGap = on("sewing") ? reserved - cover : 0;
    const empty = on("empty") && p.stock === 0 && incoming <= 0;
    const low = on("min") && p.stock > 0 && p.stock <= p.minStock && cover < p.minStock;
    if (sewingGap <= 0 && !empty && !low) continue;

    const target = stockTargetOf(p, reserved, on("sewing"), prefs.stockTarget);
    let qty = target - cover;
    if (qty < 1 && (empty || sewingGap > 0)) qty = Math.max(sewingGap, p.minStock - cover, 1);
    if (qty <= 0) continue;
    if (on("pack")) qty = packRound(qty, p.unit, p.category, prefs);
    if (qty < Math.max(1, prefs.minOrderQty)) continue;

    const assigned = suppliers.find(s => s.id === p.supplierId);
    const preferRating = prefs.supplierMode === "rating";
    const remapInactive = on("rating") && !(assigned?.active ?? false);
    const alt = (preferRating || remapInactive) ? bestActive(p.category, preferRating ? "" : p.supplierId) : undefined;
    const finalId = alt?.id ?? p.supplierId;
    const finalSup = alt ?? assigned;
    if (supAllow.size && !supAllow.has(finalId)) continue;

    const reasons: string[] = [];
    if (p.stock === 0) reasons.push("На складе ноль");
    else if (p.stock <= p.minStock) reasons.push(`Ниже минимума (${p.minStock} ${p.unit})`);
    if (reserved > p.stock) {
      reasons.push(`На пошив нужно ${reserved.toLocaleString("ru-RU")} ${p.unit} · ${(d?.refs ?? []).join(", ")}`);
    }
    if (incoming > 0) reasons.push(`Уже едет ${incoming.toLocaleString("ru-RU")} ${p.unit} — учли в количестве`);
    if (d?.estimated) reasons.push(`Расход оценён как ${METERS_PER_PC.toLocaleString("ru-RU")} м/шт`);
    if (preferRating && alt && alt.id !== p.supplierId) reasons.push(`Поставщик с лучшим рейтингом: ${alt.name}`);
    else if (alt && alt.id !== p.supplierId) reasons.push(`Поставщик неактивен → заявка уйдёт ${alt.name}`);

    const urgency: Urgency = p.stock === 0 ? "critical" : reserved > cover ? "sewing" : "warning";

    out.push({
      productId: p.id, sku: p.sku, name: p.name, category: p.category, photo: p.photo,
      unit: p.unit, currentStock: p.stock, minStock: p.minStock, maxStock: p.maxStock,
      supplierId: finalId,
      supplierName: finalSup?.name ?? "Поставщик не указан",
      supplierActive: finalSup?.active ?? false,
      altSupplierId: alt && alt.id !== p.supplierId ? alt.id : undefined,
      altSupplierName: alt && alt.id !== p.supplierId ? alt.name : undefined,
      recommendedQty: qty,
      unitCost: p.costPrice,
      urgency,
      reasons,
      reservedNeed: reserved,
      incoming,
      sewingRefs: d?.refs ?? [],
    });
  }

  const rank = (u: Urgency) => (u === "critical" ? 0 : u === "sewing" ? 1 : 2);
  return out.sort((a, b) => rank(a.urgency) - rank(b.urgency) || b.reservedNeed - a.reservedNeed);
}

export function shopRisk(orders: Order[], products: Product[], deliveries: Delivery[] = []) {
  return fabricNeed(orders, products).filter(r => {
    const inc = incomingQty(deliveries, r.id);
    return r.unit === "м" && r.need > r.stock + inc;
  });
}
