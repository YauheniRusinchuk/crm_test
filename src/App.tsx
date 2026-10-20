import { useState, useEffect, useCallback } from "react";
import type { AppState, Page, User, Product, Supplier, Shipment, Delivery, Order } from "./types";
import { loadState, saveState, defaultState } from "./data";

import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Shipments from "./pages/Shipments";
import Deliveries from "./pages/Deliveries";
import Suppliers from "./pages/Suppliers";
import Employees from "./pages/Employees";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import AIOrders from "./pages/AIOrders";
import Orders from "./pages/Orders";
import Layout from "./components/Layout";
import DocView from "./components/DocView";
import { PAGE_LABELS, PAGE_SUMMARIES } from "./config/pageLabels";

type DocRef = { type: "order" | "delivery" | "shipment" | "product"; id: string };

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState() ?? defaultState());
  const [page, setPage] = useState<Page>("dashboard");
  const [pageKey, setPageKey] = useState(0);
  const [docView, setDocView] = useState<DocRef | null>(null);

  const openDoc = (type: DocRef["type"], id: string) => setDocView({ type, id });
  const closeDoc = () => setDocView(null);

  useEffect(() => { saveState(state); }, [state]);

  const patch = useCallback((partial: Partial<AppState>) => setState(s => ({ ...s, ...partial })), []);

  const navigate = (p: Page) => { setPage(p); setPageKey(k => k + 1); };

  const handleLogin    = (user: User)    => patch({ currentUser: user });
  const handleRegister = (user: User)    => patch({ users: [...state.users, user], currentUser: user });
  const handleLogout   = ()              => patch({ currentUser: null });

  if (!state.currentUser) return <Auth state={state} onLogin={handleLogin} onRegister={handleRegister} />;

  const setProducts  = (products: Product[])   => patch({ products });
  const setSuppliers = (suppliers: Supplier[]) => patch({ suppliers });
  const setShipments = (shipments: Shipment[]) => patch({ shipments });
  const setDeliveries= (deliveries: Delivery[])=> patch({ deliveries });
  const setOrders    = (orders: Order[])        => patch({ orders });
  const setUsers     = (users: User[])          => patch({ users });

  return (
    <div className="flex h-full w-full min-w-0 text-gray-900 bg-gray-50 overflow-hidden">
      <Layout page={page} setPage={navigate} state={state} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {/* Desktop topbar */}
        <header className="h-14 px-4 sm:px-6 hidden lg:flex items-center gap-4 shrink-0 sticky top-0 z-10"
          style={{ background: "rgba(249,250,251,0.92)", backdropFilter: "blur(12px)", borderBottom: "1px solid #E5E7EB" }}>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-800 truncate">{PAGE_LABELS[page]}</p>
            <p className="text-[11px] text-gray-400 truncate mt-0.5">{PAGE_SUMMARIES[page]}</p>
          </div>
          <div className="flex items-center gap-2">
            {state.currentUser && (
              <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center text-[11px] font-bold text-white cursor-default select-none" title={state.currentUser.name}>
                {state.currentUser.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden pt-14 lg:pt-0">
          <div key={pageKey} className="w-full p-4 sm:p-5 lg:p-7 xl:p-8 animate-fade-up">
            {page === "dashboard"  && <Dashboard  state={state} setPage={navigate} onOpenDoc={(id) => openDoc("order", id)} />}
            {page === "orders"     && <Orders     state={state} setOrders={setOrders} onOpenDoc={(id) => openDoc("order", id)} />}
            {page === "products"   && <Products   state={state} setProducts={setProducts} setExtraCategories={c => patch({ extraCategories: c })} onOpenDoc={(id) => openDoc("product", id)} />}
            {page === "shipments"  && <Shipments  state={state} setShipments={setShipments} onOpenDoc={(id) => openDoc("shipment", id)} />}
            {page === "deliveries" && <Deliveries state={state} setDeliveries={setDeliveries} setProducts={setProducts} onOpenDoc={(id) => openDoc("delivery", id)} />}
            {page === "ai_orders"  && <AIOrders   state={state} setDeliveries={setDeliveries} />}
            {page === "suppliers"  && <Suppliers  state={state} setSuppliers={setSuppliers} />}
            {page === "employees"  && <Employees  state={state} setUsers={setUsers} />}
            {page === "analytics"  && <Analytics  state={state} />}
            {page === "reports"    && <Reports    state={state} />}
          </div>
        </main>
      </div>
      {docView && (
        <DocView type={docView.type} id={docView.id} state={state} onClose={closeDoc} onOpenDoc={openDoc}/>
      )}
    </div>
  );
}
