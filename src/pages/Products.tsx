import { useState, useMemo } from "react";
import type { Product, AppState } from "../types";
import { Modal, ConfirmDialog, Field, inputCls, Select, Btn, PageHeader, Pagination, PAGE_SIZE, SearchInput } from "../components/ui";
const UNITS = ["м", "шт.", "рул.", "уп.", "кг", "л", "пара", "м²"];
const EMPTY: Omit<Product, "id"> = {
  sku: "", name: "", category: "", unit: "шт.", stock: 0, minStock: 0, maxStock: 0,
  costPrice: 0, sellPrice: 0, supplierId: "", location: "", photo: "", description: "", barcode: ""
};

type StockStatus = "critical" | "low" | "ok" | "full";

function stockStatus(p: Product): StockStatus {
  if (p.stock === 0) return "critical";
  if (p.stock <= p.minStock) return "low";
  if (p.maxStock > 0 && p.stock >= p.maxStock * 0.9) return "full";
  return "ok";
}

const STATUS: Record<StockStatus, { label: string; dot: string; text: string }> = {
  critical: { label: "Нет на складе", dot: "#EF4444", text: "#EF4444" },
  low:      { label: "Мало",          dot: "#F59E0B", text: "#D97706" },
  ok:       { label: "В норме",       dot: "#22C55E", text: "#16A34A" },
  full:     { label: "Склад полон",   dot: "#6366F1", text: "#4F46E5" },
};

function StatusDot({ st, pulse }: { st: StockStatus; pulse?: boolean }) {
  const s = STATUS[st];
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${pulse && st === "critical" ? "animate-pulse" : ""}`}
        style={{ backgroundColor: s.dot }}/>
      <span className="text-xs" style={{ color: s.text }}>{s.label}</span>
    </span>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase()
          ? <mark key={i} className="bg-amber-200 text-gray-900 rounded-sm px-0.5">{part}</mark>
          : <span key={i}>{part}</span>
      )}
    </>
  );
}

function IconBtn({ title, onClick, danger, children }: {
  title: string; onClick: (e: React.MouseEvent) => void; danger?: boolean; children: React.ReactNode;
}) {
  return (
    <button title={title} onClick={onClick}
      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0
        ${danger ? "text-gray-400 hover:text-red-600 hover:bg-red-50" : "text-gray-400 hover:text-gray-800 hover:bg-gray-100"}`}>
      {children}
    </button>
  );
}

function ProductCard({ p, currency, query = "", onOpen, onEdit, onDelete }: {
  p: Product; currency: string; query?: string;
  onOpen: () => void; onEdit: (e: React.MouseEvent) => void; onDelete: (e: React.MouseEvent) => void;
}) {
  const st = stockStatus(p);
  const m = STATUS[st];
  const margin = p.sellPrice > 0 ? Math.round(((p.sellPrice - p.costPrice) / p.sellPrice) * 100) : 0;
  const pct = p.maxStock > 0 ? Math.min((p.stock / p.maxStock) * 100, 100) : 0;
  return (
    <div onClick={onOpen}
      className="bg-white rounded-xl cursor-pointer group hover:shadow-md hover:border-gray-200 transition-all flex gap-3 p-3"
      style={{ border: "1px solid #F3F4F6", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>

      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-50 shrink-0 relative">
        {p.photo
          ? <img src={p.photo} alt={p.name} className="w-full h-full object-cover"/>
          : <div className="flex items-center justify-center h-full">
              <svg viewBox="0 0 24 24" fill="none" stroke="#E5E7EB" strokeWidth={1.2} className="w-7 h-7">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </div>}
        <span className="absolute bottom-0 left-0 right-0 h-[3px]" style={{ backgroundColor: m.dot }}/>
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-gray-900 leading-snug line-clamp-1"><Highlight text={p.name} query={query}/></p>
            <StatusDot st={st}/>
          </div>
          <p className="text-[11px] text-gray-400 font-mono mt-0.5">
            <Highlight text={p.sku} query={query}/>{p.location ? <> · <Highlight text={p.location} query={query}/></> : ""}
          </p>
        </div>
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-[11px] tabular-nums font-medium" style={{ color: m.text }}>
              {p.stock} / {p.maxStock || "∞"} {p.unit}
            </span>
            <span className="text-xs font-semibold tabular-nums text-gray-900">
              {p.sellPrice.toLocaleString("ru-RU")} {currency}
              <span className="text-[10px] font-normal text-gray-400 ml-1.5">{margin}%</span>
            </span>
          </div>
          <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.dot }}/>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
        <IconBtn title="Редактировать" onClick={onEdit}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3.5 h-3.5">
            <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
          </svg>
        </IconBtn>
        <IconBtn title="Удалить" danger onClick={onDelete}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3.5 h-3.5">
            <path d="M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6"/>
          </svg>
        </IconBtn>
      </div>
    </div>
  );
}

export default function Products({ state, setProducts, setExtraCategories, onOpenDoc }: {
  state: AppState; setProducts: (p: Product[]) => void;
  setExtraCategories: (c: string[]) => void;
  onOpenDoc?: (id: string) => void;
}) {
  const { products, suppliers, currency } = state;
  const extraCategories = state.extraCategories ?? [];

  const [search, setSearch]                   = useState("");
  const [catFilters, setCatFilters]           = useState<Set<string>>(new Set());
  const [stockFilters, setStockFilters]       = useState<Set<StockStatus>>(new Set());
  const [supplierFilters, setSupplierFilters] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode]               = useState<"grid" | "table">("table");
  const [collapsed, setCollapsed]             = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage]         = useState(1);
  const resetPage = () => setCurrentPage(1);
  const [showForm, setShowForm]               = useState(false);
  const [form, setForm]                       = useState(EMPTY);
  const [editId, setEditId]                   = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete]     = useState<Product | null>(null);

  const [showCatModal, setShowCatModal]       = useState(false);
  const [catName, setCatName]                 = useState("");
  const [catError, setCatError]               = useState("");
  const [catThenProduct, setCatThenProduct]   = useState(true);
  const [catFromForm, setCatFromForm]         = useState(false);

  const categories = useMemo(() => {
    const fromProducts = products.map(p => p.category).filter(Boolean);
    return Array.from(new Set([...extraCategories, ...fromProducts])).sort((a, b) => a.localeCompare(b, "ru"));
  }, [products, extraCategories]);

  const stockCounts = useMemo(() => ({
    critical: products.filter(p => stockStatus(p) === "critical").length,
    low:      products.filter(p => stockStatus(p) === "low").length,
    ok:       products.filter(p => stockStatus(p) === "ok").length,
    full:     products.filter(p => stockStatus(p) === "full").length,
  }), [products]);

  const filtered = useMemo(() => products.filter(p => {
    const q = search.toLowerCase();
    const matchSearch   = !search || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) || p.barcode.includes(q) || p.location.toLowerCase().includes(q);
    const matchCat      = catFilters.size === 0 || catFilters.has(p.category);
    const matchStock    = stockFilters.size === 0 || stockFilters.has(stockStatus(p));
    const matchSupplier = supplierFilters.size === 0 || supplierFilters.has(p.supplierId);
    return matchSearch && matchCat && matchStock && matchSupplier;
  }), [products, search, catFilters, stockFilters, supplierFilters]);

  const groups = useMemo(() => {
    const map = new Map<string, Product[]>();
    const catsToShow = catFilters.size > 0 ? categories.filter(c => catFilters.has(c)) : categories;
    catsToShow.forEach(c => map.set(c, []));
    filtered.forEach(p => {
      const key = p.category || "Без категории";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    });
    return [...map.entries()]
      .map(([cat, list]) => ({
        cat,
        list,
        value: list.reduce((s, p) => s + p.stock * p.costPrice, 0),
        low: list.filter(p => stockStatus(p) === "low" || stockStatus(p) === "critical").length,
      }))
      .filter(g => g.list.length > 0 || extraCategories.includes(g.cat));
  }, [filtered, categories, catFilters, extraCategories]);

  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const totalStockValue = products.reduce((s, p) => s + p.stock * p.costPrice, 0);
  const critCount = stockCounts.critical;
  const activeFilters = catFilters.size + stockFilters.size + supplierFilters.size + (search ? 1 : 0);

  const openAdd = (category?: string) => {
    setForm({ ...EMPTY, category: category ?? "" });
    setEditId(null); setShowForm(true);
  };
  const openEdit = (p: Product, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setForm({ sku: p.sku, name: p.name, category: p.category, unit: p.unit, stock: p.stock,
      minStock: p.minStock, maxStock: p.maxStock, costPrice: p.costPrice, sellPrice: p.sellPrice,
      supplierId: p.supplierId, location: p.location, photo: p.photo, description: p.description, barcode: p.barcode });
    setEditId(p.id); setShowForm(true);
  };
  const save = () => {
    if (!form.name || !form.sku) return;
    const finalCat = form.category.trim() || "Прочее";
    if (finalCat && !categories.includes(finalCat)) {
      setExtraCategories([...extraCategories, finalCat]);
    }
    const saved = { ...form, category: finalCat };
    setProducts(editId
      ? products.map(p => p.id === editId ? { ...saved, id: editId } : p)
      : [...products, { ...saved, id: `p${Date.now()}` }]);
    setShowForm(false);
  };
  const remove = (id: string) => { setProducts(products.filter(p => p.id !== id)); setConfirmDelete(null); };
  const upd = (k: keyof typeof form, v: string | number) => setForm(f => ({ ...f, [k]: v }));

  const toggleCat = (c: string) => {
    setCatFilters(prev => { const n = new Set(prev); n.has(c) ? n.delete(c) : n.add(c); return n; });
    resetPage();
  };
  const toggleStock = (s: StockStatus) => {
    setStockFilters(prev => { const n = new Set(prev); n.has(s) ? n.delete(s) : n.add(s); return n; });
    resetPage();
  };
  const toggleSupplier = (id: string) => {
    setSupplierFilters(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
    resetPage();
  };
  const resetAll = () => { setSearch(""); setCatFilters(new Set()); setStockFilters(new Set()); setSupplierFilters(new Set()); resetPage(); };

  const toggleCollapse = (cat: string) => {
    setCollapsed(prev => { const n = new Set(prev); n.has(cat) ? n.delete(cat) : n.add(cat); return n; });
  };

  const openCatModal = (fromForm = false) => {
    setCatName(""); setCatError(""); setCatThenProduct(!fromForm); setCatFromForm(fromForm); setShowCatModal(true);
  };

  const saveCategory = () => {
    const name = catName.trim();
    if (!name) { setCatError("Введите название категории"); return; }
    const exists = categories.some(c => c.toLowerCase() === name.toLowerCase());
    if (exists) { setCatError("Такая категория уже есть"); return; }
    setExtraCategories([...extraCategories, name]);
    setShowCatModal(false);
    if (catFromForm) {
      upd("category", name);
    } else if (catThenProduct) {
      openAdd(name);
    }
  };

  const removeEmptyCategory = (cat: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (products.some(p => p.category === cat)) return;
    setExtraCategories(extraCategories.filter(c => c !== cat));
    setCatFilters(prev => { const n = new Set(prev); n.delete(cat); return n; });
  };

  const activeSuppliers = useMemo(() =>
    suppliers.filter(s => products.some(p => p.supplierId === s.id)), [suppliers, products]);

  const grouped = search === "" && stockFilters.size === 0 && supplierFilters.size === 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Материалы"
        sub={`${products.length} позиций · ${categories.length} категорий · ${Math.round(totalStockValue).toLocaleString("ru-RU")} ${currency}`}
        action={
          <div className="flex gap-2 flex-wrap">
            <Btn variant="outline" onClick={() => openCatModal(false)}>Новая категория</Btn>
            <Btn onClick={() => openAdd()}>Добавить позицию</Btn>
          </div>
        }
      />

      {critCount > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 border border-red-100 flex-wrap">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0"/>
          <p className="text-sm text-red-700 flex-1">
            <span className="font-semibold">{critCount} позиций</span> нет на складе — рекомендуется пополнить запасы
          </p>
          <button onClick={() => toggleStock("critical")} className="text-xs font-medium text-red-600 hover:text-red-800 transition-colors">
            Показать →
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Позиций",         value: products.length },
          { label: "Категорий",       value: categories.length },
          { label: "Нет на складе",   value: critCount,          alert: critCount > 0 },
          { label: "Стоимость склада",value: `${Math.round(totalStockValue).toLocaleString("ru-RU")} ${currency}` },
        ].map((m, i) => (
          <div key={i} className="bg-white rounded-lg border border-gray-100 px-4 py-3">
            <p className="text-xs text-gray-400 mb-0.5">{m.label}</p>
            <p className={`text-lg font-semibold tabular-nums ${(m as { alert?: boolean }).alert ? "text-red-500" : "text-gray-900"}`}>{m.value}</p>
          </div>
        ))}
      </div>

      <SearchInput
        value={search}
        onChange={v => { setSearch(v); resetPage(); }}
        placeholder="Найти ткань, нитки, артикул, категорию, место на складе…"
        found={filtered.length}
        total={products.length}
        idleHint={`${products.length} позиций на складе`}
      />

      <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-start">

        <aside className="w-full lg:w-56 shrink-0 bg-white rounded-xl border border-gray-100 overflow-hidden lg:sticky lg:top-4"
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>

          <div className="p-3 border-b border-gray-100">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2">Склад</p>
            {(["critical","low","ok","full"] as StockStatus[]).map(s => {
              const active = stockFilters.has(s);
              return (
                <button key={s} onClick={() => toggleStock(s)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs transition-colors ${
                    active ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50"
                  }`}>
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: STATUS[s].dot }}/>
                  <span className="flex-1">{STATUS[s].label}</span>
                  <span className={`tabular-nums ${active ? "text-white/50" : "text-gray-300"}`}>{stockCounts[s]}</span>
                </button>
              );
            })}
          </div>

          <div className="p-3 border-b border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Категории</p>
              <button onClick={() => openCatModal(false)}
                className="text-[11px] font-semibold text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-2 py-0.5 rounded-md transition-colors">
                + Добавить
              </button>
            </div>
            {categories.length === 0
              ? <p className="text-xs text-gray-300 py-1">Нет категорий</p>
              : categories.map(c => {
                const count = products.filter(p => p.category === c).length;
                const hasCrit = products.some(p => p.category === c && stockStatus(p) === "critical");
                const active = catFilters.has(c);
                const empty = count === 0;
                return (
                  <div key={c} className={`w-full flex items-center gap-1 rounded ${active ? "bg-gray-900" : "hover:bg-gray-50"}`}>
                    <button onClick={() => toggleCat(c)}
                      className={`flex-1 flex items-center gap-2 px-2 py-1.5 text-left text-xs min-w-0 ${
                        active ? "text-white" : "text-gray-600"
                      }`}>
                      {hasCrit && <span className="w-1 h-1 rounded-full bg-red-400 shrink-0"/>}
                      <span className="flex-1 truncate">{c}</span>
                      <span className={`tabular-nums ${active ? "text-white/50" : "text-gray-300"}`}>{count}</span>
                    </button>
                    {empty && (
                      <button onClick={e => removeEmptyCategory(c, e)} title="Удалить пустую категорию"
                        className={`w-6 h-6 mr-1 rounded flex items-center justify-center text-xs ${
                          active ? "text-white/50 hover:text-white" : "text-gray-300 hover:text-red-500"
                        }`}>×</button>
                    )}
                  </div>
                );
              })}
          </div>

          {activeSuppliers.length > 0 && (
            <div className="p-3 border-b border-gray-100">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2">Поставщики</p>
              {activeSuppliers.map(s => {
                const count = products.filter(p => p.supplierId === s.id).length;
                const active = supplierFilters.has(s.id);
                return (
                  <button key={s.id} onClick={() => toggleSupplier(s.id)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs transition-colors ${
                      active ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50"
                    }`}>
                    <span className="flex-1 truncate">{s.name}</span>
                    <span className={`tabular-nums ${active ? "text-white/50" : "text-gray-300"}`}>{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeFilters > 0 && (
            <div className="p-3">
              <button onClick={resetAll} className="text-xs text-gray-400 hover:text-gray-700 transition-colors">
                Сбросить фильтры ({activeFilters})
              </button>
            </div>
          )}
        </aside>

        <div className="flex-1 min-w-0 flex flex-col gap-3">

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm text-gray-500">
              {filtered.length} позиций
              {grouped ? ` · ${groups.length} групп` : ""}
              {activeFilters > 0 && <span className="text-gray-400"> · фильтр</span>}
            </p>
            <div className="flex items-center gap-1 border border-gray-100 rounded-lg overflow-hidden bg-white">
              <button onClick={() => setViewMode("table")}
                className={`px-3 py-1.5 text-xs transition-colors ${viewMode === "table" ? "bg-gray-900 text-white" : "text-gray-400 hover:text-gray-700"}`}>
                Таблица
              </button>
              <button onClick={() => setViewMode("grid")}
                className={`px-3 py-1.5 text-xs transition-colors ${viewMode === "grid" ? "bg-gray-900 text-white" : "text-gray-400 hover:text-gray-700"}`}>
                Карточки
              </button>
            </div>
          </div>

          {filtered.length === 0 && groups.every(g => g.list.length === 0) && extraCategories.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 py-16 text-center">
              <p className="text-gray-400 text-sm">{search ? `Ничего не найдено по запросу «${search}»` : "Позиции не найдены"}</p>
              {activeFilters > 0 && <button onClick={resetAll} className="mt-2 text-sm text-gray-500 hover:text-gray-900 underline">Сбросить фильтры</button>}
            </div>
          ) : grouped ? (
            groups.map(g => {
              const isClosed = collapsed.has(g.cat);
              return (
                <div key={g.cat} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 bg-gray-50/80 border-b border-gray-100">
                    <button onClick={() => toggleCollapse(g.cat)}
                      className="w-6 h-6 rounded-md flex items-center justify-center text-gray-400 hover:bg-gray-200 hover:text-gray-700 transition-colors shrink-0">
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} className={`w-3.5 h-3.5 transition-transform ${isClosed ? "-rotate-90" : ""}`}>
                        <path d="M4 6l4 4 4-4"/>
                      </svg>
                    </button>
                    <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-900"><Highlight text={g.cat} query={search}/></span>
                      <span className="text-xs text-gray-400">{g.list.length} поз.</span>
                      {g.low > 0 && <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">{g.low} мало</span>}
                      {g.value > 0 && (
                        <span className="text-xs text-gray-400 tabular-nums ml-auto">{g.value.toLocaleString("ru-RU")} {currency}</span>
                      )}
                    </div>
                    <button onClick={() => openAdd(g.cat)}
                      className="text-[11px] font-medium text-gray-500 hover:text-gray-900 px-2 py-1 rounded-md hover:bg-gray-200 transition-colors shrink-0">
                      + Позиция
                    </button>
                  </div>

                  {!isClosed && (
                    g.list.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <p className="text-sm text-gray-400 mb-3">В категории пока нет позиций</p>
                        <Btn size="sm" onClick={() => openAdd(g.cat)}>Добавить первую позицию</Btn>
                      </div>
                    ) : viewMode === "grid" ? (
                      <div className="p-3 grid grid-cols-1 xl:grid-cols-2 gap-2">
                        {g.list.map(p => (
                          <ProductCard key={p.id} p={p} currency={currency} query={search}
                            onOpen={() => onOpenDoc?.(p.id)}
                            onEdit={e => openEdit(p, e)}
                            onDelete={e => { e.stopPropagation(); setConfirmDelete(p); }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-gray-50 bg-white">
                              {["Товар","Остаток","Мин · Макс","Себест.","Цена","Маржа","Место","Статус",""].map(h => (
                                <th key={h} className="text-left px-4 py-2 text-[11px] font-medium text-gray-400 whitespace-nowrap">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {g.list.map(p => {
                              const st = stockStatus(p);
                              const margin = p.sellPrice > 0 ? Math.round(((p.sellPrice - p.costPrice) / p.sellPrice) * 100) : 0;
                              const pct = p.maxStock > 0 ? Math.min((p.stock / p.maxStock) * 100, 100) : 0;
                              return (
                                <tr key={p.id} onClick={() => onOpenDoc?.(p.id)}
                                  className="border-b border-gray-50 hover:bg-gray-50/60 cursor-pointer group transition-colors last:border-0">
                                  <td className="px-4 py-2.5">
                                    <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                        {p.photo
                                          ? <img src={p.photo} alt={p.name} className="w-full h-full object-cover"/>
                                          : <span className="flex items-center justify-center h-full text-sm text-gray-300">·</span>}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="font-medium text-gray-900 text-sm leading-tight truncate"><Highlight text={p.name} query={search}/></p>
                                        <p className="text-[11px] text-gray-400 font-mono"><Highlight text={p.sku} query={search}/></p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="flex items-center gap-2 min-w-[80px]">
                                      <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: STATUS[st].dot }}/>
                                      </div>
                                      <span className="text-xs tabular-nums font-medium" style={{ color: STATUS[st].text }}>{p.stock}</span>
                                      <span className="text-xs text-gray-400">{p.unit}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-2.5 text-xs text-gray-400 tabular-nums">{p.minStock} · {p.maxStock || "∞"}</td>
                                  <td className="px-4 py-2.5 text-xs text-gray-500 tabular-nums">{p.costPrice.toLocaleString("ru-RU")}</td>
                                  <td className="px-4 py-2.5 text-xs font-medium text-gray-900 tabular-nums whitespace-nowrap">{p.sellPrice.toLocaleString("ru-RU")} {currency}</td>
                                  <td className="px-4 py-2.5 text-xs tabular-nums" style={{ color: margin >= 25 ? "#16A34A" : margin >= 10 ? "#D97706" : "#DC2626" }}>{margin}%</td>
                                  <td className="px-4 py-2.5 text-xs text-gray-400 font-mono">{p.location || "—"}</td>
                                  <td className="px-4 py-2.5"><StatusDot st={st} pulse/></td>
                                  <td className="px-4 py-2.5" onClick={e => e.stopPropagation()}>
                                    <div className="flex items-center gap-0.5">
                                      <IconBtn title="Редактировать" onClick={e => openEdit(p, e)}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3.5 h-3.5">
                                          <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                                        </svg>
                                      </IconBtn>
                                      <IconBtn title="Удалить" danger onClick={e => { e.stopPropagation(); setConfirmDelete(p); }}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3.5 h-3.5">
                                          <path d="M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6"/>
                                        </svg>
                                      </IconBtn>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )
                  )}
                </div>
              );
            })
          ) : viewMode === "grid" ? (
            <>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                {paginated.map(p => (
                  <ProductCard key={p.id} p={p} currency={currency} query={search}
                    onOpen={() => onOpenDoc?.(p.id)}
                    onEdit={e => openEdit(p, e)}
                    onDelete={e => { e.stopPropagation(); setConfirmDelete(p); }}
                  />
                ))}
              </div>
              <div className="bg-white rounded-xl border border-gray-100">
                <Pagination page={currentPage} total={filtered.length} onChange={setCurrentPage}/>
              </div>
            </>
          ) : (
            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/50">
                      {["Товар","Категория","Остаток","Мин · Макс","Себест.","Цена","Маржа","Место","Статус",""].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-[11px] font-medium text-gray-400 whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map(p => {
                      const st = stockStatus(p);
                      const margin = p.sellPrice > 0 ? Math.round(((p.sellPrice - p.costPrice) / p.sellPrice) * 100) : 0;
                      const pct = p.maxStock > 0 ? Math.min((p.stock / p.maxStock) * 100, 100) : 0;
                      return (
                        <tr key={p.id} onClick={() => onOpenDoc?.(p.id)}
                          className="border-b border-gray-50 hover:bg-gray-50/60 cursor-pointer group transition-colors last:border-0">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                {p.photo
                                  ? <img src={p.photo} alt={p.name} className="w-full h-full object-cover"/>
                                  : <span className="flex items-center justify-center h-full text-sm text-gray-300">·</span>}
                              </div>
                              <div>
                                <p className="font-medium text-gray-900 text-sm leading-tight truncate"><Highlight text={p.name} query={search}/></p>
                                <p className="text-[11px] text-gray-400 font-mono"><Highlight text={p.sku} query={search}/></p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500">{p.category ? <Highlight text={p.category} query={search}/> : "—"}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 min-w-[80px]">
                              <div className="w-12 h-1 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: STATUS[st].dot }}/>
                              </div>
                              <span className="text-xs tabular-nums font-medium" style={{ color: STATUS[st].text }}>{p.stock}</span>
                              <span className="text-xs text-gray-400">{p.unit}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-400 tabular-nums">{p.minStock} · {p.maxStock || "∞"}</td>
                          <td className="px-4 py-3 text-xs text-gray-500 tabular-nums">{p.costPrice.toLocaleString("ru-RU")}</td>
                          <td className="px-4 py-3 text-xs font-medium text-gray-900 tabular-nums">{p.sellPrice.toLocaleString("ru-RU")} {currency}</td>
                          <td className="px-4 py-3 text-xs tabular-nums" style={{ color: margin >= 25 ? "#16A34A" : margin >= 10 ? "#D97706" : "#DC2626" }}>{margin}%</td>
                          <td className="px-4 py-3 text-xs text-gray-400 font-mono">{p.location ? <Highlight text={p.location} query={search}/> : "—"}</td>
                          <td className="px-4 py-3"><StatusDot st={st} pulse/></td>
                          <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-0.5">
                              <IconBtn title="Редактировать" onClick={e => openEdit(p, e)}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3.5 h-3.5">
                                  <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
                                </svg>
                              </IconBtn>
                              <IconBtn title="Удалить" danger onClick={e => { e.stopPropagation(); setConfirmDelete(p); }}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3.5 h-3.5">
                                  <path d="M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6"/>
                                </svg>
                              </IconBtn>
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
          )}
        </div>
      </div>

      {showForm && (
        <Modal title={editId ? "Редактировать позицию" : "Новая позиция"} onClose={() => setShowForm(false)}
          footer={<><Btn variant="ghost" onClick={() => setShowForm(false)}>Отмена</Btn><Btn onClick={save}>Сохранить</Btn></>}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Артикул *">
              <input className={inputCls} value={form.sku} onChange={e => upd("sku", e.target.value)} placeholder="MAT-001"/>
            </Field>
            <Field label="Штрихкод">
              <input className={inputCls} value={form.barcode} onChange={e => upd("barcode", e.target.value)}/>
            </Field>
            <div className="col-span-1 sm:col-span-2">
              <Field label="Наименование *">
                <input className={inputCls} value={form.name} onChange={e => upd("name", e.target.value)}/>
              </Field>
            </div>
            <div className="col-span-1 sm:col-span-2">
              <Field label="Описание">
                <textarea className={inputCls} rows={2} value={form.description} onChange={e => upd("description", e.target.value)}/>
              </Field>
            </div>
            <div className="col-span-1 sm:col-span-2">
              <Field label="Категория">
                <div className="flex gap-2">
                  <Select value={form.category} onChange={v => upd("category", v)} placeholder="Выбрать…"
                    options={categories.map(c => ({ value: c, label: c }))} className="flex-1"/>
                  <button type="button" onClick={() => openCatModal(true)}
                    className="px-3 py-2 text-xs font-semibold text-gray-600 border border-gray-200 rounded-md hover:bg-gray-50 whitespace-nowrap shrink-0">
                    + Новая
                  </button>
                </div>
              </Field>
            </div>
            <Field label="Единица">
              <Select value={form.unit} onChange={v => upd("unit", v)}
                options={UNITS.map(u => ({ value: u, label: u }))} />
            </Field>
            <Field label="Место хранения">
              <input className={inputCls} value={form.location} onChange={e => upd("location", e.target.value)} placeholder="А1-01"/>
            </Field>
            <Field label="Остаток">
              <input className={inputCls} type="number" min={0} value={form.stock} onChange={e => upd("stock", +e.target.value)}/>
            </Field>
            <Field label="Мин. запас">
              <input className={inputCls} type="number" min={0} value={form.minStock} onChange={e => upd("minStock", +e.target.value)}/>
            </Field>
            <Field label="Макс. запас">
              <input className={inputCls} type="number" min={0} value={form.maxStock} onChange={e => upd("maxStock", +e.target.value)}/>
            </Field>
            <Field label="Поставщик">
              <Select value={form.supplierId} onChange={v => upd("supplierId", v)} placeholder="Не указан"
                options={suppliers.filter(s => s.active || s.id === form.supplierId).map(s => ({ value: s.id, label: s.active ? s.name : `${s.name} (неактивен)` }))} />
            </Field>
            <Field label={`Себестоимость (${currency})`}>
              <input className={inputCls} type="number" min={0} value={form.costPrice} onChange={e => upd("costPrice", +e.target.value)}/>
            </Field>
            <Field label={`Цена продажи (${currency})`}>
              <input className={inputCls} type="number" min={0} value={form.sellPrice} onChange={e => upd("sellPrice", +e.target.value)}/>
            </Field>
            {form.costPrice > 0 && form.sellPrice > 0 && (
              <div className="col-span-1 sm:col-span-2 flex items-center justify-between px-4 py-2.5 bg-gray-50 rounded-lg border border-gray-100">
                <span className="text-xs text-gray-500">Маржа</span>
                <span className={`text-sm font-semibold ${
                  Math.round(((form.sellPrice - form.costPrice) / form.sellPrice) * 100) >= 25 ? "text-green-600" : "text-amber-600"
                }`}>
                  {Math.round(((form.sellPrice - form.costPrice) / form.sellPrice) * 100)}%
                </span>
              </div>
            )}
            <div className="col-span-1 sm:col-span-2">
              <Field label="Фото товара">
                <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-gray-300 hover:bg-gray-50/50 transition-all px-4 py-6">
                  {form.photo
                    ? <img src={form.photo} alt="preview" className="h-24 w-full object-contain rounded"/>
                    : <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-6 h-6 text-gray-300">
                          <path strokeLinecap="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"/>
                        </svg>
                        <span className="text-xs text-gray-400">Загрузить фото</span>
                      </>}
                  <input type="file" accept="image/*" className="hidden" onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = ev => upd("photo", ev.target?.result as string);
                    reader.readAsDataURL(file);
                  }}/>
                </label>
                {form.photo && <button type="button" onClick={() => upd("photo", "")} className="mt-1 text-xs text-gray-400 hover:text-gray-600">Удалить</button>}
              </Field>
            </div>
          </div>
        </Modal>
      )}

      {showCatModal && (
        <Modal title="Новая категория" onClose={() => setShowCatModal(false)}
          footer={
            <>
              <Btn variant="ghost" onClick={() => setShowCatModal(false)}>Отмена</Btn>
              <Btn onClick={saveCategory}>Создать</Btn>
            </>
          }>
          <div className="flex flex-col gap-4">
            <Field label="Название категории">
              <input autoFocus className={inputCls} value={catName}
                placeholder="Например: Фурнитура, Ткани, Нитки…"
                onChange={e => { setCatName(e.target.value); setCatError(""); }}
                onKeyDown={e => { if (e.key === "Enter") saveCategory(); }}/>
            </Field>
            {catError && <p className="text-xs text-red-500 -mt-2">{catError}</p>}
            {!catFromForm && (
              <label className="flex items-center gap-2.5 text-sm text-gray-600 cursor-pointer select-none">
                <input type="checkbox" checked={catThenProduct} onChange={e => setCatThenProduct(e.target.checked)}
                  className="w-4 h-4 accent-gray-900"/>
                Сразу добавить первую позицию
              </label>
            )}
          </div>
        </Modal>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={`Удалить «${confirmDelete.name}»?`}
          message="Позиция будет удалена безвозвратно."
          onConfirm={() => remove(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
