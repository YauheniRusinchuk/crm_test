import { useRef, useState } from "react";
import type { AppState, Delivery, Product, WaybillFile } from "../types";
import { Btn, Field, inputCls, Select, Modal } from "./ui";
import { compressImage, isImageFile, isSheetFile, matchProduct, parseWaybillSheet, type ParsedRow } from "../lib/parseWaybill";

type Line = {
  key: string;
  sku: string;
  name: string;
  qty: number;
  productId: string;
  unmatched: boolean;
};

function toLines(rows: ParsedRow[], products: Product[]): Line[] {
  return rows.map((r, i) => {
    const p = matchProduct(r, products);
    return {
      key: `${r.sku}-${i}`,
      sku: r.sku || p?.sku || "",
      name: r.name || p?.name || "",
      qty: r.qty,
      productId: p?.id ?? "",
      unmatched: !p,
    };
  });
}

export default function WaybillImport({ state, onClose, onSave }: {
  state: AppState;
  onClose: () => void;
  onSave: (d: Delivery, putOnStock: boolean) => void;
}) {
  const { products, suppliers } = state;
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [waybill, setWaybill] = useState<WaybillFile | undefined>();
  const [lines, setLines] = useState<Line[]>([]);
  const [supplierId, setSupplierId] = useState(suppliers.find(s => s.active)?.id ?? "");
  const [expectedDate, setExpectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [putOnStock, setPutOnStock] = useState(true);

  const handleFile = async (file: File) => {
    setError("");
    setBusy(true);
    try {
      if (isSheetFile(file)) {
        const rows = await parseWaybillSheet(file);
        if (!rows.length) {
          setError("В файле не нашли колонки «артикул / название / количество». Проверьте шапку таблицы.");
          setLines([]);
        } else {
          setLines(toLines(rows, products));
        }
        setWaybill({ name: file.name, kind: "sheet", mime: file.type || "application/vnd.ms-excel" });
        if (!invoiceNumber) setInvoiceNumber(file.name.replace(/\.[^.]+$/, ""));
      } else if (isImageFile(file)) {
        const dataUrl = await compressImage(file);
        setWaybill({ name: file.name, kind: "image", mime: file.type || "image/jpeg", dataUrl });
        if (!lines.length) setLines([{ key: "1", sku: "", name: "", qty: 1, productId: "", unmatched: true }]);
        if (!invoiceNumber) setInvoiceNumber(file.name.replace(/\.[^.]+$/, ""));
      } else {
        setError("Нужен Excel (.xlsx, .csv) или фото накладной (jpg, png).");
      }
    } catch {
      setError("Не удалось прочитать файл. Для Excel сохраните лист как .xlsx или .csv.");
    } finally {
      setBusy(false);
    }
  };

  const addLine = () => setLines(ls => [...ls, { key: String(Date.now()), sku: "", name: "", qty: 1, productId: "", unmatched: true }]);
  const dropLine = (key: string) => setLines(ls => ls.filter(l => l.key !== key));
  const patch = (key: string, p: Partial<Line>) => setLines(ls => ls.map(l => l.key === key ? { ...l, ...p, unmatched: p.productId !== undefined ? !p.productId : l.unmatched } : l));

  const validItems = lines.filter(l => l.productId && l.qty > 0).map(l => ({ productId: l.productId, qty: l.qty }));

  const save = () => {
    if (!supplierId) { setError("Выберите поставщика"); return; }
    if (!validItems.length) { setError("Отметьте хотя бы одну позицию со склада"); return; }
    const today = new Date().toISOString().slice(0, 10);
    onSave({
      id: `d${Date.now()}`,
      ref: `ПОС-${new Date().getFullYear()}-${String(state.deliveries.length + 1).padStart(3, "0")}`,
      supplierId,
      items: validItems,
      status: putOnStock ? "received" : "expected",
      expectedDate,
      receivedDate: putOnStock ? today : undefined,
      invoiceNumber,
      notes: waybill ? `Накладная: ${waybill.name}` : "",
      waybill,
    }, putOnStock);
  };

  return (
    <Modal title="Накладная на склад" onClose={onClose} wide
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Отмена</Btn>
          <Btn onClick={save} disabled={busy || !validItems.length}>
            {putOnStock ? "Принять на склад" : "Создать поставку"}
          </Btn>
        </>
      }>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-gray-500 leading-relaxed">
          Загрузите Excel от поставщика — позиции подставятся сами. Или фото бумажной накладной: снимок сохранится в карточке, а что приехало отмечаете из склада.
        </p>

        <input ref={inputRef} type="file" className="hidden" accept=".xlsx,.xls,.csv,.tsv,.txt,image/*"
          onChange={e => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = ""; }}/>

        <button type="button" onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-gray-200 hover:border-gray-400 rounded-xl px-4 py-8 text-center transition-colors">
          {busy ? (
            <p className="text-sm text-gray-500">Читаем файл…</p>
          ) : waybill ? (
            <p className="text-sm font-medium text-gray-800">{waybill.name}</p>
          ) : (
            <>
              <p className="text-sm font-semibold text-gray-800">Excel или фото накладной</p>
              <p className="text-xs text-gray-400 mt-1">.xlsx, .csv, jpg, png — нажмите, чтобы выбрать</p>
            </>
          )}
        </button>

        {waybill?.kind === "image" && waybill.dataUrl && (
          <img src={waybill.dataUrl} alt="Накладная" className="w-full max-h-64 object-contain rounded-lg border border-gray-100 bg-gray-50"/>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Поставщик">
            <Select value={supplierId} onChange={setSupplierId} placeholder="Выбрать…"
              options={suppliers.filter(s => s.active).map(s => ({ value: s.id, label: s.name }))}/>
          </Field>
          <Field label="Дата">
            <input className={inputCls} type="date" value={expectedDate} onChange={e => setExpectedDate(e.target.value)}/>
          </Field>
          <Field label="Номер накладной / счёта">
            <input className={inputCls} value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} placeholder="СФ-2024-018"/>
          </Field>
          <label className="flex items-center gap-2 text-sm text-gray-700 pt-6 cursor-pointer">
            <input type="checkbox" checked={putOnStock} onChange={e => setPutOnStock(e.target.checked)}
              className="rounded border-gray-300"/>
            Сразу поставить на склад
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500 font-medium">Что приехало</span>
            <button type="button" onClick={addLine} className="text-xs font-medium text-gray-600 border border-gray-200 rounded px-2.5 py-1 hover:bg-gray-50">+ Позиция</button>
          </div>
          <div className="flex flex-col gap-2">
            {lines.map(l => (
              <div key={l.key} className={`flex flex-col sm:flex-row gap-2 sm:items-center rounded-lg p-2 ${l.productId ? "bg-gray-50" : "bg-amber-50"}`}>
                <Select value={l.productId} onChange={v => patch(l.key, { productId: v })}
                  placeholder={l.name || l.sku ? `Не найдено: ${l.name || l.sku}` : "Материал со склада…"}
                  options={products.map(p => ({ value: p.id, label: `${p.name} · ${p.sku}` }))}
                  className="flex-1 min-w-0"/>
                <input type="number" min={0.1} step="any" value={l.qty}
                  onChange={e => patch(l.key, { qty: +e.target.value || 0 })}
                  className={`w-24 text-center ${inputCls}`}/>
                {lines.length > 1 && (
                  <button type="button" onClick={() => dropLine(l.key)} className="text-gray-400 hover:text-gray-700 text-xl leading-none">×</button>
                )}
              </div>
            ))}
            {lines.length === 0 && (
              <p className="text-xs text-gray-400 py-3">Загрузите файл — или добавьте позиции вручную по фото.</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
