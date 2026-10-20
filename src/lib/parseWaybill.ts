import type { Product } from "../types";

export type ParsedRow = {
  sku: string;
  name: string;
  qty: number;
  raw: string;
};

const SKU_KEYS = ["артикул", "арт", "sku", "код", "штрихкод", "barcode"];
const NAME_KEYS = ["наименование", "название", "товар", "материал", "номенклатура", "name"];
const QTY_KEYS = ["количество", "колво", "qty", "кол", "шт", "метров"];

function norm(s: string) {
  return s.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]/g, "");
}

function parseQty(v: unknown) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const s = String(v ?? "").replace(/\s/g, "").replace(",", ".");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

function splitCsvLine(line: string, sep: string) {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "\"") {
      if (q && line[i + 1] === "\"") { cur += "\""; i++; }
      else q = !q;
    } else if (ch === sep && !q) {
      out.push(cur.trim()); cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function detectSep(text: string) {
  const first = text.split(/\r?\n/).find(l => l.trim()) ?? "";
  const semi = (first.match(/;/g) ?? []).length;
  const comma = (first.match(/,/g) ?? []).length;
  const tab = (first.match(/\t/g) ?? []).length;
  if (tab >= semi && tab >= comma && tab > 0) return "\t";
  return semi >= comma ? ";" : ",";
}

function rowsFromMatrix(matrix: unknown[][]): ParsedRow[] {
  if (!matrix.length) return [];
  const asText = matrix.map(r => r.map(c => String(c ?? "").trim()));
  let headerIdx = 0;
  let skuCol = -1, nameCol = -1, qtyCol = -1;
  const scan = Math.min(12, asText.length);
  let best = -1;
  for (let i = 0; i < scan; i++) {
    const cells = asText[i].map(norm);
    const s = cells.findIndex(c => SKU_KEYS.some(k => c === k || c.includes(k)));
    const n = cells.findIndex(c => NAME_KEYS.some(k => c === k || c.includes(k)));
    const q = cells.findIndex(c => QTY_KEYS.some(k => c === k || (c.startsWith("кол") && c.length <= 12)));
    const score = (s >= 0 ? 2 : 0) + (n >= 0 ? 2 : 0) + (q >= 0 ? 2 : 0);
    if (score > best) {
      best = score; headerIdx = i; skuCol = s; nameCol = n; qtyCol = q;
    }
  }
  if (best < 2) {
    skuCol = 0; nameCol = 1; qtyCol = 2; headerIdx = -1;
  }
  const start = headerIdx >= 0 ? headerIdx + 1 : 0;
  const out: ParsedRow[] = [];
  for (let i = start; i < asText.length; i++) {
    const row = asText[i];
    const sku = skuCol >= 0 ? row[skuCol] ?? "" : "";
    const name = nameCol >= 0 ? row[nameCol] ?? "" : "";
    const qty = qtyCol >= 0 ? parseQty(matrix[i][qtyCol]) : parseQty(row.find((c, idx) => idx !== skuCol && idx !== nameCol && parseQty(c) > 0));
    if (!sku && !name) continue;
    if (qty <= 0) continue;
    out.push({ sku, name, qty, raw: row.filter(Boolean).join(" · ") });
  }
  return out;
}

function parseCsvText(text: string): ParsedRow[] {
  const sep = detectSep(text);
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  return rowsFromMatrix(lines.map(l => splitCsvLine(l, sep)));
}

async function parseXlsx(file: File): Promise<ParsedRow[]> {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return [];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: "" }) as unknown[][];
  return rowsFromMatrix(matrix);
}

export async function parseWaybillSheet(file: File): Promise<ParsedRow[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx") || name.endsWith(".xls") || file.type.includes("spreadsheet") || file.type.includes("excel")) {
    return parseXlsx(file);
  }
  const text = await file.text();
  return parseCsvText(text);
}

export function matchProduct(row: ParsedRow, products: Product[]): Product | undefined {
  const sku = row.sku.trim().toLowerCase();
  if (sku) {
    const bySku = products.find(p => p.sku.toLowerCase() === sku || p.barcode === row.sku.trim());
    if (bySku) return bySku;
  }
  const name = row.name.trim().toLowerCase();
  if (!name) return undefined;
  const exact = products.find(p => p.name.toLowerCase() === name);
  if (exact) return exact;
  if (name.length < 5) return undefined;
  return products.find(p => p.name.toLowerCase().includes(name) || name.includes(p.name.toLowerCase()));
}

export function compressImage(file: File, max = 1280, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error("canvas")); return; }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
    img.src = url;
  });
}

export function isSheetFile(file: File) {
  const n = file.name.toLowerCase();
  return n.endsWith(".xlsx") || n.endsWith(".xls") || n.endsWith(".csv") || n.endsWith(".tsv") || n.endsWith(".txt")
    || file.type.includes("sheet") || file.type.includes("csv") || file.type.includes("excel");
}

export function isImageFile(file: File) {
  return file.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);
}
