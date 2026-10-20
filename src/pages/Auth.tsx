import { useState } from "react";
import type { User, AppState } from "../types";
import { inputCls } from "../components/ui";

type Mode = "login" | "register";

const LEFT_CARDS = [
  { emoji: "📋", label: "Заказы клиентов", sub: "CRM и воронка сделок" },
  { emoji: "🏭", label: "Склад и запасы", sub: "Материалы и остатки" },
  { emoji: "👗", label: "Производство", sub: "Пошив и контроль" },
];

const RIGHT_CARDS = [
  { emoji: "🤖", label: "Автозакупки", sub: "ИИ-заявки поставщикам" },
  { emoji: "📊", label: "Аналитика P&L", sub: "Прибыль по каждому заказу" },
  { emoji: "🚚", label: "Отгрузки", sub: "Логистика и доставка" },
];

const NAV = [
  { id: "features", label: "Возможности" },
  { id: "audience", label: "Для кого" },
  { id: "support",  label: "Поддержка" },
];

const FEATURES = [
  { icon: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z", title: "Склад материалов", text: "Ткани, нитки, фурнитура и готовые изделия. Остатки, минимум, место хранения и фото в одном каталоге." },
  { icon: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v0z M9 12h6 M9 16h4", title: "Заказы производства", text: "Воронка от заявки до оплаты: образец, договор, пошив, отгрузка. Канбан и таблица по стадиям." },
  { icon: "M12 2a10 10 0 1 1 0 20A10 10 0 0 1 12 2z M12 8v4l3 3", title: "ИИ-закупки", text: "Система сама находит позиции ниже минимума и собирает заявки поставщикам — без ручных таблиц." },
  { icon: "M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5", title: "Поставки и отгрузки", text: "Планируйте приход тканей и отправку готовых партий. Статусы, трек-номера, история документов." },
  { icon: "M18 20V10 M12 20V4 M6 20v-6", title: "P&L по заказу", text: "Себестоимость, маржа и прибыль по каждой партии. Видно, где съедается доход — на ткани или на пошиве." },
  { icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75", title: "Команда и поставщики", text: "Роли сотрудников, рейтинг поставщиков и единая база контактов без переписок в мессенджерах." },
];

const AUDIENCE = [
  { title: "Ателье и небольшие цеха", text: "Когда заказов уже больше, чем тетрадка и Excel. Видно, какая ткань на что зарезервирована и что пора закупать." },
  { title: "Швейные производства", text: "Несколько линий, партии и сроки. Стадии пошива, остатки на складе и отгрузки в одном экране." },
  { title: "Снабжение и закупки", text: "Минимумы по позициям, заявки поставщикам и контроль поставок — без ручного сбора «что кончилось»." },
  { title: "Собственники и директора", text: "Маржа по заказам, стоимость склада и узкие места производства — без ожидания отчёта от бухгалтера." },
];

const FAQS = [
  { q: "Нужно ли ставить сервер или платить за облако?", a: "Сейчас АтельеHQ работает прямо в браузере: данные хранятся у вас на компьютере. Можно начать без IT-отдела и интеграций." },
  { q: "Подойдёт ли, если у нас маленькое ателье?", a: "Да. Каталог материалов, заказы и закупки рассчитаны на цех от нескольких человек. Не нужно заполнять лишние поля «для корпораций»." },
  { q: "Можно ли дать доступ швее и закупщику с разными правами?", a: "Да. Есть роли администратора, менеджера и оператора — кто-то видит финансы и сотрудников, кто-то только склад и документы." },
  { q: "Как получить помощь, если что-то непонятно?", a: "Напишите на support@atelyehq.by или откройте демо-кабинет и посмотрите разделы на живых данных. Обычно этого достаточно, чтобы запуститься за вечер." },
];

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function Auth({ state, onLogin, onRegister }: {
  state: AppState; onLogin: (u: User) => void; onRegister: (u: User) => void;
}) {
  const [showAuth, setShowAuth] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [name, setName]         = useState("");
  const [phone, setPhone]       = useState("");
  const [dept, setDept]         = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [faqOpen, setFaqOpen]   = useState<number | null>(0);

  const openAuth = (m: Mode) => { setMode(m); setError(""); setShowAuth(true); };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setLoading(true);
    setTimeout(() => {
      const u = state.users.find(x => x.email === email && x.password === password);
      if (!u) { setError("Неверный email или пароль"); setLoading(false); return; }
      if (!u.active) { setError("Аккаунт деактивирован"); setLoading(false); return; }
      onLogin(u);
    }, 500);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!name.trim()) { setError("Введите имя"); return; }
    if (!email.includes("@")) { setError("Некорректный email"); return; }
    if (password.length < 6) { setError("Минимум 6 символов"); return; }
    if (state.users.find(u => u.email === email)) { setError("Email уже используется"); return; }
    setLoading(true);
    setTimeout(() => {
      onRegister({
        id: `u${Date.now()}`, name, email, password, role: "operator",
        department: dept || "Склад", phone,
        createdAt: new Date().toISOString().slice(0, 10), active: true,
      });
    }, 500);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#F4F3FF" }}>

      {/* Subtle ambient gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-20 right-0 w-[700px] h-[600px]"
          style={{ background: "radial-gradient(ellipse at top right, rgba(139,92,246,0.12) 0%, transparent 55%)" }}/>
        <div className="absolute bottom-0 -left-20 w-[600px] h-[500px]"
          style={{ background: "radial-gradient(ellipse at bottom left, rgba(236,72,153,0.07) 0%, transparent 55%)" }}/>
      </div>

      {/* ── Top nav ── */}
      <div className="sticky top-0 z-20" style={{ background: "rgba(244,243,255,0.92)", backdropFilter: "blur(16px)" }}>
      <header className="h-16 flex items-center px-6 lg:px-12"
        style={{ borderBottom: "1px solid rgba(124,58,237,0.1)" }}>

        {/* Logo */}
        <div className="flex items-center gap-2.5 mr-12">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, #7C3AED, #EC4899)" }}>
            <svg viewBox="0 0 14 14" fill="white" className="w-4 h-4">
              <path d="M7 1 L13 4 L13 10 L7 13 L1 10 L1 4 Z"/>
              <circle cx="7" cy="7" r="2" fill="rgba(255,255,255,0.9)"/>
            </svg>
          </div>
          <span className="font-bold text-gray-900 tracking-tight text-[15px]">АтельеHQ</span>
        </div>

        {/* Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm text-gray-500 flex-1">
          {NAV.map(l => (
            <button key={l.id} onClick={() => scrollTo(l.id)}
              className="hover:text-gray-900 transition-colors font-medium">
              {l.label}
            </button>
          ))}
        </nav>

        {/* Nav CTAs */}
        <div className="flex items-center gap-3 ml-auto">
          <button onClick={() => openAuth("login")}
            className="hidden sm:block text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-1.5 transition-colors">
            Войти
          </button>
          <button onClick={() => openAuth("register")}
            className="text-sm font-semibold text-white px-4 sm:px-5 py-2 rounded-xl transition-all hover:opacity-90 active:scale-[0.98]"
            style={{ background: "linear-gradient(135deg, #7C3AED, #8B5CF6)", boxShadow: "0 2px 10px rgba(124,58,237,0.3)" }}>
            Начать бесплатно
          </button>
        </div>
      </header>

      <nav className="md:hidden flex items-center gap-5 px-6 h-11 text-sm text-gray-500 border-b border-violet-100 overflow-x-auto">
        {NAV.map(l => (
          <button key={l.id} onClick={() => scrollTo(l.id)}
            className="shrink-0 hover:text-gray-900 transition-colors font-medium">
            {l.label}
          </button>
        ))}
      </nav>
      </div>

      {/* ── Hero ── */}
      <section className="relative z-10 flex flex-col items-center text-center px-4 pt-16 pb-14">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-7"
          style={{ background: "rgba(124,58,237,0.08)", color: "#7C3AED", border: "1px solid rgba(124,58,237,0.18)" }}>
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path d="M10 2l1.5 4.5L16 8l-4.5 1.5L10 14l-1.5-4.5L4 8l4.5-1.5L10 2z"/>
            <path d="M17 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" opacity=".5"/>
          </svg>
          Платформа управления швейным производством
        </div>

        {/* Headline */}
        <h1 className="font-bold leading-[1.08] text-gray-900 mb-6 max-w-3xl"
          style={{ fontSize: "clamp(2.4rem, 5vw, 3.75rem)", letterSpacing: "-2px" }}>
          Автоматизируйте<br/>
          <span>склад ателье</span>
          {" "}
          <span style={{
            background: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}>с ИИ.</span>
        </h1>

        <p className="text-gray-500 text-lg max-w-xl leading-relaxed mb-9">
          Учитывайте ткани, нитки и фурнитуру. ИИ сам следит за остатками и формирует заказы поставщикам, пока вы шьёте.
        </p>

        {/* CTA buttons */}
        <div className="flex flex-wrap gap-3 justify-center mb-9">
          <button onClick={() => openAuth("register")}
            className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 hover:-translate-y-0.5 active:scale-[0.98]"
            style={{ background: "linear-gradient(135deg, #7C3AED 0%, #8B5CF6 100%)", boxShadow: "0 4px 18px rgba(124,58,237,0.35)" }}>
            Начать бесплатно
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className="w-4 h-4">
              <path d="M3 8h10 M9 4l4 4-4 4"/>
            </svg>
          </button>
          <button onClick={() => openAuth("login")}
            className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-sm font-semibold text-gray-800 bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-all active:scale-[0.98]"
            style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="w-4 h-4 text-gray-400">
              <path d="M3 8h10 M8 3l5 5-5 5"/>
            </svg>
            Войти в демо
          </button>
        </div>

        {/* Social proof */}
        <div className="flex items-center gap-3 flex-wrap justify-center">
          <div className="flex -space-x-2">
            {[
              { bg: "#8B5CF6", initials: "АП" },
              { bg: "#F472B6", initials: "СМ" },
              { bg: "#60A5FA", initials: "ДК" },
              { bg: "#34D399", initials: "ЕП" },
            ].map((av, i) => (
              <div key={i} className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                style={{ background: av.bg }}>
                {av.initials}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-0.5">
            {[...Array(5)].map((_, i) => (
              <svg key={i} viewBox="0 0 20 20" fill="#FBBF24" className="w-4 h-4">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
              </svg>
            ))}
          </div>
          <span className="text-sm text-gray-400">4.9/5 · от ателье и швейных производств</span>
        </div>
      </section>

      {/* ── Workflow diagram ── */}
      <section className="relative z-10 w-full max-w-5xl mx-auto px-4 pb-20">
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-10">
          Как это работает
        </p>

        <div className="flex items-center justify-center gap-3 overflow-x-auto pb-2">

          {/* Left: input cards */}
          <div className="flex flex-col gap-3 shrink-0" style={{ width: 188 }}>
            {LEFT_CARDS.map((c, i) => (
              <div key={i} className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white border border-gray-100"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                  style={{ background: "linear-gradient(135deg, rgba(124,58,237,0.1), rgba(139,92,246,0.05))" }}>
                  {c.emoji}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-900 leading-snug">{c.label}</p>
                  <p className="text-[10px] text-gray-400 leading-snug">{c.sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Dashed lines left → center */}
          <div className="flex flex-col gap-3 shrink-0">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-[54px] flex items-center">
                <svg width="64" height="14" viewBox="0 0 64 14">
                  <line x1="0" y1="7" x2="54" y2="7" stroke="#C4B5FD" strokeWidth="1.5" strokeDasharray="5 3"/>
                  <circle cx="57" cy="7" r="3.5" fill="#8B5CF6"/>
                </svg>
              </div>
            ))}
          </div>

          {/* Center: AI Engine */}
          <div className="flex flex-col items-center gap-2 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">АНАЛИЗ</span>
            <div className="w-[108px] h-[108px] rounded-full flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)",
                boxShadow: "0 0 0 14px rgba(124,58,237,0.07), 0 0 0 28px rgba(124,58,237,0.035), 0 8px 32px rgba(124,58,237,0.4)",
              }}>
              <div className="text-center">
                <svg viewBox="0 0 24 24" fill="white" className="w-7 h-7 mx-auto mb-0.5">
                  <path d="M12 2l1.5 4.5L18 8l-4.5 1.5L12 14l-1.5-4.5L6 8l4.5-1.5L12 2z"/>
                  <path d="M18.5 16l.7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7.7-2.1z" opacity=".7"/>
                </svg>
                <p className="text-white text-[11px] font-bold leading-tight">ИИ<br/>Движок</p>
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-pink-500">ЗАКАЗ</span>
          </div>

          {/* Dashed lines center → right */}
          <div className="flex flex-col gap-3 shrink-0">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-[54px] flex items-center">
                <svg width="64" height="14" viewBox="0 0 64 14">
                  <circle cx="7" cy="7" r="3.5" fill="#F472B6"/>
                  <line x1="10" y1="7" x2="60" y2="7" stroke="#FBCFE8" strokeWidth="1.5" strokeDasharray="5 3"/>
                  <path d="M57 4l5 3-5 3" fill="none" stroke="#F472B6" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
            ))}
          </div>

          {/* Right: output cards */}
          <div className="flex flex-col gap-3 shrink-0" style={{ width: 188 }}>
            {RIGHT_CARDS.map((c, i) => (
              <div key={i} className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white border border-gray-100"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg shrink-0"
                  style={{ background: "linear-gradient(135deg, rgba(236,72,153,0.1), rgba(251,207,232,0.2))" }}>
                  {c.emoji}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-900 leading-snug">{c.label}</p>
                  <p className="text-[10px] text-gray-400 leading-snug">{c.sub}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="relative z-10 scroll-mt-[7rem] md:scroll-mt-20 px-4 pb-20">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3">Возможности</p>
          <h2 className="text-center text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mb-3">Всё, что нужно цеху — в одном месте</h2>
          <p className="text-center text-gray-500 max-w-2xl mx-auto mb-10">
            Склад, заказы, закупки и прибыль считаются вместе. Не нужно сводить Excel, мессенджер и блокнот закройщика.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map(f => (
              <div key={f.title} className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-3"
                style={{ boxShadow: "0 2px 10px rgba(0,0,0,0.04)" }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, rgba(124,58,237,0.12), rgba(236,72,153,0.08))" }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    {f.icon.split(" M").map((d, i) => <path key={i} d={i === 0 ? d : "M" + d}/>)}
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-900">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Audience ── */}
      <section id="audience" className="relative z-10 scroll-mt-[7rem] md:scroll-mt-20 px-4 pb-20">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3">Для кого</p>
          <h2 className="text-center text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mb-3">Если шьёте на заказ — вам сюда</h2>
          <p className="text-center text-gray-500 max-w-2xl mx-auto mb-10">
            Платформа заточена под ателье и швейное производство, а не под «универсальный склад всего».
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {AUDIENCE.map((a, i) => (
              <div key={a.title} className="bg-white rounded-2xl border border-gray-100 p-6 flex gap-4"
                style={{ boxShadow: "0 2px 10px rgba(0,0,0,0.04)" }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
                  style={{ background: "linear-gradient(135deg, #7C3AED, #EC4899)" }}>
                  {i + 1}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1.5">{a.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{a.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Support ── */}
      {/* <section id="support" className="relative z-10 scroll-mt-[7rem] md:scroll-mt-20 px-4 pb-20">
        <div className="max-w-3xl mx-auto">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-3">Поддержка</p>
          <h2 className="text-center text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mb-3">Ответы и помощь</h2>
          <p className="text-center text-gray-500 mb-10">Коротко о запуске. Если не нашли ответ — напишите, разберёмся.</p>
          <div className="flex flex-col gap-2 mb-10">
            {FAQS.map((item, i) => {
              const open = faqOpen === i;
              return (
                <div key={item.q} className="bg-white rounded-xl border border-gray-100 overflow-hidden"
                  style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.04)" }}>
                  <button onClick={() => setFaqOpen(open ? null : i)}
                    className="w-full flex items-center gap-3 px-5 py-4 text-left">
                    <span className="flex-1 text-sm font-semibold text-gray-900">{item.q}</span>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6}
                      className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}>
                      <path d="M4 6l4 4 4-4"/>
                    </svg>
                  </button>
                  {open && <p className="px-5 pb-4 text-sm text-gray-500 leading-relaxed -mt-1">{item.a}</p>}
                </div>
              );
            })}
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 text-center"
            style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.05)" }}>
            <p className="font-semibold text-gray-900 mb-1">Не разобрались?</p>
            <p className="text-sm text-gray-500 mb-5">Напишите нам или откройте демо — покажем на живых данных.</p>
            <div className="flex flex-wrap gap-3 justify-center">
              <a href="mailto:support@atelyehq.by"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-800 bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-colors">
                support@atelyehq.by
              </a>
              <button onClick={() => openAuth("login")}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: "linear-gradient(135deg, #7C3AED, #8B5CF6)" }}>
                Открыть демо
              </button>
            </div>
          </div>
        </div>
      </section> */}

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-violet-100 px-6 lg:px-12 py-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center gap-4 justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #7C3AED, #EC4899)" }}>
              <svg viewBox="0 0 14 14" fill="white" className="w-3.5 h-3.5">
                <path d="M7 1 L13 4 L13 10 L7 13 L1 10 L1 4 Z"/>
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-800">АтельеHQ</span>
          </div>
          <nav className="flex items-center gap-5 text-sm text-gray-500">
            {NAV.map(l => (
              <button key={l.id} onClick={() => scrollTo(l.id)} className="hover:text-gray-900 transition-colors">{l.label}</button>
            ))}
          </nav>
          <p className="text-xs text-gray-400">© {new Date().getFullYear()} АтельеHQ</p>
        </div>
      </footer>

      {/* ── Auth modal ── */}
      {showAuth && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(15,8,30,0.5)", backdropFilter: "blur(10px)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowAuth(false); }}>

          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden"
            style={{ boxShadow: "0 24px 80px rgba(0,0,0,0.25)" }}>

            {/* Modal header */}
            <div className="flex items-center gap-3 px-6 pt-6 pb-5 border-b border-gray-100">
              <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: "linear-gradient(135deg, #7C3AED, #EC4899)" }}>
                <svg viewBox="0 0 14 14" fill="white" className="w-3.5 h-3.5">
                  <path d="M7 1 L13 4 L13 10 L7 13 L1 10 L1 4 Z"/>
                  <circle cx="7" cy="7" r="2" fill="rgba(255,255,255,0.9)"/>
                </svg>
              </div>
              <span className="font-bold text-gray-900 tracking-tight text-[15px]">АтельеHQ</span>
              <button onClick={() => setShowAuth(false)}
                className="ml-auto w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="w-4 h-4">
                  <path d="M18 6L6 18 M6 6l12 12"/>
                </svg>
              </button>
            </div>

            <div className="px-6 py-5">
              {/* Tabs */}
              <div className="flex rounded-xl p-1 mb-5 bg-gray-100">
                {(["login", "register"] as Mode[]).map(m => (
                  <button key={m} onClick={() => { setMode(m); setError(""); }}
                    className="flex-1 py-2 text-sm font-medium rounded-lg transition-all"
                    style={mode === m
                      ? { background: "#fff", color: "#111827", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }
                      : { color: "#6B7280" }}>
                    {m === "login" ? "Войти" : "Регистрация"}
                  </button>
                ))}
              </div>

              {/* Form */}
              <form onSubmit={mode === "login" ? handleLogin : handleRegister} className="flex flex-col gap-3.5">
                {mode === "register" && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-gray-600">Имя</label>
                      <input className={inputCls} placeholder="Иван Иванов" value={name} onChange={e => setName(e.target.value)} required/>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-gray-600">Телефон</label>
                        <input className={inputCls} placeholder="+375 29..." value={phone} onChange={e => setPhone(e.target.value)}/>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-gray-600">Отдел</label>
                        <input className={inputCls} placeholder="Склад" value={dept} onChange={e => setDept(e.target.value)}/>
                      </div>
                    </div>
                  </>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-gray-600">Email</label>
                  <input className={inputCls} type="email" placeholder="you@atelyehq.by"
                    value={email} onChange={e => setEmail(e.target.value)} required/>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-gray-600">Пароль</label>
                  <input className={inputCls} type="password" placeholder="••••••••"
                    value={password} onChange={e => setPassword(e.target.value)} required/>
                </div>

                {error && (
                  <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">{error}</p>
                )}

                <button type="submit" disabled={loading}
                  className="w-full py-2.5 mt-0.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 hover:opacity-90 active:scale-[0.99]"
                  style={{ background: "linear-gradient(135deg, #7C3AED 0%, #8B5CF6 100%)", boxShadow: "0 2px 10px rgba(124,58,237,0.3)" }}>
                  {loading
                    ? <span className="flex items-center justify-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
                        Загрузка…
                      </span>
                    : mode === "login" ? "Войти в систему" : "Создать аккаунт"}
                </button>
              </form>

              <p className="text-center text-xs mt-4 text-gray-400">
                {mode === "login" ? "Нет аккаунта? " : "Есть аккаунт? "}
                <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
                  className="text-gray-700 font-medium hover:text-gray-900 transition-colors">
                  {mode === "login" ? "Зарегистрироваться" : "Войти"}
                </button>
              </p>

              {mode === "login" && (
                <div className="mt-5 pt-4 border-t border-gray-100">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2.5">Демо-доступ</p>
                  <button type="button" onClick={() => { setEmail("admin@atelyehq.by"); setPassword("admin123"); }}
                    className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl border border-gray-100 hover:bg-gray-50 hover:border-gray-200 transition-all">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold text-gray-600 shrink-0"
                      style={{ background: "rgba(124,58,237,0.08)" }}>МО</div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">Михаил Орлов · Администратор</p>
                      <p className="text-[10px] font-mono text-gray-400">admin@atelyehq.by · admin123</p>
                    </div>
                    <svg viewBox="0 0 16 16" fill="none" stroke="#C4B5FD" strokeWidth={1.5} strokeLinecap="round" className="w-3.5 h-3.5 shrink-0">
                      <path d="M6 12l4-4-4-4"/>
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
