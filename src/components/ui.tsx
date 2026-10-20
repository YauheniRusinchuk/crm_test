import type { ReactNode } from "react";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useInView } from "../hooks";

// ─── Badge ────────────────────────────────────────────────────────────────────
export const Badge = ({ status }: { status: string }) => {
  const labels: Record<string, string> = {
    draft: "черновик", dispatched: "в пути", delivered: "доставлено",
    cancelled: "отменено", expected: "ожидается", received: "получено",
    partial: "частично", active: "активен", inactive: "неактивен",
    admin: "администратор", manager: "менеджер", operator: "оператор",
  };
  const style: Record<string, { dot: string; bg: string; text: string; border: string }> = {
    delivered:  { dot: "bg-emerald-500", bg: "bg-emerald-50",  text: "text-emerald-700", border: "border-emerald-200" },
    received:   { dot: "bg-emerald-500", bg: "bg-emerald-50",  text: "text-emerald-700", border: "border-emerald-200" },
    active:     { dot: "bg-emerald-500", bg: "bg-emerald-50",  text: "text-emerald-700", border: "border-emerald-200" },
    dispatched: { dot: "bg-blue-400",    bg: "bg-blue-50",     text: "text-blue-700",    border: "border-blue-200"    },
    expected:   { dot: "bg-blue-400",    bg: "bg-blue-50",     text: "text-blue-700",    border: "border-blue-200"    },
    partial:    { dot: "bg-amber-400",   bg: "bg-amber-50",    text: "text-amber-700",   border: "border-amber-200"   },
    draft:      { dot: "bg-gray-400",    bg: "bg-gray-100",    text: "text-gray-600",    border: "border-gray-200"    },
    cancelled:  { dot: "bg-red-400",     bg: "bg-red-50",      text: "text-red-600",     border: "border-red-200"     },
    inactive:   { dot: "bg-gray-300",    bg: "bg-gray-100",    text: "text-gray-500",    border: "border-gray-200"    },
    admin:      { dot: "bg-gray-600",   bg: "bg-gray-100",    text: "text-gray-700",    border: "border-gray-300"    },
    manager:    { dot: "bg-blue-400",    bg: "bg-blue-50",     text: "text-blue-700",    border: "border-blue-200"    },
    operator:   { dot: "bg-gray-400",    bg: "bg-gray-100",    text: "text-gray-600",    border: "border-gray-200"    },
  };
  const s = style[status] ?? { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600", border: "border-gray-200" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-medium rounded border uppercase tracking-wide whitespace-nowrap ${s.bg} ${s.text} ${s.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.dot}`}/>
      {labels[status] ?? status}
    </span>
  );
};

// ─── Stat card ────────────────────────────────────────────────────────────────
export const Stat = ({
  label, value, sub, variant = "default"
}: {
  label: string; value: string | number; sub?: string;
  variant?: "default" | "primary" | "black" | "accent";
}) => {
  const { ref, inView } = useInView();
  const variants = {
    default: "bg-white border border-gray-200 text-gray-900",
    primary: "bg-blue-600 text-white border-0",
    black:   "bg-gray-900 text-white border-0",
    accent:  "bg-gray-800 text-white border-0",
  };
  const subColor = variant === "default" ? "text-gray-400" : "text-white/60";
  const labelColor = variant === "default" ? "text-gray-400" : "text-white/60";
  return (
    <div ref={ref} className={`relative overflow-hidden rounded-xl p-5 flex flex-col gap-2 ${variants[variant]}`}
      style={{ opacity: inView ? 1 : 0, transition: "opacity 0.3s ease" }}>
      <span className={`text-[10px] font-semibold uppercase tracking-wider font-mono ${labelColor}`}>{label}</span>
      <span className="text-3xl font-bold leading-none tabular-nums">{value}</span>
      {sub && <span className={`text-xs ${subColor}`}>{sub}</span>}
    </div>
  );
};

// ─── Modal ────────────────────────────────────────────────────────────────────
export const Modal = ({ title, onClose, children, footer, wide }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean;
}) => createPortal(
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] animate-fade-in p-3 sm:p-5"
    onClick={e => { if (e.target === e.currentTarget) onClose(); }}
  >
    <div
      role="dialog"
      aria-modal="true"
      className={`bg-white rounded-xl w-full flex flex-col overflow-hidden shadow-xl shadow-black/10 animate-scale-in border border-gray-200 max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] ${wide ? "max-w-3xl" : "max-w-lg"}`}
      onClick={e => e.stopPropagation()}
    >
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
        <h2 className="font-semibold text-base text-gray-900 truncate pr-4">{title}</h2>
        <button onClick={onClose}
          className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-gray-900 transition-all text-lg leading-none font-light shrink-0">×</button>
      </div>
      <div className="overflow-y-auto min-h-0 flex-1 px-4 sm:px-6 py-4 sm:py-5">{children}</div>
      {footer && (
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-100 flex justify-end gap-2 shrink-0 flex-wrap">
          {footer}
        </div>
      )}
    </div>
  </div>,
  document.body
);

// ─── Confirm dialog ───────────────────────────────────────────────────────────
export const ConfirmDialog = ({ title, message, confirmLabel = "Удалить", onConfirm, onCancel }: {
  title: string; message?: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void;
}) => createPortal(
  <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[60] animate-fade-in flex items-center justify-center p-3 sm:p-4"
    onClick={e => e.target === e.currentTarget && onCancel()}>
    <div className="bg-white rounded-xl w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto shadow-xl shadow-black/10 animate-scale-in border border-gray-200"
      onClick={e => e.stopPropagation()}>
      <div className="px-6 pt-6 pb-5">
        <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center mb-4">
          <svg viewBox="0 0 20 20" fill="none" stroke="#EF4444" strokeWidth={1.5} className="w-5 h-5">
            <path strokeLinecap="round" d="M10 10V6m0 5.5v.5"/>
            <path d="M8.485 3.515a2 2 0 0 1 3.03 0L17.5 10.5A2 2 0 0 1 16 13.5H4a2 2 0 0 1-1.5-3z"/>
          </svg>
        </div>
        <h2 className="font-semibold text-base text-gray-900 mb-1">{title}</h2>
        {message && <p className="text-sm text-gray-500 leading-relaxed">{message}</p>}
      </div>
      <div className="px-6 pb-5 flex justify-end gap-2">
        <button onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors">
          Отмена
        </button>
        <button onClick={onConfirm}
          className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 transition-colors">
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>,
  document.body
);

// ─── Field ────────────────────────────────────────────────────────────────────
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-xs font-medium text-gray-500">{label}</span>
    {children}
  </label>
);

export const inputCls = "bg-white border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400 transition-colors w-full placeholder:text-gray-300";
export const selectCls = `${inputCls} cursor-pointer`;

// ─── Custom Select ────────────────────────────────────────────────────────────
export type SelectOption = { value: string; label: string };

export const Select = ({
  value, onChange, options, placeholder = "Выбрать…", className = "", disabled,
}: {
  value: string; onChange: (v: string) => void; options: SelectOption[];
  placeholder?: string; className?: string; disabled?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number } | null>(null);

  const selected = options.find(o => o.value === value);

  const place = () => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom - 8;
    const maxH = Math.min(280, Math.max(120, spaceBelow));
    setCoords({ top: r.bottom + 4, left: r.left, width: Math.max(r.width, 180) });
    return maxH;
  };

  const toggle = () => {
    if (disabled) return;
    if (!open) place();
    setOpen(o => !o);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onReposition = () => place();
    document.addEventListener("mousedown", close);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  const menuH = coords
    ? Math.min(280, Math.max(120, window.innerHeight - coords.top - 8))
    : 240;

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        className={`w-full flex items-center justify-between gap-2 bg-white border rounded-md px-3 py-2 text-sm transition-colors text-left
          ${open ? "border-gray-400 ring-1 ring-gray-400" : "border-gray-200 hover:border-gray-300"}
          ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
          ${selected ? "text-gray-900" : "text-gray-400"}`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round"
          className={`w-3.5 h-3.5 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M4 6l4 4 4-4"/>
        </svg>
      </button>
      {open && coords && createPortal(
        <div
          ref={menuRef}
          className="fixed z-[200] bg-white border border-gray-200 rounded-lg shadow-lg shadow-black/10 py-1 overflow-y-auto"
          style={{ top: coords.top, left: coords.left, width: coords.width, maxHeight: menuH }}
        >
          {options.length === 0 ? (
            <p className="px-3 py-2.5 text-sm text-gray-400">Нет вариантов</p>
          ) : options.map(opt => (
            <button
              key={opt.value}
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`w-full text-left px-3 py-2 text-sm transition-colors
                ${opt.value === value
                  ? "bg-gray-900 text-white"
                  : "text-gray-700 hover:bg-gray-50"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
};

// ─── Button ───────────────────────────────────────────────────────────────────
export const Btn = ({ children, onClick, variant = "primary", size = "md", type = "button", disabled }: {
  children: ReactNode; onClick?: () => void; variant?: "primary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md"; type?: "button" | "submit"; disabled?: boolean;
}) => {
  const vmap: Record<string, string> = {
    ghost:   "text-gray-500 hover:text-gray-900 hover:bg-gray-100",
    danger:  "text-red-600 border border-gray-200 hover:bg-red-50",
    outline: "border border-gray-200 text-gray-700 hover:bg-gray-50",
    primary: "",
  };
  const v = vmap[variant] ?? "";
  const s = size === "sm" ? "px-3 py-1.5 text-xs rounded-lg" : "px-4 py-2 text-sm rounded-xl";
  const isPrimary = variant === "primary";
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`${isPrimary ? "bg-gray-900 text-white hover:bg-gray-800" : v} ${s} font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-2 active:scale-[0.98]`}>
      {children}
    </button>
  );
};

// ─── Bar chart ────────────────────────────────────────────────────────────────
export const BarChart = ({ data, suffix }: { data: { label: string; value: number; color?: string }[]; suffix?: string }) => {
  const { ref, inView } = useInView();
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div ref={ref} className="flex flex-col gap-3">
      {data.map(({ label, value, color }, i) => (
        <div key={label} className="flex flex-col gap-1">
          <div className="flex justify-between text-xs items-center">
            <span className="text-gray-600 font-medium truncate mr-4">{label}</span>
            <span className="font-mono text-gray-400 shrink-0 text-[11px] tabular-nums">
              {value.toLocaleString("ru-RU")}{suffix ? ` ${suffix}` : ""}
            </span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full"
              style={{
                width: inView ? `${(value / max) * 100}%` : "0%",
                backgroundColor: color ?? "#374151",
                transition: `width 0.7s cubic-bezier(0.4,0,0.2,1) ${i * 0.06}s`,
              }}/>
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Table helpers ────────────────────────────────────────────────────────────
export const TableHead = ({ cols }: { cols: string[] }) => (
  <thead>
    <tr className="border-b border-gray-100 bg-gray-50/80">
      {cols.map(c => (
        <th key={c} className="text-left px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-gray-400 font-mono whitespace-nowrap">{c}</th>
      ))}
    </tr>
  </thead>
);

export const EmptyRow = ({ cols, msg = "Нет данных" }: { cols: number; msg?: string }) => (
  <tr><td colSpan={cols} className="px-4 py-12 text-center text-gray-400 text-sm">{msg}</td></tr>
);

export const Stars = ({ n }: { n: number }) => (
  <span>
    {Array.from({ length: 5 }).map((_, i) => (
      <span key={i} className={`text-sm ${i < n ? "text-amber-400" : "text-gray-200"}`}>★</span>
    ))}
  </span>
);

export const SearchInput = ({
  value, onChange, placeholder = "Найти…", found, total, idleHint,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  found?: number;
  total?: number;
  idleHint?: string;
}) => (
  <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 w-full"
    style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
    <div className="relative flex-1 min-w-0">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
        className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
      </svg>
      <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full pl-11 pr-10 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-gray-400 focus:ring-2 focus:ring-gray-900/10 transition-all"/>
      {value && (
        <button type="button" onClick={() => onChange("")} title="Очистить"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 flex items-center justify-center text-lg leading-none">×</button>
      )}
    </div>
    {(found !== undefined || idleHint) && (
      <p className="text-sm text-gray-500 shrink-0 sm:pr-1">
        {value && found !== undefined
          ? <>Найдено: <span className="font-semibold text-gray-900">{found}</span>{total !== undefined ? <> из {total}</> : null}</>
          : <span className="text-gray-400">{idleHint}</span>}
      </p>
    )}
  </div>
);

// ─── Page header ──────────────────────────────────────────────────────────────
export const PageHeader = ({ title, sub, action }: {
  title: string; sub?: string; action?: ReactNode;
}) => (
  <div className="flex items-start justify-between gap-4 flex-wrap">
    <div className="min-w-0 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 tracking-tight leading-tight">{title}</h1>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
    {action && <div className="flex items-center gap-2 mt-0.5 shrink-0">{action}</div>}
  </div>
);

// ─── Card ─────────────────────────────────────────────────────────────────────
export const Card = ({ children, className = "", onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  <div onClick={onClick} className={`bg-white rounded-lg border border-gray-200 ${onClick ? "cursor-pointer hover:border-gray-300 transition-colors" : ""} ${className}`}>
    {children}
  </div>
);

export const CardHeader = ({ title, action }: { title: string; action?: ReactNode }) => (
  <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
    <span className="text-sm font-medium text-gray-700">{title}</span>
    {action && <div>{action}</div>}
  </div>
);

// ─── Section divider with label ───────────────────────────────────────────────
export const SectionLabel = ({ children }: { children: ReactNode }) => (
  <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-gray-400 mb-3">{children}</p>
);

// ─── Pagination ───────────────────────────────────────────────────────────────
export const PAGE_SIZE = 20;

export const Pagination = ({ page, total, pageSize = PAGE_SIZE, onChange }: {
  page: number; total: number; pageSize?: number; onChange: (p: number) => void;
}) => {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, total);

  // Show at most 7 page buttons with ellipsis
  const pages: (number | "…")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push("…");
    pages.push(totalPages);
  }

  const btn = "w-8 h-8 flex items-center justify-center rounded text-sm transition-colors";

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 gap-2 flex-wrap">
      <p className="text-xs text-gray-400">{from}–{to} из {total}</p>
      <div className="flex items-center gap-1">
        <button onClick={() => onChange(page - 1)} disabled={page === 1}
          className={`${btn} text-gray-400 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed`}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-4 h-4"><path d="M10 12L6 8l4-4"/></svg>
        </button>
        {pages.map((p, i) =>
          p === "…"
            ? <span key={`e${i}`} className="w-8 h-8 flex items-center justify-center text-xs text-gray-400">…</span>
            : <button key={p} onClick={() => onChange(p as number)}
                className={`${btn} text-sm font-medium ${page === p ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"}`}>
                {p}
              </button>
        )}
        <button onClick={() => onChange(page + 1)} disabled={page === totalPages}
          className={`${btn} text-gray-400 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed`}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-4 h-4"><path d="M6 4l4 4-4 4"/></svg>
        </button>
      </div>
    </div>
  );
};
