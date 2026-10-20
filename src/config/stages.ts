import type { OrderStage } from "../types";

export type StageInfo = {
  key: OrderStage;
  label: string;
  color: string;
  bg: string;
  border: string;
  dot: string;
  hex: string;
};

export const STAGES: StageInfo[] = [
  { key: "request",   label: "Заявка",      color: "text-gray-600",   bg: "bg-gray-100",   border: "border-gray-200",   dot: "bg-gray-400",    hex: "#9CA3AF" },
  { key: "approval",  label: "Согласование", color: "text-blue-700",   bg: "bg-blue-50",    border: "border-blue-200",   dot: "bg-blue-500",    hex: "#3B82F6" },
  { key: "sample",    label: "Образец",     color: "text-amber-700",  bg: "bg-amber-50",   border: "border-amber-200",  dot: "bg-amber-500",   hex: "#F59E0B" },
  { key: "contract",  label: "Договор",     color: "text-gray-700",   bg: "bg-gray-100",   border: "border-gray-300",  dot: "bg-gray-600",    hex: "#374151" },
  { key: "materials", label: "Закупка",     color: "text-orange-700", bg: "bg-orange-50",  border: "border-orange-200", dot: "bg-orange-500",  hex: "#F97316" },
  { key: "sewing",    label: "Пошив",       color: "text-indigo-700", bg: "bg-indigo-50",  border: "border-indigo-200", dot: "bg-indigo-500",  hex: "#6366F1" },
  { key: "finishing", label: "ВТО/Упак.",   color: "text-purple-700", bg: "bg-purple-50",  border: "border-purple-200", dot: "bg-purple-500",  hex: "#A855F7" },
  { key: "shipping",  label: "Отгрузка",    color: "text-cyan-700",   bg: "bg-cyan-50",    border: "border-cyan-200",   dot: "bg-cyan-500",    hex: "#06B6D4" },
  { key: "payment",   label: "Оплачено",    color: "text-emerald-700",bg: "bg-emerald-50", border: "border-emerald-200",dot: "bg-emerald-500", hex: "#10B981" },
];
