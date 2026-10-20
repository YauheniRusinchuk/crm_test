export type UserRole = "admin" | "manager" | "operator";

export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  department: string;
  phone: string;
  avatar?: string;
  createdAt: string;
  active: boolean;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  minStock: number;
  maxStock: number;
  costPrice: number;
  sellPrice: number;
  supplierId: string;
  location: string;
  photo: string;
  description: string;
  barcode: string;
};

export type Supplier = {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  rating: number;
  totalOrders: number;
  active: boolean;
  createdAt: string;
};

export type ShipmentStatus = "draft" | "dispatched" | "delivered" | "cancelled";
export type DeliveryStatus = "expected" | "received" | "partial" | "cancelled";

export type ShipmentEventType = "created" | "dispatched" | "delivered" | "cancelled" | "tracking_update" | "note";

export type ShipmentEvent = {
  id: string;
  type: ShipmentEventType;
  date: string;
  actorName: string;
  note?: string;
  trackingNumber?: string;
};

export type Shipment = {
  id: string;
  ref: string;
  destination: string;
  carrier: string;
  trackingNumber: string;
  items: { productId: string; qty: number }[];
  status: ShipmentStatus;
  date: string;
  deliveredDate?: string;
  notes: string;
  managerId: string;
  events?: ShipmentEvent[];
};

export type WaybillFile = {
  name: string;
  kind: "image" | "sheet";
  mime: string;
  dataUrl?: string;
};

export type Delivery = {
  id: string;
  ref: string;
  supplierId: string;
  items: { productId: string; qty: number }[];
  status: DeliveryStatus;
  expectedDate: string;
  receivedDate?: string;
  invoiceNumber: string;
  notes: string;
  waybill?: WaybillFile;
};

export type TimelineEventType =
  | "created"
  | "stage_changed"
  | "sample_sent"
  | "sample_approved"
  | "sample_rejected"
  | "payment_received"
  | "cost_material"
  | "cost_labor"
  | "cost_overhead"
  | "material_consumed"
  | "note"
  | "shipped";

export type TimelineEvent = {
  id: string;
  type: TimelineEventType;
  date: string;         // ISO date or datetime
  actorName: string;
  stageFrom?: OrderStage;
  stageTo?: OrderStage;
  amount?: number;      // cost or payment amount
  qty?: number;         // for material_consumed
  unit?: string;
  materialName?: string;
  note?: string;
  sampleVersion?: number;
  sampleFeedback?: string;
};

export type OrderStage =
  | "request" | "approval" | "sample" | "contract"
  | "materials" | "sewing" | "finishing" | "shipping" | "payment";

export type OrderLineItem = {
  id: string;
  name: string;
  article: string;
  fabric: string;
  color: string;
  size?: string;
  qty: number;
  unit: string;
  unitCost: number;
  unitPrice: number;
};

/** Материал со склада, который идёт в пошив партии. */
export type OrderMaterialUse = {
  productId: string;
  qty: number;
};

export type Order = {
  id: string;
  ref: string;
  clientName: string;
  clientContact: string;
  article: string;
  productName: string;
  fabric: string;
  color: string;
  totalQty: number;
  unitCost: number;
  unitPrice: number;
  stage: OrderStage;
  priority: "low" | "medium" | "high";
  createdAt: string;
  dueDate: string;
  notes: string;
  linkedProductIds: string[];
  materialsUsed?: OrderMaterialUse[];
  sampleVersion: number;
  managerId: string;
  lineItems?: OrderLineItem[];
  timeline?: TimelineEvent[];
  advancePayment?: number;
  materialCostDirect?: number;
  laborCostTotal?: number;
  overheadTotal?: number;
  otherCosts?: number;
  paidTotal?: number;
};

export type Page =
  | "dashboard"
  | "orders"
  | "products"
  | "shipments"
  | "deliveries"
  | "ai_orders"
  | "analytics"
  | "suppliers"
  | "employees"
  | "reports";

export type AppState = {
  currentUser: User | null;
  users: User[];
  products: Product[];
  suppliers: Supplier[];
  shipments: Shipment[];
  deliveries: Delivery[];
  orders: Order[];
  companyName: string;
  currency: string;
  extraCategories: string[];
};
