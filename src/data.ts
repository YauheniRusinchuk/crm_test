import type { Product, Supplier, Shipment, Delivery, User, AppState, Order, OrderLineItem, TimelineEvent, ShipmentEvent } from "./types";

const DATA_VERSION = "9";

/** Демо-цены заданы в масштабе российских рублей и переводятся в Br. */
const Br = (rub: number) => Math.max(1, Math.round(rub / 30));

const SIZE_GRID = ["42", "44", "46", "48", "50", "52"] as const;

function batchLines(
  name: string,
  article: string,
  fabric: string,
  color: string,
  unitCost: number,
  unitPrice: number,
  qtyBySize: Partial<Record<(typeof SIZE_GRID)[number], number>>,
): OrderLineItem[] {
  return SIZE_GRID.filter(sz => qtyBySize[sz]).map(sz => ({
    id: `li-${article}-${sz}`,
    name,
    article: `${article}-${sz}`,
    fabric,
    color,
    size: sz,
    qty: qtyBySize[sz] ?? 0,
    unit: "шт.",
    unitCost,
    unitPrice,
  }));
}


export const seedUsers: User[] = [
  {
    id: "u1", name: "Михаил Орлов", email: "admin@atelyehq.by", password: "admin123",
    role: "admin", department: "Управление", phone: "+375 29 111-22-01",
    createdAt: "2023-01-15", active: true,
  },
  {
    id: "u2", name: "Анна Смирнова", email: "manager@atelyehq.by", password: "pass123",
    role: "manager", department: "Закупки", phone: "+375 29 111-22-02",
    createdAt: "2023-03-20", active: true,
  },
  {
    id: "u3", name: "Дмитрий Козлов", email: "operator@atelyehq.by", password: "pass123",
    role: "operator", department: "Склад", phone: "+375 33 111-22-03",
    createdAt: "2023-06-11", active: true,
  },
  {
    id: "u4", name: "Елена Попова", email: "elena@atelyehq.by", password: "pass123",
    role: "operator", department: "Производство", phone: "+375 44 111-22-04",
    createdAt: "2024-01-05", active: true,
  },
  {
    id: "u5", name: "Иван Новиков", email: "ivan@atelyehq.by", password: "pass123",
    role: "manager", department: "Продажи", phone: "+375 25 111-22-05",
    createdAt: "2024-02-18", active: false,
  },
];

export const seedSuppliers: Supplier[] = [
  {
    id: "sup1", name: "ТекстильОпт Беларусь", contact: "Марина Власова", email: "m.vlasova@textilopt.by",
    phone: "+375 17 310-20-30", address: "г. Минск, ул. Кальварийская, 42",
    country: "Беларусь", rating: 5, totalOrders: 58, active: true, createdAt: "2022-03-10",
  },
  {
    id: "sup2", name: "ШёлкИмпорт СЭЗ", contact: "Ли Вэй", email: "li.wei@silktrade.by",
    phone: "+375 162 52-40-60", address: "г. Брест, СЭЗ «Брест», ул. Складская, 8",
    country: "Китай", rating: 4, totalOrders: 34, active: true, createdAt: "2022-07-15",
  },
  {
    id: "sup3", name: "ФурнитураБай", contact: "Игорь Белкин", email: "i.belkin@furniby.by",
    phone: "+375 232 22-50-80", address: "г. Гомель, пр. Ленина, 17",
    country: "Беларусь", rating: 4, totalOrders: 41, active: true, createdAt: "2022-11-05",
  },
  {
    id: "sup4", name: "Оршанский льнокомбинат", contact: "Ольга Нечаева", email: "o.nechaeva@linen.by",
    phone: "+375 216 24-60-90", address: "г. Орша, ул. Льнозаводская, 5",
    country: "Беларусь", rating: 5, totalOrders: 22, active: true, createdAt: "2023-04-18",
  },
];

export const seedProducts: Product[] = [
  // ─── Ткани ──────────────────────────────────────────────────────────────────
  {
    id: "p1", sku: "TKN-001", name: "Шёлк натуральный белый", category: "Ткани",
    unit: "м", stock: 85, minStock: 30, maxStock: 300,
    costPrice: Br(1800), sellPrice: Br(3200), supplierId: "sup2", location: "А1-01",
    barcode: "4607178250011",
    photo: "https://images.unsplash.com/photo-1612744192242-35cd7a7d35e6?w=400&h=400&fit=crop&auto=format",
    description: "Натуральный шёлк 100%, ширина 140 см, плотность 14 мм, белый. Идеален для вечерних платьев и блуз.",
  },
  {
    id: "p2", sku: "TKN-002", name: "Хлопок плотный чёрный", category: "Ткани",
    unit: "м", stock: 240, minStock: 100, maxStock: 500,
    costPrice: Br(280), sellPrice: Br(550), supplierId: "sup1", location: "А1-02",
    barcode: "4607178250022",
    photo: "https://images.unsplash.com/photo-1627052045672-be78a58fcd37?w=400&h=400&fit=crop&auto=format",
    description: "Хлопок 100%, ширина 150 см, плотность 220 г/м², чёрный. Подходит для брюк, пиджаков и повседневных платьев.",
  },
  {
    id: "p3", sku: "TKN-003", name: "Шерсть костюмная серая", category: "Ткани",
    unit: "м", stock: 62, minStock: 50, maxStock: 200,
    costPrice: Br(1200), sellPrice: Br(2100), supplierId: "sup1", location: "А1-03",
    barcode: "4607178250033",
    photo: "https://images.unsplash.com/photo-1527167598984-8802d8028eea?w=400&h=400&fit=crop&auto=format",
    description: "Шерсть 80% / полиэстер 20%, ширина 150 см, серый меланж. Костюмная ткань для жакетов и пальто.",
  },
  {
    id: "p4", sku: "TKN-004", name: "Шифон воздушный бежевый", category: "Ткани",
    unit: "м", stock: 28, minStock: 30, maxStock: 200,
    costPrice: Br(380), sellPrice: Br(750), supplierId: "sup2", location: "А1-04",
    barcode: "4607178250044",
    photo: "https://images.unsplash.com/photo-1608841802877-d37c913623e2?w=400&h=400&fit=crop&auto=format",
    description: "Полиэстер 100%, ширина 150 см, бежевый. Лёгкий воздушный шифон для летних платьев и сарафанов.",
  },
  {
    id: "p5", sku: "TKN-005", name: "Кружево гипюр белое", category: "Ткани",
    unit: "м", stock: 44, minStock: 20, maxStock: 150,
    costPrice: Br(650), sellPrice: Br(1400), supplierId: "sup2", location: "А1-05",
    barcode: "4607178250055",
    photo: "https://images.unsplash.com/photo-1634225234360-7c921a9d2400?w=400&h=400&fit=crop&auto=format",
    description: "Гипюр цветочный 100% полиэстер, ширина 130 см, белый. Используется для свадебных и вечерних платьев.",
  },
  {
    id: "p6", sku: "TKN-006", name: "Атлас нарядный золотистый", category: "Ткани",
    unit: "м", stock: 22, minStock: 30, maxStock: 150,
    costPrice: Br(520), sellPrice: Br(980), supplierId: "sup2", location: "А1-06",
    barcode: "4607178250066",
    photo: "https://images.unsplash.com/photo-1706192048397-71ce1148d24f?w=400&h=400&fit=crop&auto=format",
    description: "Атлас stretch 95% полиэстер / 5% эластан, ширина 150 см, золотистый. Для вечерних платьев.",
  },
  {
    id: "p7", sku: "TKN-007", name: "Джинсовая ткань тёмно-синяя", category: "Ткани",
    unit: "м", stock: 130, minStock: 50, maxStock: 300,
    costPrice: Br(320), sellPrice: Br(620), supplierId: "sup1", location: "А1-07",
    barcode: "4607178250077",
    photo: "https://images.unsplash.com/photo-1612654516785-0e1a96be21d1?w=400&h=400&fit=crop&auto=format",
    description: "Деним 98% хлопок / 2% эластан, ширина 145 см, 320 г/м². Плотная джинсовая ткань для юбок и жакетов.",
  },
  {
    id: "p8", sku: "TKN-008", name: "Трикотаж вискозный розовый", category: "Ткани",
    unit: "м", stock: 17, minStock: 20, maxStock: 150,
    costPrice: Br(290), sellPrice: Br(580), supplierId: "sup4", location: "А1-08",
    barcode: "4607178250088",
    photo: "https://images.unsplash.com/photo-1558568368-dc03d41f78df?w=400&h=400&fit=crop&auto=format",
    description: "Трикотаж вискоза 65% / нейлон 30% / эластан 5%, ширина 160 см, нежно-розовый. Мягкий, тянется.",
  },
  // ─── Нитки ──────────────────────────────────────────────────────────────────
  {
    id: "p9", sku: "NTK-001", name: "Нитки швейные 1000м (ассорти)", category: "Нитки",
    unit: "шт.", stock: 380, minStock: 100, maxStock: 800,
    costPrice: Br(95), sellPrice: Br(160), supplierId: "sup3", location: "Б1-01",
    barcode: "4607178250099",
    photo: "https://images.unsplash.com/photo-1542044801-30d3e45ae49a?w=400&h=400&fit=crop&auto=format",
    description: "Полиэстер 100%, катушка 1000 м. Универсальные швейные нитки, 40 цветов в ассортименте.",
  },
  {
    id: "p10", sku: "NTK-002", name: "Нитки оверлочные (конус 2500м)", category: "Нитки",
    unit: "шт.", stock: 95, minStock: 40, maxStock: 200,
    costPrice: Br(180), sellPrice: Br(340), supplierId: "sup3", location: "Б1-02",
    barcode: "4607178250100",
    photo: "https://images.unsplash.com/photo-1622164187693-91da7b2cbb44?w=400&h=400&fit=crop&auto=format",
    description: "Полиэстер 100%, конус 2500 м. Нитки для оверлока и распошивальной машины.",
  },
  {
    id: "p11", sku: "NTK-003", name: "Нитки шёлковые цветные", category: "Нитки",
    unit: "шт.", stock: 210, minStock: 60, maxStock: 500,
    costPrice: Br(120), sellPrice: Br(220), supplierId: "sup3", location: "Б1-03",
    barcode: "4607178250111",
    photo: "https://images.unsplash.com/photo-1512909315288-c1bcb1ebb9da?w=400&h=400&fit=crop&auto=format",
    description: "Вискоза/шёлк, катушка 500 м. Для вышивки и декоративной строчки, 60+ цветов.",
  },
  {
    id: "p12", sku: "NTK-004", name: "Нитки металлик (золото/серебро)", category: "Нитки",
    unit: "шт.", stock: 48, minStock: 20, maxStock: 150,
    costPrice: Br(85), sellPrice: Br(160), supplierId: "sup3", location: "Б1-04",
    barcode: "4607178250122",
    photo: "https://images.unsplash.com/photo-1613076321656-23dcdd3aea92?w=400&h=400&fit=crop&auto=format",
    description: "Металлизированные нитки для вышивки, катушка 200 м, золото и серебро в ассортименте.",
  },
  // ─── Фурнитура ──────────────────────────────────────────────────────────────
  {
    id: "p13", sku: "FRN-001", name: "Молния потайная 50 см (уп. 50 шт)", category: "Фурнитура",
    unit: "уп.", stock: 32, minStock: 15, maxStock: 80,
    costPrice: Br(1200), sellPrice: Br(2400), supplierId: "sup3", location: "В1-01",
    barcode: "4607178250133",
    photo: "https://images.unsplash.com/photo-1531376653594-e9bcf0f0c65b?w=400&h=400&fit=crop&auto=format",
    description: "Молния-невидимка 50 см, полиэстер, разные цвета. Для платьев и юбок, упаковка 50 штук.",
  },
  {
    id: "p14", sku: "FRN-002", name: "Молния металлическая YKK 20 см", category: "Фурнитура",
    unit: "шт.", stock: 180, minStock: 60, maxStock: 400,
    costPrice: Br(85), sellPrice: Br(180), supplierId: "sup3", location: "В1-02",
    barcode: "4607178250144",
    photo: "https://images.unsplash.com/photo-1531376653594-e9bcf0f0c65b?w=400&h=400&fit=crop&auto=format",
    description: "YKK металлическая молния 20 см, латунные зубья. Для джинсов и джинсовых юбок.",
  },
  {
    id: "p15", sku: "FRN-003", name: "Пуговицы перламутровые (уп. 100 шт)", category: "Фурнитура",
    unit: "уп.", stock: 65, minStock: 20, maxStock: 150,
    costPrice: Br(380), sellPrice: Br(780), supplierId: "sup3", location: "В1-03",
    barcode: "4607178250155",
    photo: "https://images.unsplash.com/photo-1613555612473-90cf723dfb60?w=400&h=400&fit=crop&auto=format",
    description: "Пуговицы перламутровые 4-прокольные, d=12 мм, белый/молочный/бежевый, 100 шт/уп.",
  },
  {
    id: "p16", sku: "FRN-004", name: "Пуговицы декоративные металл", category: "Фурнитура",
    unit: "шт.", stock: 520, minStock: 200, maxStock: 1000,
    costPrice: Br(28), sellPrice: Br(60), supplierId: "sup3", location: "В1-04",
    barcode: "4607178250166",
    photo: "https://images.unsplash.com/photo-1762960137224-8b1eab363075?w=400&h=400&fit=crop&auto=format",
    description: "Пуговицы металлические d=18 мм, золото/серебро/бронза. Для пальто, пиджаков и жакетов.",
  },
  {
    id: "p17", sku: "FRN-005", name: "Крючки платьевые (уп. 50 пар)", category: "Фурнитура",
    unit: "уп.", stock: 12, minStock: 15, maxStock: 80,
    costPrice: Br(290), sellPrice: Br(580), supplierId: "sup3", location: "В1-05",
    barcode: "4607178250177",
    photo: "https://images.unsplash.com/photo-1578353022142-09264fd64295?w=400&h=400&fit=crop&auto=format",
    description: "Крючки и петли для платьев, блуз и корсетов, чёрные и белые, 50 пар в упаковке.",
  },
  {
    id: "p18", sku: "FRN-006", name: "Резинка плательная 4 см (рул. 25м)", category: "Фурнитура",
    unit: "рул.", stock: 40, minStock: 15, maxStock: 100,
    costPrice: Br(380), sellPrice: Br(750), supplierId: "sup4", location: "В1-06",
    barcode: "4607178250188",
    photo: "https://images.unsplash.com/photo-1594848328162-90258f635e2e?w=400&h=400&fit=crop&auto=format",
    description: "Резинка тканая 4 см, нейлон + латекс, рулон 25 м. Для поясов юбок и платьев.",
  },
  {
    id: "p19", sku: "FRN-007", name: "Тесьма декоративная золото (рул. 10м)", category: "Фурнитура",
    unit: "рул.", stock: 22, minStock: 10, maxStock: 60,
    costPrice: Br(450), sellPrice: Br(900), supplierId: "sup4", location: "В1-07",
    barcode: "4607178250199",
    photo: "https://images.unsplash.com/photo-1660733100685-35e7b5bcd182?w=400&h=400&fit=crop&auto=format",
    description: "Тесьма декоративная 15 мм, металлизированная, золото, рулон 10 м. Для отделки вечерних платьев.",
  },
  // ─── Подкладка ──────────────────────────────────────────────────────────────
  {
    id: "p20", sku: "PDK-001", name: "Подкладка вискозная чёрная", category: "Подкладка",
    unit: "м", stock: 140, minStock: 50, maxStock: 300,
    costPrice: Br(250), sellPrice: Br(480), supplierId: "sup1", location: "Г1-01",
    barcode: "4607178250200",
    photo: "https://images.unsplash.com/photo-1627012898015-aa708e5c53ee?w=400&h=400&fit=crop&auto=format",
    description: "Подкладочная ткань вискоза 100%, ширина 145 см, чёрная. Мягкая, хорошо скользит.",
  },
  {
    id: "p21", sku: "PDK-002", name: "Подкладка атласная бежевая", category: "Подкладка",
    unit: "м", stock: 78, minStock: 40, maxStock: 200,
    costPrice: Br(380), sellPrice: Br(720), supplierId: "sup1", location: "Г1-02",
    barcode: "4607178250211",
    photo: "https://images.unsplash.com/photo-1558568368-dc03d41f78df?w=400&h=400&fit=crop&auto=format",
    description: "Подкладочная ткань атласная 100% полиэстер, ширина 150 см, бежевый/телесный.",
  },
  {
    id: "p22", sku: "PDK-003", name: "Подкладка жаккардовая цветная", category: "Подкладка",
    unit: "м", stock: 18, minStock: 25, maxStock: 120,
    costPrice: Br(580), sellPrice: Br(1100), supplierId: "sup2", location: "Г1-03",
    barcode: "4607178250222",
    photo: "https://images.unsplash.com/photo-1525169087805-031a4da0623c?w=400&h=400&fit=crop&auto=format",
    description: "Жаккардовая подкладка с флоральным принтом, ширина 140 см. Декоративная отделка для жакетов.",
  },
  // ─── Инструменты ─────────────────────────────────────────────────────────────
  {
    id: "p23", sku: "INS-001", name: "Дублерин клеевой средний", category: "Инструменты",
    unit: "м", stock: 95, minStock: 30, maxStock: 200,
    costPrice: Br(120), sellPrice: Br(250), supplierId: "sup4", location: "Д1-01",
    barcode: "4607178250233",
    photo: "https://images.unsplash.com/photo-1706192048397-71ce1148d24f?w=400&h=400&fit=crop&auto=format",
    description: "Дублерин клеевой средней жёсткости, ширина 90 см, белый. Для придания формы воротникам и манжетам.",
  },
  {
    id: "p24", sku: "INS-002", name: "Флизелин нетканый белый", category: "Инструменты",
    unit: "м", stock: 60, minStock: 25, maxStock: 150,
    costPrice: Br(80), sellPrice: Br(170), supplierId: "sup4", location: "Д1-02",
    barcode: "4607178250244",
    photo: "https://images.unsplash.com/photo-1612654516785-0e1a96be21d1?w=400&h=400&fit=crop&auto=format",
    description: "Флизелин мягкий, ширина 90 см, белый, плотность 40 г/м². Для укрепления деталей изделий.",
  },
  {
    id: "p25", sku: "INS-003", name: "Ножницы портновские 26 см", category: "Инструменты",
    unit: "шт.", stock: 12, minStock: 5, maxStock: 30,
    costPrice: Br(1200), sellPrice: Br(2200), supplierId: "sup4", location: "Д1-03",
    barcode: "4607178250255",
    photo: "https://images.unsplash.com/photo-1668853060178-2d53667b7345?w=400&h=400&fit=crop&auto=format",
    description: "Портновские ножницы 26 см, нержавеющая сталь, эргономичные ручки. Для раскроя тканей.",
  },
  // ─── Готовые изделия ────────────────────────────────────────────────────────
  {
    id: "p26", sku: "GIZ-001", name: "Платье вечернее (женское)", category: "Готовые изделия",
    unit: "шт.", stock: 8, minStock: 5, maxStock: 50,
    costPrice: Br(3800), sellPrice: Br(12000), supplierId: "sup1", location: "Е1-01",
    barcode: "4607178250266",
    photo: "https://images.unsplash.com/photo-1765870974078-6d38fc3d30dc?w=400&h=400&fit=crop&auto=format",
    description: "Вечернее платье собственного производства. Шёлк/атлас, размеры 42-52. Ручная отделка.",
  },
  {
    id: "p27", sku: "GIZ-002", name: "Платье повседневное хлопок", category: "Готовые изделия",
    unit: "шт.", stock: 24, minStock: 10, maxStock: 80,
    costPrice: Br(1200), sellPrice: Br(4500), supplierId: "sup1", location: "Е1-02",
    barcode: "4607178250277",
    photo: "https://images.unsplash.com/photo-1592295351022-4e21fa816f55?w=400&h=400&fit=crop&auto=format",
    description: "Летнее платье из натурального хлопка, свободного кроя. Размеры 42-54, цвета в ассортименте.",
  },
  {
    id: "p28", sku: "GIZ-003", name: "Жакет женский шерсть", category: "Готовые изделия",
    unit: "шт.", stock: 6, minStock: 5, maxStock: 40,
    costPrice: Br(2800), sellPrice: Br(9500), supplierId: "sup1", location: "Е1-03",
    barcode: "4607178250288",
    photo: "https://images.unsplash.com/photo-1700065404033-da12489d9738?w=400&h=400&fit=crop&auto=format",
    description: "Жакет женский из костюмной шерсти, приталенный крой. Размеры 42-50, серый/бежевый/чёрный.",
  },
];

// ─── Shipment event helper ────────────────────────────────────────────────────
const se = (overrides: Omit<ShipmentEvent, "id">): ShipmentEvent => ({
  id: `se${Math.random().toString(36).slice(2, 9)}`,
  ...overrides,
});

// ─── Seed shipment events ─────────────────────────────────────────────────────
const se_s1: ShipmentEvent[] = [
  se({ type: "created",          date: "2024-07-10", actorName: "Анна Смирнова",    note: "Отгрузка сформирована по заказу ЗКЗ-2024-001. Плановая поставка по договору №12-А." }),
  se({ type: "dispatched",       date: "2024-07-10", actorName: "Дмитрий Козлов",   note: "Передано CDEK. Посылка застрахована на 12 000 Br.", trackingNumber: "CDEK-8847221" }),
  se({ type: "tracking_update",  date: "2024-07-11", actorName: "CDEK (авто)",      note: "Посылка принята на склад отправления. Минск, ул. Кальварийская." }),
  se({ type: "tracking_update",  date: "2024-07-12", actorName: "CDEK (авто)",      note: "Посылка передана в доставку. Курьер: Коваль А.П." }),
  se({ type: "delivered",        date: "2024-07-13", actorName: "Анна Смирнова",    note: "Доставка подтверждена клиентом. Виктория Коваль расписалась в получении." }),
];

const se_s2: ShipmentEvent[] = [
  se({ type: "created",          date: "2024-07-18", actorName: "Анна Смирнова",    note: "Срочная отгрузка по заказу ЗКЗ-2024-002. Приоритет А." }),
  se({ type: "dispatched",       date: "2024-07-18", actorName: "Дмитрий Козлов",   note: "Передано Автолайт Экспресс. Доставка 18-20.07.", trackingNumber: "AL-5534981" }),
  se({ type: "tracking_update",  date: "2024-07-19", actorName: "Автолайт Экспресс",    note: "Груз в терминале Гродно. Сортировка завершена." }),
];

const se_s3: ShipmentEvent[] = [
  se({ type: "created",          date: "2024-07-22", actorName: "Михаил Орлов",     note: "Черновик создан. Ожидает подтверждения от клиента." }),
];

const se_s4: ShipmentEvent[] = [
  se({ type: "created",          date: "2024-07-20", actorName: "Анна Смирнова",    note: "Отгрузка по заказу ЗКЗ-2024-005. Доставка до двери." }),
  se({ type: "dispatched",       date: "2024-07-20", actorName: "Дмитрий Козлов",   note: "Передано CDEK. Опция «до двери» подключена.", trackingNumber: "CDEK-9912743" }),
  se({ type: "tracking_update",  date: "2024-07-21", actorName: "CDEK (авто)",      note: "Посылка принята в Минске. Транзит Брест ~1 день." }),
  se({ type: "note",             date: "2024-07-22", actorName: "Мария Петрович",     note: "Клиент уточнил: доставить с 10:00 до 14:00 в рабочие дни." }),
];

const se_s5: ShipmentEvent[] = [
  se({ type: "created",          date: "2024-07-05", actorName: "Анна Смирнова",    note: "Плановая отгрузка в Оршу." }),
  se({ type: "dispatched",       date: "2024-07-05", actorName: "Дмитрий Козлов",   note: "Передано Автолайт Экспресс. Посылка с объявленной ценностью.", trackingNumber: "AL-6621054" }),
  se({ type: "tracking_update",  date: "2024-07-06", actorName: "Автолайт Экспресс",    note: "Груз на транзитном складе. Передача в оршанский филиал." }),
  se({ type: "delivered",        date: "2024-07-08", actorName: "Анна Смирнова",    note: "Подтверждено получение. Ателье «Силуэт» приняло без претензий." }),
];

const se_s6: ShipmentEvent[] = [
  se({ type: "created",          date: "2024-06-28", actorName: "Анна Смирнова",    note: "Отгрузка в Могилёв." }),
  se({ type: "dispatched",       date: "2024-06-28", actorName: "Дмитрий Козлов",   note: "Передано DPD.", trackingNumber: "DPD-3345612" }),
  se({ type: "tracking_update",  date: "2024-06-29", actorName: "DPD (авто)",       note: "Принято на склад Минск. Отправлено попутным рейсом." }),
  se({ type: "tracking_update",  date: "2024-07-01", actorName: "DPD (авто)",       note: "Прибыло в терминал Могилёв." }),
  se({ type: "delivered",        date: "2024-07-02", actorName: "Михаил Орлов",     note: "Доставлено. Клиент принял, претензий нет." }),
];

export const seedShipments: Shipment[] = [
  { id: "s1",  ref: "ОТГ-2024-001", destination: "Минск, Бутик «Элегия»",              carrier: "CDEK",          trackingNumber: "CDEK-8847221", items: [{ productId: "p26", qty: 5  }, { productId: "p27", qty: 10 }], status: "delivered",  date: "2024-07-10", deliveredDate: "2024-07-13", notes: "Плановая поставка по договору №12-А", managerId: "u2", events: se_s1 },
  { id: "s2",  ref: "ОТГ-2024-002", destination: "Гродно, Шоу-рум «Нёман»",            carrier: "Автолайт Экспресс", trackingNumber: "AL-5534981",   items: [{ productId: "p28", qty: 4  }, { productId: "p26", qty: 3  }], status: "dispatched", date: "2024-07-18", notes: "Срочная отгрузка",                        managerId: "u2", events: se_s2 },
  { id: "s3",  ref: "ОТГ-2024-003", destination: "Гомель, ТЦ «Секрет»",            carrier: "Белпочта",   trackingNumber: "",              items: [{ productId: "p27", qty: 6  }],                                 status: "draft",      date: "2024-07-22", notes: "",                                          managerId: "u1", events: se_s3 },
  { id: "s4",  ref: "ОТГ-2024-004", destination: "Брест, Бутик «La Belle»",          carrier: "CDEK",          trackingNumber: "CDEK-9912743", items: [{ productId: "p26", qty: 8  }, { productId: "p27", qty: 15 }], status: "dispatched", date: "2024-07-20", notes: "Доставка до двери",                       managerId: "u2", events: se_s4 },
  { id: "s5",  ref: "ОТГ-2024-005", destination: "Орша, Ателье «Силуэт»",     carrier: "Автолайт Экспресс", trackingNumber: "AL-6621054",   items: [{ productId: "p28", qty: 3  }, { productId: "p27", qty: 8  }], status: "delivered",  date: "2024-07-05", deliveredDate: "2024-07-08", notes: "",            managerId: "u2", events: se_s5 },
  { id: "s6",  ref: "ОТГ-2024-006", destination: "Могилёв, Магазин «Шык»",       carrier: "DPD",           trackingNumber: "DPD-3345612",  items: [{ productId: "p27", qty: 12 }, { productId: "p26", qty: 2  }], status: "delivered",  date: "2024-06-28", deliveredDate: "2024-07-02", notes: "",            managerId: "u2" },
  { id: "s7",  ref: "ОТГ-2024-007", destination: "Барановичи, Бутик «Гламур»",                 carrier: "CDEK",          trackingNumber: "CDEK-7721003", items: [{ productId: "p26", qty: 4  }, { productId: "p28", qty: 2  }], status: "delivered",  date: "2024-06-15", deliveredDate: "2024-06-20", notes: "",            managerId: "u1" },
  { id: "s8",  ref: "ОТГ-2024-008", destination: "Минск, ТЦ «Galleria»",           carrier: "Европочта",       trackingNumber: "EP-1198745",   items: [{ productId: "p27", qty: 20 }],                                 status: "delivered",  date: "2024-06-10", deliveredDate: "2024-06-14", notes: "",            managerId: "u2" },
  { id: "s9",  ref: "ОТГ-2024-009", destination: "Пинск, Шоу-рум «Вясна»",              carrier: "Автолайт Экспресс", trackingNumber: "AL-7743291",   items: [{ productId: "p28", qty: 5  }, { productId: "p26", qty: 3  }], status: "dispatched", date: "2024-07-21", notes: "Хрупкое, осторожно",                     managerId: "u2" },
  { id: "s10", ref: "ОТГ-2024-010", destination: "Витебск, Бутик «Elegante»",            carrier: "Белпочта",   trackingNumber: "",              items: [{ productId: "p27", qty: 5  }],                                 status: "draft",      date: "2024-07-23", notes: "",                                          managerId: "u1" },
  { id: "s11", ref: "ОТГ-2024-011", destination: "Бобруйск, Магазин «Стыль»",  carrier: "CDEK",          trackingNumber: "CDEK-6634512", items: [{ productId: "p27", qty: 18 }, { productId: "p26", qty: 4  }], status: "delivered",  date: "2024-05-30", deliveredDate: "2024-06-05", notes: "",            managerId: "u2" },
  { id: "s12", ref: "ОТГ-2024-012", destination: "Лида, Ателье «Силуэт»",               carrier: "DPD",           trackingNumber: "DPD-4456123",  items: [{ productId: "p28", qty: 3  }, { productId: "p27", qty: 6  }], status: "delivered",  date: "2024-05-22", deliveredDate: "2024-05-28", notes: "",            managerId: "u2" },
  { id: "s13", ref: "ОТГ-2024-013", destination: "Молодечно, Шоу-рум «Вясна»",          carrier: "Автолайт Экспресс", trackingNumber: "AL-8812674",   items: [{ productId: "p26", qty: 6  }, { productId: "p27", qty: 10 }], status: "dispatched", date: "2024-07-19", notes: "",                                          managerId: "u1" },
  { id: "s14", ref: "ОТГ-2024-014", destination: "Солигорск, Бутик «Mon Amour»",           carrier: "CDEK",          trackingNumber: "CDEK-5523987", items: [{ productId: "p27", qty: 8  }],                                 status: "cancelled",  date: "2024-07-08", notes: "Клиент отменил заказ",                    managerId: "u2" },
  { id: "s15", ref: "ОТГ-2024-015", destination: "Полоцк, Шоу-рум «Люкс»",            carrier: "Белпочта",   trackingNumber: "BP-9934521",   items: [{ productId: "p28", qty: 4  }, { productId: "p26", qty: 2  }], status: "delivered",  date: "2024-05-14", deliveredDate: "2024-05-21", notes: "",            managerId: "u2" },
  { id: "s16", ref: "ОТГ-2024-016", destination: "Жлобин, ТЦ «Центр»",        carrier: "CDEK",          trackingNumber: "CDEK-4412876", items: [{ productId: "p26", qty: 3  }, { productId: "p28", qty: 2  }], status: "dispatched", date: "2024-07-17", notes: "Страховка включена",                      managerId: "u1" },
  { id: "s17", ref: "ОТГ-2024-017", destination: "Новополоцк, Бутик «Стыль»",  carrier: "DHL",           trackingNumber: "DHL-7823410",  items: [{ productId: "p27", qty: 15 }, { productId: "p26", qty: 5  }], status: "delivered",  date: "2024-04-25", deliveredDate: "2024-05-03", notes: "",            managerId: "u2" },
  { id: "s18", ref: "ОТГ-2024-018", destination: "Слуцк, Ателье «Шарм»",               carrier: "Европочта",        trackingNumber: "EP-2234891",   items: [{ productId: "p27", qty: 8  }],                                 status: "delivered",  date: "2024-04-18", deliveredDate: "2024-04-23", notes: "",            managerId: "u2" },
  { id: "s19", ref: "ОТГ-2024-019", destination: "Кобрин, Магазин «Стыль»",            carrier: "Автолайт Экспресс", trackingNumber: "AL-9921345",   items: [{ productId: "p28", qty: 3  }, { productId: "p27", qty: 5  }], status: "delivered",  date: "2024-04-10", deliveredDate: "2024-04-16", notes: "",            managerId: "u1" },
  { id: "s20", ref: "ОТГ-2024-020", destination: "Борисов, Бутик «Северная Мода»",  carrier: "Белпочта",   trackingNumber: "BP-5543219",   items: [{ productId: "p26", qty: 4  }, { productId: "p27", qty: 6  }], status: "delivered",  date: "2024-03-28", deliveredDate: "2024-04-06", notes: "",            managerId: "u2" },
  { id: "s21", ref: "ОТГ-2024-021", destination: "Речица, ТЦ «Рэчыца»",              carrier: "DPD",           trackingNumber: "DPD-6612345",  items: [{ productId: "p28", qty: 5  }, { productId: "p27", qty: 10 }], status: "delivered",  date: "2024-03-15", deliveredDate: "2024-03-22", notes: "",            managerId: "u2" },
  { id: "s22", ref: "ОТГ-2024-022", destination: "Светлогорск, Бутик «Fashion»", carrier: "DHL",           trackingNumber: "DHL-3345678",  items: [{ productId: "p26", qty: 6  }],                                 status: "dispatched", date: "2024-07-16", notes: "",                                          managerId: "u1" },
  { id: "s23", ref: "ОТГ-2024-023", destination: "Гродно, Шоу-рум «Riviera»",            carrier: "CDEK",          trackingNumber: "CDEK-3301985", items: [{ productId: "p27", qty: 25 }, { productId: "p26", qty: 3  }], status: "delivered",  date: "2024-03-05", deliveredDate: "2024-03-10", notes: "",            managerId: "u2" },
  { id: "s24", ref: "ОТГ-2024-024", destination: "Мозырь, Бутик «Палессе»",    carrier: "Автолайт Экспресс", trackingNumber: "AL-1123456",   items: [{ productId: "p28", qty: 4  }],                                 status: "draft",      date: "2024-07-24", notes: "Требуется подтверждение",                managerId: "u1" },
  { id: "s25", ref: "ОТГ-2024-025", destination: "Калинковичи, Магазин «Мода»",      carrier: "DPD",           trackingNumber: "DPD-7789023",  items: [{ productId: "p27", qty: 12 }, { productId: "p26", qty: 2  }], status: "cancelled",  date: "2024-06-01", notes: "Технический сбой",                        managerId: "u2" },
];

export const seedDeliveries: Delivery[] = [
  { id: "d1",  ref: "ПОС-2024-001", supplierId: "sup1", items: [{ productId: "p1",  qty: 50  }, { productId: "p2",  qty: 150 }], status: "received", expectedDate: "2024-07-05", receivedDate: "2024-07-06", invoiceNumber: "СФ-2024-778", notes: "Принято без замечаний" },
  { id: "d2",  ref: "ПОС-2024-002", supplierId: "sup2", items: [{ productId: "p4",  qty: 60  }],                                  status: "partial",  expectedDate: "2024-07-15", invoiceNumber: "СФ-2024-819", notes: "Получено 30 из 60 м, остаток ожидается" },
  { id: "d3",  ref: "ПОС-2024-003", supplierId: "sup3", items: [{ productId: "p13", qty: 10  }, { productId: "p15", qty: 20  }], status: "expected", expectedDate: "2024-07-25", invoiceNumber: "СФ-2024-852", notes: "" },
  { id: "d4",  ref: "ПОС-2024-004", supplierId: "sup1", items: [{ productId: "p20", qty: 80  }, { productId: "p21", qty: 40  }], status: "expected", expectedDate: "2024-07-28", invoiceNumber: "СФ-2024-860", notes: "" },
  { id: "d5",  ref: "ПОС-2024-005", supplierId: "sup2", items: [{ productId: "p5",  qty: 30  }, { productId: "p6",  qty: 40  }], status: "received", expectedDate: "2024-06-20", receivedDate: "2024-06-21", invoiceNumber: "СФ-2024-741", notes: "" },
  { id: "d6",  ref: "ПОС-2024-006", supplierId: "sup3", items: [{ productId: "p9",  qty: 200 }, { productId: "p10", qty: 60  }], status: "received", expectedDate: "2024-06-10", receivedDate: "2024-06-12", invoiceNumber: "СФ-2024-703", notes: "Принято с актом" },
  { id: "d7",  ref: "ПОС-2024-007", supplierId: "sup3", items: [{ productId: "p11", qty: 100 }, { productId: "p12", qty: 80  }], status: "received", expectedDate: "2024-06-05", receivedDate: "2024-06-05", invoiceNumber: "СФ-2024-681", notes: "" },
  { id: "d8",  ref: "ПОС-2024-008", supplierId: "sup4", items: [{ productId: "p23", qty: 50  }, { productId: "p24", qty: 40  }], status: "expected", expectedDate: "2024-08-02", invoiceNumber: "СФ-2024-891", notes: "Внеплановая закупка" },
  { id: "d9",  ref: "ПОС-2024-009", supplierId: "sup2", items: [{ productId: "p1",  qty: 30  }, { productId: "p5",  qty: 20  }], status: "received", expectedDate: "2024-05-28", receivedDate: "2024-05-30", invoiceNumber: "СФ-2024-654", notes: "" },
  { id: "d10", ref: "ПОС-2024-010", supplierId: "sup3", items: [{ productId: "p16", qty: 300 }, { productId: "p17", qty: 20  }], status: "received", expectedDate: "2024-05-15", receivedDate: "2024-05-16", invoiceNumber: "СФ-2024-622", notes: "" },
  { id: "d11", ref: "ПОС-2024-011", supplierId: "sup1", items: [{ productId: "p7",  qty: 80  }, { productId: "p3",  qty: 30  }], status: "received", expectedDate: "2024-05-02", receivedDate: "2024-05-04", invoiceNumber: "СФ-2024-598", notes: "" },
  { id: "d12", ref: "ПОС-2024-012", supplierId: "sup2", items: [{ productId: "p8",  qty: 50  }, { productId: "p4",  qty: 50  }], status: "expected", expectedDate: "2024-08-05", invoiceNumber: "СФ-2024-902", notes: "Ожидается импортная поставка" },
  { id: "d13", ref: "ПОС-2024-013", supplierId: "sup4", items: [{ productId: "p18", qty: 20  }, { productId: "p19", qty: 15  }], status: "received", expectedDate: "2024-04-20", receivedDate: "2024-04-22", invoiceNumber: "СФ-2024-561", notes: "" },
  { id: "d14", ref: "ПОС-2024-014", supplierId: "sup3", items: [{ productId: "p14", qty: 100 }],                                  status: "cancelled",expectedDate: "2024-04-10", invoiceNumber: "СФ-2024-532", notes: "Поставщик отменил отгрузку" },
  { id: "d15", ref: "ПОС-2024-015", supplierId: "sup1", items: [{ productId: "p2",  qty: 100 }, { productId: "p20", qty: 60  }], status: "received", expectedDate: "2024-04-05", receivedDate: "2024-04-07", invoiceNumber: "СФ-2024-510", notes: "" },
  { id: "d16", ref: "ПОС-2024-016", supplierId: "sup2", items: [{ productId: "p1",  qty: 40  }, { productId: "p6",  qty: 30  }], status: "received", expectedDate: "2024-03-25", receivedDate: "2024-03-26", invoiceNumber: "СФ-2024-482", notes: "Комплектация проверена" },
  { id: "d17", ref: "ПОС-2024-017", supplierId: "sup1", items: [{ productId: "p21", qty: 60  }, { productId: "p22", qty: 30  }], status: "received", expectedDate: "2024-03-12", receivedDate: "2024-03-15", invoiceNumber: "СФ-2024-451", notes: "" },
  { id: "d18", ref: "ПОС-2024-018", supplierId: "sup3", items: [{ productId: "p15", qty: 30  }, { productId: "p13", qty: 15  }], status: "received", expectedDate: "2024-03-01", receivedDate: "2024-03-03", invoiceNumber: "СФ-2024-428", notes: "" },
  { id: "d19", ref: "ПОС-2024-019", supplierId: "sup1", items: [{ productId: "p7",  qty: 60  }, { productId: "p3",  qty: 20  }], status: "received", expectedDate: "2024-02-20", receivedDate: "2024-02-22", invoiceNumber: "СФ-2024-391", notes: "" },
  { id: "d20", ref: "ПОС-2024-020", supplierId: "sup3", items: [{ productId: "p9",  qty: 150 }, { productId: "p11", qty: 80  }], status: "received", expectedDate: "2024-02-08", receivedDate: "2024-02-10", invoiceNumber: "СФ-2024-362", notes: "" },
  { id: "d21", ref: "ПОС-2024-021", supplierId: "sup4", items: [{ productId: "p25", qty: 5   }, { productId: "p24", qty: 30  }], status: "expected", expectedDate: "2024-08-10", invoiceNumber: "СФ-2024-915", notes: "" },
  { id: "d22", ref: "ПОС-2024-022", supplierId: "sup2", items: [{ productId: "p5",  qty: 25  }, { productId: "p22", qty: 20  }], status: "expected", expectedDate: "2024-08-08", invoiceNumber: "СФ-2024-910", notes: "Новый завоз кружева и жаккарда" },
  { id: "d23", ref: "ПОС-2024-023", supplierId: "sup3", items: [{ productId: "p16", qty: 200 }, { productId: "p17", qty: 30  }], status: "partial",  expectedDate: "2024-07-20", invoiceNumber: "СФ-2024-873", notes: "Поступило 50% партии" },
  { id: "d24", ref: "ПОС-2024-024", supplierId: "sup1", items: [{ productId: "p20", qty: 50  }, { productId: "p2",  qty: 80  }], status: "received", expectedDate: "2024-01-25", receivedDate: "2024-01-28", invoiceNumber: "СФ-2024-310", notes: "" },
  { id: "d25", ref: "ПОС-2024-025", supplierId: "sup2", items: [{ productId: "p1",  qty: 60  }, { productId: "p4",  qty: 40  }], status: "received", expectedDate: "2024-01-15", receivedDate: "2024-01-17", invoiceNumber: "СФ-2024-285", notes: "" },
];

// ─── Timeline helpers ─────────────────────────────────────────────────────────
const ev = (overrides: Omit<TimelineEvent, "id">): TimelineEvent => ({
  id: `ev${Math.random().toString(36).slice(2)}`,
  ...overrides,
});

// ─── Seed timelines ───────────────────────────────────────────────────────────
const tl_o1: TimelineEvent[] = [
  ev({ type: "created",       date: "2024-05-10", actorName: "Анна Смирнова",   note: "Заявка от постоянного клиента. Скидка 5% согласована." }),
  ev({ type: "stage_changed", date: "2024-05-12", actorName: "Анна Смирнова",   stageFrom: "request",   stageTo: "approval" }),
  ev({ type: "stage_changed", date: "2024-05-15", actorName: "Михаил Орлов",    stageFrom: "approval",  stageTo: "sample",   note: "ТЗ согласовано, запущен образец V1." }),
  ev({ type: "sample_sent",   date: "2024-05-18", actorName: "Елена Попова",     sampleVersion: 1,       note: "Образец V1 отправлен Виктории Шмидт курьером." }),
  ev({ type: "sample_rejected",date:"2024-05-22", actorName: "Виктория Коваль",  sampleVersion: 1,       sampleFeedback: "Вырез декольте на 2 см глубже. Длина на 5 см короче. Молния — потайная." }),
  ev({ type: "cost_labor",    date: "2024-05-23", actorName: "Елена Попова",     amount: Br(3500),           note: "Пошив образца V1 — 7 ч × 17 Br/ч" }),
  ev({ type: "sample_sent",   date: "2024-05-27", actorName: "Елена Попова",     sampleVersion: 2,       note: "Образец V2 с правками отправлен." }),
  ev({ type: "sample_approved",date:"2024-05-30", actorName: "Виктория Коваль",  sampleVersion: 2,       note: "Утверждён. Запустить партию." }),
  ev({ type: "stage_changed", date: "2024-05-30", actorName: "Анна Смирнова",   stageFrom: "sample",    stageTo: "contract" }),
  ev({ type: "payment_received",date:"2024-06-03",actorName: "Михаил Орлов",    amount: Br(108000),         note: "Аванс 30% по договору №124 от 01.06.2024" }),
  ev({ type: "stage_changed", date: "2024-06-05", actorName: "Анна Смирнова",   stageFrom: "contract",  stageTo: "materials" }),
  ev({ type: "material_consumed",date:"2024-06-06",actorName: "Дмитрий Козлов", amount: Br(42000), qty: 75, unit: "м",    materialName: "Шёлк натуральный белый (TKN-001)" }),
  ev({ type: "material_consumed",date:"2024-06-06",actorName: "Дмитрий Козлов", amount: Br(9800),  qty: 60, unit: "м",    materialName: "Нитки шёлковые чёрные (THR-002)" }),
  ev({ type: "cost_material",  date: "2024-06-06", actorName: "Дмитрий Козлов", amount: Br(51800),          note: "Итого материалы партии 30 шт." }),
  ev({ type: "stage_changed", date: "2024-06-07", actorName: "Елена Попова",    stageFrom: "materials", stageTo: "sewing",   note: "Материал передан в цех. Портные: Попова, Кузнецова." }),
  ev({ type: "cost_labor",    date: "2024-06-14", actorName: "Елена Попова",     amount: Br(48000),          note: "Пошив партии 30 шт. — 96 ч × 17 Br/ч" }),
  ev({ type: "stage_changed", date: "2024-06-14", actorName: "Елена Попова",    stageFrom: "sewing",    stageTo: "finishing", note: "Партия передана на ВТО и упаковку." }),
  ev({ type: "cost_labor",    date: "2024-06-17", actorName: "Дмитрий Козлов",  amount: Br(9000),           note: "ВТО + упаковка: 18 ч × 17 Br/ч" }),
  ev({ type: "cost_overhead", date: "2024-06-17", actorName: "Михаил Орлов",    amount: Br(12000),          note: "Аренда цеха + коммунальные (доля заказа)" }),
  ev({ type: "stage_changed", date: "2024-06-18", actorName: "Анна Смирнова",   stageFrom: "finishing", stageTo: "shipping", note: "30 единиц упаковано, готовы к отгрузке." }),
  ev({ type: "shipped",       date: "2024-06-19", actorName: "Дмитрий Козлов",  note: "Передано CDEK, трек BY-493021. Доставка 20–21.06." }),
  ev({ type: "stage_changed", date: "2024-06-21", actorName: "Анна Смирнова",   stageFrom: "shipping",  stageTo: "payment",  note: "Доставка подтверждена клиентом." }),
  ev({ type: "payment_received",date:"2024-06-25",actorName: "Михаил Орлов",    amount: Br(252000),         note: "Остаток 70% оплачен. Счёт №88 от 23.06.2024." }),
];

const tl_o2: TimelineEvent[] = [
  ev({ type: "created",       date: "2024-06-01", actorName: "Анна Смирнова",   note: "Срочный заказ. Приоритет А." }),
  ev({ type: "stage_changed", date: "2024-06-02", actorName: "Анна Смирнова",   stageFrom: "request",   stageTo: "approval" }),
  ev({ type: "stage_changed", date: "2024-06-04", actorName: "Михаил Орлов",    stageFrom: "approval",  stageTo: "sample" }),
  ev({ type: "sample_sent",   date: "2024-06-06", actorName: "Елена Попова",     sampleVersion: 1,       note: "Образец V1 отправлен." }),
  ev({ type: "sample_approved",date:"2024-06-09", actorName: "Александра Русак",  sampleVersion: 1,       note: "Утверждён без правок. Срочно в производство!" }),
  ev({ type: "stage_changed", date: "2024-06-09", actorName: "Анна Смирнова",   stageFrom: "sample",    stageTo: "contract" }),
  ev({ type: "payment_received",date:"2024-06-11",actorName: "Михаил Орлов",    amount: Br(57000),          note: "Аванс 30%" }),
  ev({ type: "stage_changed", date: "2024-06-12", actorName: "Анна Смирнова",   stageFrom: "contract",  stageTo: "materials" }),
  ev({ type: "material_consumed",date:"2024-06-12",actorName:"Дмитрий Козлов",  amount: Br(36400), qty: 52, unit: "м",    materialName: "Шерсть костюмная серый меланж (TKN-003)" }),
  ev({ type: "cost_material",  date: "2024-06-12", actorName: "Дмитрий Козлов", amount: Br(36400),          note: "Материалы на партию 20 шт." }),
  ev({ type: "stage_changed", date: "2024-06-13", actorName: "Елена Попова",    stageFrom: "materials", stageTo: "sewing" }),
  ev({ type: "cost_labor",    date: "2024-06-20", actorName: "Елена Попова",     amount: Br(32000),          note: "Пошив 20 жакетов — 64 ч × 17 Br/ч" }),
  ev({ type: "stage_changed", date: "2024-06-21", actorName: "Елена Попова",    stageFrom: "sewing",    stageTo: "finishing" }),
  ev({ type: "cost_labor",    date: "2024-06-24", actorName: "Дмитрий Козлов",  amount: Br(6000),           note: "ВТО + упаковка 12 ч" }),
  ev({ type: "stage_changed", date: "2024-06-25", actorName: "Анна Смирнова",   stageFrom: "finishing", stageTo: "shipping", note: "Готово. Передано транспортной компании." }),
  ev({ type: "shipped",       date: "2024-06-25", actorName: "Дмитрий Козлов",  note: "Автолайт Экспресс, трек AL-8821034." }),
];

const tl_o6: TimelineEvent[] = [
  ev({ type: "created",       date: "2024-07-05", actorName: "Михаил Орлов",    note: "Входящая заявка через сайт." }),
  ev({ type: "stage_changed", date: "2024-07-06", actorName: "Михаил Орлов",    stageFrom: "request",   stageTo: "approval" }),
  ev({ type: "stage_changed", date: "2024-07-08", actorName: "Анна Смирнова",   stageFrom: "approval",  stageTo: "sample",   note: "Встреча с Ириной Ковач. Утвердили крой и фасон." }),
  ev({ type: "sample_sent",   date: "2024-07-10", actorName: "Елена Попова",     sampleVersion: 1,       note: "Образец V1 — прямой крой без декора." }),
  ev({ type: "sample_rejected",date:"2024-07-12", actorName: "Ирина Ковач",     sampleVersion: 1,       sampleFeedback: "Нужны накладные карманы и фирменные пуговицы. Рукав на 3 см короче." }),
  ev({ type: "cost_labor",    date: "2024-07-12", actorName: "Елена Попова",     amount: Br(4000),           note: "Пошив образца V1 — 8 ч" }),
  ev({ type: "sample_sent",   date: "2024-07-14", actorName: "Елена Попова",     sampleVersion: 2,       note: "V2 с карманами и пуговицами логотип клиента." }),
  ev({ type: "sample_approved",date:"2024-07-16", actorName: "Ирина Ковач",     sampleVersion: 2,       note: "Отлично! Подписываем договор." }),
  ev({ type: "stage_changed", date: "2024-07-16", actorName: "Анна Смирнова",   stageFrom: "sample",    stageTo: "contract", note: "Договор №156 подписан 16.07.2024." }),
];

const tl_o7: TimelineEvent[] = [
  ev({ type: "created",       date: "2024-07-08", actorName: "Анна Смирнова",   note: "VIP-запрос. Вечернее платье атлас, эксклюзивный фасон." }),
  ev({ type: "stage_changed", date: "2024-07-09", actorName: "Анна Смирнова",   stageFrom: "request",   stageTo: "approval" }),
  ev({ type: "stage_changed", date: "2024-07-10", actorName: "Михаил Орлов",    stageFrom: "approval",  stageTo: "sample" }),
  ev({ type: "sample_sent",   date: "2024-07-13", actorName: "Елена Попова",     sampleVersion: 1,       note: "Образец V1 в золотистом атласе." }),
  ev({ type: "note",          date: "2024-07-15", actorName: "Анна Смирнова",   note: "Клиент просит прислать фото образца онлайн до визита." }),
];

const tl_o12: TimelineEvent[] = [
  ev({ type: "created",       date: "2024-06-10", actorName: "Анна Смирнова",   note: "VIP-заказ. Свадебное платье, ручная вышивка гипюр+атлас." }),
  ev({ type: "stage_changed", date: "2024-06-11", actorName: "Анна Смирнова",   stageFrom: "request",   stageTo: "approval" }),
  ev({ type: "stage_changed", date: "2024-06-12", actorName: "Михаил Орлов",    stageFrom: "approval",  stageTo: "sample" }),
  ev({ type: "sample_sent",   date: "2024-06-15", actorName: "Елена Попова",     sampleVersion: 1,       note: "V1 — лиф + юбка из гипюра." }),
  ev({ type: "sample_rejected",date:"2024-06-18", actorName: "Елена Дубовик",     sampleVersion: 1,       sampleFeedback: "Шлейф длиннее на 40 см. Вышивка жемчугом по лифу. Шнуровка сзади вместо молнии." }),
  ev({ type: "cost_labor",    date: "2024-06-19", actorName: "Елена Попова",     amount: Br(8000),           note: "Пошив образца V1 — 16 ч × 17 Br/ч" }),
  ev({ type: "sample_sent",   date: "2024-06-23", actorName: "Елена Попова",     sampleVersion: 2,       note: "V2 со шлейфом и шнуровкой." }),
  ev({ type: "sample_rejected",date:"2024-06-25", actorName: "Елена Дубовик",     sampleVersion: 2,       sampleFeedback: "Жемчужная вышивка на лифе недостаточна. Добавить по шлейфу." }),
  ev({ type: "cost_labor",    date: "2024-06-26", actorName: "Елена Попова",     amount: Br(6000),           note: "Доработка V2 — 12 ч" }),
  ev({ type: "sample_sent",   date: "2024-06-29", actorName: "Елена Попова",     sampleVersion: 3,       note: "V3 — финальный вариант с полной вышивкой." }),
  ev({ type: "sample_approved",date:"2024-07-01", actorName: "Елена Дубовик",     sampleVersion: 3,       note: "Идеально! Именно то, что хотела." }),
  ev({ type: "stage_changed", date: "2024-07-01", actorName: "Анна Смирнова",   stageFrom: "sample",    stageTo: "contract" }),
  ev({ type: "payment_received",date:"2024-07-03",actorName: "Михаил Орлов",    amount: Br(42000),          note: "Аванс 30% по договору №171." }),
  ev({ type: "stage_changed", date: "2024-07-04", actorName: "Анна Смирнова",   stageFrom: "contract",  stageTo: "materials" }),
  ev({ type: "material_consumed",date:"2024-07-04",actorName:"Дмитрий Козлов",  amount: Br(12800), qty: 8,  unit: "м",    materialName: "Кружево гипюр (FBR-LCE)" }),
  ev({ type: "material_consumed",date:"2024-07-04",actorName:"Дмитрий Козлов",  amount: Br(11200), qty: 7,  unit: "м",    materialName: "Атлас свадебный (TKN-006)" }),
  ev({ type: "stage_changed", date: "2024-07-05", actorName: "Елена Попова",    stageFrom: "materials", stageTo: "sewing" }),
  ev({ type: "cost_labor",    date: "2024-07-15", actorName: "Елена Попова",     amount: Br(18000),          note: "Пошив 5 платьев — 36 ч" }),
  ev({ type: "stage_changed", date: "2024-07-16", actorName: "Елена Попова",    stageFrom: "sewing",    stageTo: "finishing", note: "Передано на вышивку и финальную обработку." }),
  ev({ type: "cost_labor",    date: "2024-07-20", actorName: "Елена Попова",     amount: Br(12000),          note: "Ручная вышивка жемчугом — 24 ч" }),
  ev({ type: "cost_overhead", date: "2024-07-20", actorName: "Михаил Орлов",    amount: Br(8000),           note: "Аренда и коммунальные (доля заказа)" }),
];

export const seedOrders: Order[] = [
  { id: "o1",  ref: "ЗКЗ-2024-001", clientName: "Бутик «Элегия», Минск",          clientContact: "Виктория Коваль",   article: "PLT-EVN-01", productName: "Платье вечернее шёлк A-line",    fabric: "Шёлк натуральный 100%", color: "Чёрный",      totalQty: 30,  unitCost: Br(3800), unitPrice: Br(12000), stage: "payment",   priority: "high",   createdAt: "2024-05-10", dueDate: "2024-07-01", notes: "Постоянный клиент. Скидка 5%.", linkedProductIds: ["p1","p5"], sampleVersion: 2, managerId: "u2", advancePayment: Br(108000), paidTotal: Br(360000), materialCostDirect: Br(51800), laborCostTotal: Br(60500), overheadTotal: Br(12000), otherCosts: Br(7000), lineItems: batchLines("Платье вечернее шёлк A-line", "PLT-EVN-01", "Шёлк натуральный 100%", "Чёрный", Br(3800), Br(12000), { 42: 4, 44: 6, 46: 8, 48: 6, 50: 4, 52: 2 }), timeline: tl_o1 },
  { id: "o2",  ref: "ЗКЗ-2024-002", clientName: "Шоу-рум «Нёман», Гродно",      clientContact: "Александра Русак",   article: "JKT-WL-02",  productName: "Жакет женский шерсть приталенный", fabric: "Шерсть 80%/ПЭ 20%",    color: "Серый меланж", totalQty: 20,  unitCost: Br(2800), unitPrice: Br(9500),  stage: "shipping",  priority: "high",   createdAt: "2024-06-01", dueDate: "2024-07-20", notes: "Срочный заказ. Приоритет А.", linkedProductIds: ["p3","p20"], sampleVersion: 1, managerId: "u2", advancePayment: Br(57000), materialCostDirect: Br(36400), laborCostTotal: Br(38000), overheadTotal: Br(0), otherCosts: Br(4000), lineItems: batchLines("Жакет женский шерсть приталенный", "JKT-WL-02", "Шерсть 80%/ПЭ 20%", "Серый меланж", Br(2800), Br(9500), { 42: 2, 44: 4, 46: 6, 48: 4, 50: 3, 52: 1 }), timeline: tl_o2 },
  { id: "o3",  ref: "ЗКЗ-2024-003", clientName: "Ателье «Силуэт», Орша",           clientContact: "Нина Громова",     article: "DRS-CTN-03", productName: "Платье повседневное хлопок",     fabric: "Хлопок 100%",           color: "Белый/Принт", totalQty: 50,  unitCost: Br(1200), unitPrice: Br(4500),  stage: "finishing", priority: "medium", createdAt: "2024-06-15", dueDate: "2024-07-25", notes: "Размерная сетка 42–52.", linkedProductIds: ["p2","p9"], sampleVersion: 2, managerId: "u1", lineItems: batchLines("Платье повседневное хлопок", "DRS-CTN-03", "Хлопок 100%", "Белый/Принт", Br(1200), Br(4500), { 42: 6, 44: 10, 46: 12, 48: 10, 50: 8, 52: 4 }), timeline: [] },
  { id: "o4",  ref: "ЗКЗ-2024-004", clientName: "ТЦ «Galleria», Минск",        clientContact: "Олег Савицкий",       article: "SKT-SLK-04", productName: "Юбка А-силуэт шёлк",           fabric: "Шёлк натуральный",      color: "Айвори",      totalQty: 25,  unitCost: Br(1500), unitPrice: Br(5500),  stage: "sewing",    priority: "medium", createdAt: "2024-06-20", dueDate: "2024-07-30", notes: "", linkedProductIds: ["p1","p21"], sampleVersion: 1, managerId: "u2", lineItems: batchLines("Юбка А-силуэт шёлк", "SKT-SLK-04", "Шёлк натуральный", "Айвори", Br(1500), Br(5500), { 42: 3, 44: 5, 46: 7, 48: 5, 50: 3, 52: 2 }), timeline: [] },
  { id: "o5",  ref: "ЗКЗ-2024-005", clientName: "Бутик «La Belle», Брест",          clientContact: "Мария Петрович",     article: "PLT-CHF-05", productName: "Платье шифон с кружевом",       fabric: "Шифон + Кружево",       color: "Нежно-розовый", totalQty: 15, unitCost: Br(4200), unitPrice: Br(14000), stage: "materials", priority: "high",   createdAt: "2024-07-01", dueDate: "2024-08-10", notes: "Кружево заказано у ШёлкИмпорт СЭЗ.", linkedProductIds: ["p4","p5"], sampleVersion: 1, managerId: "u2", lineItems: batchLines("Платье шифон с кружевом", "PLT-CHF-05", "Шифон + Кружево", "Нежно-розовый", Br(4200), Br(14000), { 42: 2, 44: 3, 46: 4, 48: 3, 50: 2, 52: 1 }), timeline: [] },
  { id: "o6",  ref: "ЗКЗ-2024-006", clientName: "Магазин «Стыль», Гомель",            clientContact: "Ирина Ковач",      article: "JKT-DNM-06", productName: "Жакет джинсовый женский",       fabric: "Деним 98%/ЭЛ 2%",       color: "Тёмно-синий", totalQty: 40,  unitCost: Br(2100), unitPrice: Br(7500),  stage: "contract",  priority: "medium", createdAt: "2024-07-05", dueDate: "2024-08-20", notes: "Встреча по образцу 12.07.", linkedProductIds: ["p7"], sampleVersion: 2, managerId: "u1", lineItems: batchLines("Жакет джинсовый женский", "JKT-DNM-06", "Деним 98%/ЭЛ 2%", "Тёмно-синий", Br(2100), Br(7500), { 42: 5, 44: 8, 46: 10, 48: 8, 50: 6, 52: 3 }), timeline: tl_o6 },
  { id: "o7",  ref: "ЗКЗ-2024-007", clientName: "Бутик «Витебск Мода»",    clientContact: "Анна Петрова",     article: "DRS-EVN-07", productName: "Вечернее платье атлас",         fabric: "Атлас + Подкладка",     color: "Золотистый",  totalQty: 10,  unitCost: Br(5200), unitPrice: Br(17000), stage: "sample",    priority: "high",   createdAt: "2024-07-08", dueDate: "2024-09-01", notes: "Образец V1 отправлен. Ждём правок.", linkedProductIds: ["p6","p20"], sampleVersion: 1, managerId: "u2", lineItems: batchLines("Вечернее платье атлас", "DRS-EVN-07", "Атлас + Подкладка", "Золотистый", Br(5200), Br(17000), { 42: 1, 44: 2, 46: 3, 48: 2, 50: 1, 52: 1 }), timeline: tl_o7 },
  { id: "o8",  ref: "ЗКЗ-2024-008", clientName: "Ателье «Шарм», Могилёв",            clientContact: "Людмила Новак",    article: "DRS-TRK-08", productName: "Трикотажное платье свободное",  fabric: "Трикотаж вискозный",    color: "Розовый",     totalQty: 35,  unitCost: Br(980),  unitPrice: Br(3800),  stage: "approval",  priority: "low",    createdAt: "2024-07-10", dueDate: "2024-08-30", notes: "На согласовании ТЗ. Уточнить размеры.", linkedProductIds: ["p8"], sampleVersion: 0, managerId: "u1", lineItems: batchLines("Трикотажное платье свободное", "DRS-TRK-08", "Трикотаж вискозный", "Розовый", Br(980), Br(3800), { 42: 4, 44: 7, 46: 9, 48: 7, 50: 5, 52: 3 }), timeline: [] },
  { id: "o9",  ref: "ЗКЗ-2024-009", clientName: "Бутик «Riviera», Гродно",          clientContact: "Светлана Маркович",   article: "PLT-SLK-09", productName: "Шёлковый халат-кимоно",         fabric: "Шёлк натуральный",      color: "Бежевый",     totalQty: 12,  unitCost: Br(3200), unitPrice: Br(11000), stage: "request",   priority: "low",    createdAt: "2024-07-15", dueDate: "2024-09-15", notes: "Первичная заявка. Назначить встречу.", linkedProductIds: ["p1"], sampleVersion: 0, managerId: "u2", lineItems: batchLines("Шёлковый халат-кимоно", "PLT-SLK-09", "Шёлк натуральный", "Бежевый", Br(3200), Br(11000), { 42: 1, 44: 2, 46: 4, 48: 3, 50: 1, 52: 1 }), timeline: [] },
  { id: "o10", ref: "ЗКЗ-2024-010", clientName: "Магазин «Стыль», Барановичи",   clientContact: "Денис Орлов",      article: "JKT-WL-10",  productName: "Жакет шерсть укороченный",      fabric: "Шерсть 80%",            color: "Бежевый",     totalQty: 18,  unitCost: Br(2600), unitPrice: Br(8800),  stage: "payment",   priority: "medium", createdAt: "2024-04-20", dueDate: "2024-06-30", notes: "", linkedProductIds: ["p3","p21"], sampleVersion: 2, managerId: "u1", lineItems: batchLines("Жакет шерсть укороченный", "JKT-WL-10", "Шерсть 80%", "Бежевый", Br(2600), Br(8800), { 42: 2, 44: 4, 46: 5, 48: 4, 50: 2, 52: 1 }), timeline: [] },
  { id: "o11", ref: "ЗКЗ-2024-011", clientName: "Шоу-рум «Вясна», Пинск",          clientContact: "Карина Зайцева",   article: "SKT-PLT-11", productName: "Плиссированная юбка шифон",     fabric: "Шифон 100%",            color: "Голубой",     totalQty: 22,  unitCost: Br(1100), unitPrice: Br(4200),  stage: "sewing",    priority: "medium", createdAt: "2024-06-25", dueDate: "2024-08-05", notes: "Подкладка — атлас бежевый.", linkedProductIds: ["p4","p21"], sampleVersion: 1, managerId: "u2", lineItems: batchLines("Плиссированная юбка шифон", "SKT-PLT-11", "Шифон 100%", "Голубой", Br(1100), Br(4200), { 42: 2, 44: 4, 46: 6, 48: 5, 50: 3, 52: 2 }), timeline: [] },
  { id: "o12", ref: "ЗКЗ-2024-012", clientName: "Бутик «Mon Amour», Минск",        clientContact: "Елена Дубовик",      article: "DRS-LCE-12", productName: "Свадебное платье кружево",      fabric: "Гипюр + Атлас",         color: "Белый",       totalQty: 5,   unitCost: Br(8500), unitPrice: Br(28000), stage: "finishing", priority: "high",   createdAt: "2024-06-10", dueDate: "2024-07-28", notes: "VIP-клиент. Ручная вышивка.", linkedProductIds: ["p5","p6","p22"], sampleVersion: 3, managerId: "u2", advancePayment: Br(42000), materialCostDirect: Br(24000), laborCostTotal: Br(44000), overheadTotal: Br(8000), otherCosts: Br(14000), lineItems: batchLines("Свадебное платье кружево", "DRS-LCE-12", "Гипюр + Атлас", "Белый", Br(8500), Br(28000), { 44: 1, 46: 2, 48: 1, 50: 1 }), timeline: tl_o12 },
];

export const STORAGE_KEY = "warehq_state";

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.__version !== DATA_VERSION) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return {
      ...parsed,
      extraCategories: Array.isArray(parsed.extraCategories) ? parsed.extraCategories : [],
    };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, __version: DATA_VERSION }));
  } catch { /* ignore */ }
}

export function defaultState(): AppState {
  return {
    currentUser: null,
    users: seedUsers,
    products: seedProducts,
    suppliers: seedSuppliers,
    shipments: seedShipments,
    deliveries: seedDeliveries,
    orders: seedOrders,
    companyName: "ООО «АтельеHQ»",
    currency: "Br",
    extraCategories: [],
  };
}
