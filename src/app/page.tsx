"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type User = { id: string; email: string; name: string | null; locale: string };
type Row = Record<string, unknown> & { id: string; title?: string; name?: string; status?: string; description?: string; startedAt?: string; durationSec?: number; startsAt?: string; dueDate?: string };
type Dashboard = {
  projectsActive: number;
  projectsCompleted: number;
  tasksCompleted: number;
  goalsActive: number;
  habitsActive: number;
  focusSecondsThisWeek: number;
  timeEntries: Row[];
  upcoming: Row[];
};

const nav = [
  { id: "overview", label: "Overview", icon: "вњЈ", group: "MAIN" },
  { id: "projects", label: "Projects", icon: "в–±", group: "MAIN" },
  { id: "calendar", label: "Calendar", icon: "в–¦", group: "MAIN" },
  { id: "insights", label: "AI Insights", icon: "в™§", group: "MAIN" },
  { id: "time", label: "Time Tracker", icon: "в—·", group: "TOOLS" },
  { id: "analytics", label: "Analytics", icon: "в–Ґ", group: "TOOLS" },
  { id: "goals", label: "Goals", icon: "в—Ћ", group: "PERSONAL" },
  { id: "tasks", label: "Tasks", icon: "в·", group: "PERSONAL" },
  { id: "habits", label: "Habits", icon: "в†—", group: "PERSONAL" },
  { id: "ideas", label: "Ideas", icon: "вњ§", group: "PERSONAL" },
  { id: "learning", label: "Learning", icon: "в–¤", group: "PERSONAL" },
  { id: "notes", label: "Knowledge", icon: "в–§", group: "PERSONAL" },
] as const;

const resourceByPage: Record<string, string> = {
  projects: "projects", calendar: "events", goals: "goals", tasks: "tasks",
  habits: "habits", ideas: "ideas", learning: "learning", notes: "notes", time: "time",
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.error ?? `Request failed (${response.status})`);
  return payload as T;
}

function duration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await api<{ user: User }>(`v1/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify({ email, password, ...(mode === "register" ? { name, locale: "ru" } : {}) }),
      });
      onLogin(result.user);
    } catch (e) { setError(e instanceof Error ? e.message : "РќРµ СѓРґР°Р»РѕСЃСЊ РІС‹РїРѕР»РЅРёС‚СЊ РІС…РѕРґ"); }
    finally { setBusy(false); }
  }
  return <main className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <div className="brand auth-brand"><span className="brand-symbol">вњЈ</span><span>Equa</span></div>
    <p className="section-kicker">PERSONAL OPERATING SYSTEM</p>
    <h1>{mode === "login" ? "РЎ РІРѕР·РІСЂР°С‰РµРЅРёРµРј" : "РЎРѕР·РґР°С‚СЊ Р°РєРєР°СѓРЅС‚"}</h1>
    <p className="auth-subtitle">РўРІРѕРё С†РµР»Рё, РїСЂРѕРµРєС‚С‹ Рё Р·РЅР°РЅРёСЏ вЂ” РІ РѕРґРЅРѕРј РїСЂРѕСЃС‚СЂР°РЅСЃС‚РІРµ.</p>
    {mode === "register" && <label>РРјСЏ<input value={name} onChange={e => setName(e.target.value)} required maxLength={80} autoComplete="name" /></label>}
    <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
    <label>РџР°СЂРѕР»СЊ<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={mode === "register" ? 10 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
    {mode === "register" && <small className="field-hint">РќРµ РјРµРЅРµРµ 10 СЃРёРјРІРѕР»РѕРІ.</small>}
    {error && <div className="form-error">{error}</div>}
    <button className="primary-button auth-submit" disabled={busy}>{busy ? "РџРѕРґРѕР¶РґРёС‚РµвЂ¦" : mode === "login" ? "Р’РѕР№С‚Рё" : "РЎРѕР·РґР°С‚СЊ Р°РєРєР°СѓРЅС‚"}</button>
    <button type="button" className="text-button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "РџРµСЂРІС‹Р№ СЂР°Р· РІ EQUA? РЎРѕР·РґР°С‚СЊ Р°РєРєР°СѓРЅС‚" : "РЈР¶Рµ РµСЃС‚СЊ Р°РєРєР°СѓРЅС‚? Р’РѕР№С‚Рё"}</button>
  </form></main>;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [page, setPage] = useState("overview");
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [timerTitle, setTimerTitle] = useState("Focus session");
  const [timerStarted, setTimerStarted] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);

  const refresh = useCallback(async (currentPage: string) => {
    if (!user) return;
    setLoading(true); setError("");
    try {
      if (currentPage === "overview" || currentPage === "analytics" || currentPage === "time") {
        const data = await api<Dashboard>("v1/dashboard");
        setDashboard(data);
      }
      if (resourceByPage[currentPage]) {
        const data = await api<Row[]>(`v1/${resourceByPage[currentPage]}`);
        setRows(data);
      }
    } catch (e) { setError(e instanceof Error ? e.message : "РќРµ СѓРґР°Р»РѕСЃСЊ Р·Р°РіСЂСѓР·РёС‚СЊ РґР°РЅРЅС‹Рµ"); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    api<{ user: User }>("v1/auth/me").then(result => setUser(result as unknown as User)).catch(() => setUser(null)).finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => { if (!user) return; const handle = window.setTimeout(() => { void refresh(page); }, 0); return () => window.clearTimeout(handle); }, [user, page, refresh]);
  useEffect(() => {
    if (timerStarted === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timerStarted]);

  const weeklyHours = (dashboard?.focusSecondsThisWeek ?? 0) / 3600;
  const chartBars = useMemo(() => {
    const values = Array(7).fill(0) as number[];
    for (const entry of dashboard?.timeEntries ?? []) {
      const day = new Date(entry.startedAt as string).getDay();
      values[(day + 6) % 7] += Number(entry.durationSec ?? 0);
    }
    const max = Math.max(...values, 1);
    return values.map(value => ({ value, height: Math.max(value ? 8 : 2, value / max * 100) }));
  }, [dashboard]);
  const activeNav = nav.find(item => item.id === page);
  const currentElapsed = timerStarted === null ? 0 : Math.floor((now - timerStarted) / 1000);

  async function createRecord(event: FormEvent) {
    event.preventDefault();
    const resource = resourceByPage[page];
    if (!resource) return;
    const field = page === "projects" ? "name" : "title";
    const payload: Record<string, unknown> = { [field]: title.trim() };
    if (description.trim()) payload[page === "ideas" || page === "notes" ? "content" : "description"] = description.trim();
    if (date) payload[page === "calendar" ? "startsAt" : page === "tasks" ? "dueDate" : "targetDate"] = new Date(date).toISOString();
    if (page === "events") payload.startsAt = new Date(date || Date.now()).toISOString();
    if (page === "tasks") { payload.status = "todo"; payload.priority = 2; }
    if (page === "goals" || page === "projects") payload.status = "active";
    if (page === "habits") payload.cadence = "daily";
    try {
      const endpoint = editingId ? "v1/" + resource + "/" + editingId : "v1/" + resource;
      await api(endpoint, { method: editingId ? "PATCH" : "POST", body: JSON.stringify(payload) });
      setModal(false); setEditingId(null); setTitle(""); setDescription(""); setDate(""); await refresh(page);
    } catch (e) { setError(e instanceof Error ? e.message : "РќРµ СѓРґР°Р»РѕСЃСЊ СЃРѕС…СЂР°РЅРёС‚СЊ Р·Р°РїРёСЃСЊ"); }
  }

  function editRecord(row: Row) {
    setEditingId(row.id);
    setTitle(String(row.title ?? row.name ?? ""));
    setDescription(String(row.description ?? row.content ?? ""));
    const rawDate = row.startsAt ?? row.dueDate ?? row.targetDate;
    setDate(rawDate ? new Date(String(rawDate)).toISOString().slice(0, 16) : "");
    setModal(true);
  }

  async function deleteRecord(id: string) {
    const resource = resourceByPage[page];
    if (!resource || !window.confirm("РЈРґР°Р»РёС‚СЊ СЌС‚Сѓ Р·Р°РїРёСЃСЊ?")) return;
    try { await api(`v1/${resource}/${id}`, { method: "DELETE" }); await refresh(page); }
    catch (e) { setError(e instanceof Error ? e.message : "РќРµ СѓРґР°Р»РѕСЃСЊ СѓРґР°Р»РёС‚СЊ Р·Р°РїРёСЃСЊ"); }
  }

  async function updateRecord(id: string, patch: Record<string, unknown>) {
    const resource = resourceByPage[page];
    if (!resource) return;
    try { await api("v1/" + resource + "/" + id, { method: "PATCH", body: JSON.stringify(patch) }); await refresh(page); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update record"); }
  }

  async function checkInHabit(id: string) {
    try { await api("v1/habits/" + id + "/check-in", { method: "POST", body: "{}" }); await refresh(page); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not check in habit"); }
  }

  async function stopTimer() {
    if (timerStarted === null) return;
    const endedAt = Date.now();
    const durationSec = Math.max(1, Math.floor((endedAt - timerStarted) / 1000));
    try {
      await api("v1/time", { method: "POST", body: JSON.stringify({ title: timerTitle, startedAt: new Date(timerStarted).toISOString(), endedAt: new Date(endedAt).toISOString(), durationSec, category: "focus" }) });
      setTimerStarted(null); await refresh(page);
    } catch (e) { setError(e instanceof Error ? e.message : "РќРµ СѓРґР°Р»РѕСЃСЊ СЃРѕС…СЂР°РЅРёС‚СЊ СЃРµСЃСЃРёСЋ"); }
  }

  async function logout() {
    try { await api("v1/auth/logout", { method: "POST", body: "{}" }); } finally { setUser(null); setDashboard(null); setRows([]); }
  }

  if (!authChecked) return <main className="loading-screen"><div className="brand-symbol">вњЈ</div><span>Equa</span></main>;
  if (!user) return <Login onLogin={setUser} />;

  const pageTitle = activeNav?.label ?? "Overview";
  const rowsTitle = (row: Row) => String(row.title ?? row.name ?? "Р‘РµР· РЅР°Р·РІР°РЅРёСЏ");
  const metricCards = [
    { label: "Projects in Progress", value: dashboard?.projectsActive ?? "вЂ”", icon: "в–±", color: "white", note: "РўРµРєСѓС‰РёРµ РїСЂРѕРµРєС‚С‹" },
    { label: "Completed Tasks", value: dashboard?.tasksCompleted ?? "вЂ”", icon: "вњ“", color: "purple", note: "Р’СЃРµРіРѕ Р·Р°РІРµСЂС€РµРЅРѕ" },
    { label: "Focus Hours", value: weeklyHours ? weeklyHours.toFixed(1) : "0", icon: "вЊ›", color: "gray", note: "Р—Р° РїРѕСЃР»РµРґРЅРёРµ 7 РґРЅРµР№" },
    { label: "Active Goals", value: dashboard?.goalsActive ?? "вЂ”", icon: "в—Ћ", color: "orange", note: "Р¦РµР»Рё РІ СЂР°Р±РѕС‚Рµ" },
  ];

  return <div className="app-shell">
    <aside className={mobileMenu ? "sidebar mobile-open" : "sidebar"}>
      <a className="brand" href="#" onClick={e => { e.preventDefault(); setPage("overview"); }}><span className="brand-symbol">вњЈ</span><span>Equa</span></a>
      {(["MAIN", "TOOLS", "PERSONAL"] as const).map(group => <div className="nav-group" key={group}>
        <div className="nav-caption">{group}</div>
        {nav.filter(item => item.group === group).map(item => <button key={item.id} className={page === item.id ? "nav-item active" : "nav-item"} onClick={() => { setPage(item.id); setMobileMenu(false); }}><span className="nav-icon">{item.icon}</span><span>{item.label}</span></button>)}
      </div>)}
      <div className="sidebar-bottom"><div className="profile"><div className="avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</div><div className="profile-copy"><strong>{user.name || "РњРѕР№ Р°РєРєР°СѓРЅС‚"}</strong><small>{user.email}</small></div></div><button className="logout-button" onClick={logout}><span>в‡Ґ</span><span>Logout</span></button></div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="РћС‚РєСЂС‹С‚СЊ РјРµРЅСЋ">в°</button>
        <label className="global-search"><span>вЊ•</span><input placeholder="Search or type a command" aria-label="РџРѕРёСЃРє" /><kbd>вЊ F</kbd></label>
        <div className="topbar-actions"><button className="new-project-button" onClick={() => { setPage("projects"); setEditingId(null); setTitle(""); setDescription(""); setDate(""); setModal(true); }}>пј‹ <span>New Project</span></button><button className="top-icon" aria-label="РЈРІРµРґРѕРјР»РµРЅРёСЏ">в™§</button><div className="user-avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</div></div>
      </header>

      <div className="content">
        {page === "overview" ? <>
          <section className="welcome-row"><div><h1>Hello, {user.name || user.email.split("@")[0]}!</h1><p>Your personal overview</p></div></section>
          <section className="overview-layout">
            <div className="overview-main">
              <div className="metrics-grid">{metricCards.map(card => <article className="metric-card" key={card.label}><div className="metric-top"><span className={`metric-icon ${card.color}`}>{card.icon}</span></div><div className="metric-value">{card.value}<small>{card.label === "Focus Hours" ? " hours" : ""}</small></div><div className="metric-note">{card.note}</div></article>)}</div>
              <article className="panel productivity-panel"><div className="panel-heading"><div><h2>Productivity Trends</h2><p>Daily focus time В· last 7 days</p></div><span className="panel-badge">{weeklyHours.toFixed(1)} h this week</span></div><div className="trend-body"><div className="trend-summary"><strong>{weeklyHours.toFixed(1)}<small> h</small></strong><span>logged this week</span><small className="subtle-note">РќР° РѕСЃРЅРѕРІРµ СЃРѕС…СЂР°РЅС‘РЅРЅС‹С… СЃРµСЃСЃРёР№</small></div><div className="chart">{chartBars.map((bar, index) => <div className="chart-column" key={index}><div className="chart-track"><span style={{ height: `${bar.height}%` }} /></div><small>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</small></div>)}</div></div></article>
              <div className="bottom-grid">
                <article className="timer-card"><div className="timer-heading"><span>Time Tracker</span><span className="timer-controls">{timerStarted === null ? <button className="timer-start" onClick={() => setTimerStarted(Date.now())}>в–¶</button> : <button className="timer-stop" onClick={stopTimer}>в– </button>}</span></div><input className="timer-name" value={timerTitle} onChange={e => setTimerTitle(e.target.value)} aria-label="РќР°Р·РІР°РЅРёРµ СЃРµСЃСЃРёРё" /><div className="timer-dial"><div className="timer-number">{new Date(currentElapsed * 1000).toISOString().slice(11, 19)}</div></div><small>{timerStarted === null ? "Р“РѕС‚РѕРІ Рє РЅРѕРІРѕР№ СЃРµСЃСЃРёРё" : "РЎРµСЃСЃРёСЏ РёРґС‘С‚ В· РѕСЃС‚Р°РЅРѕРІРё, С‡С‚РѕР±С‹ СЃРѕС…СЂР°РЅРёС‚СЊ"}</small></article>
                <article className="panel reminders-panel"><div className="panel-heading"><div><h2>Reminders</h2><p>Upcoming events</p></div><button className="link-button" onClick={() => setPage("calendar")}>Calendar в†’</button></div>{dashboard?.upcoming?.length ? dashboard.upcoming.slice(0, 2).map(event => <div className="reminder-item" key={event.id}><strong>{rowsTitle(event)}</strong><span>{new Date(event.startsAt as string).toLocaleString()}</span></div>) : <div className="empty-inline">РџСЂРµРґСЃС‚РѕСЏС‰РёС… СЃРѕР±С‹С‚РёР№ РїРѕРєР° РЅРµС‚.</div>}</article>
              </div>
            </div>
            <aside className="overview-side"><article className="panel balance-panel"><h2>Focus this week</h2><div className="focus-ring" style={{ "--ring": weeklyHours > 0 ? "100%" : "0%" } as React.CSSProperties}><div><strong>{duration(dashboard?.focusSecondsThisWeek ?? 0)}</strong><small>recorded</small></div></div><p>РЎСѓРјРјР°СЂРЅРѕРµ РІСЂРµРјСЏ РїРѕ СЃРѕС…СЂР°РЅС‘РЅРЅС‹Рј СЃРµСЃСЃРёСЏРј.</p><div className="balance-legend"><span><i /> Focus sessions</span><strong>{dashboard?.timeEntries?.length ?? 0}</strong></div><div className="balance-legend"><span><i className="muted-dot" /> Active habits</span><strong>{dashboard?.habitsActive ?? 0}</strong></div></article><article className="insight-card"><div className="insight-label">вњ§ EQUA INSIGHTS</div><h3>AI Insights</h3><p>Р—РґРµСЃСЊ РїРѕСЏРІСЏС‚СЃСЏ СЂРµРєРѕРјРµРЅРґР°С†РёРё РЅР° РѕСЃРЅРѕРІРµ С‚РІРѕРёС… СЂРµР°Р»СЊРЅС‹С… Р·Р°РґР°С‡ Рё Р°РєС‚РёРІРЅРѕСЃС‚Рё. AI-РїСЂРѕРІР°Р№РґРµСЂ РµС‰С‘ РЅРµ РїРѕРґРєР»СЋС‡С‘РЅ.</p><button onClick={() => setPage("insights")}>РџРѕРґСЂРѕР±РЅРµРµ</button></article></aside>
          </section>
        </> : <>
          <section className="module-heading"><div><div className="section-kicker">EQUA WORKSPACE</div><h1>{pageTitle}</h1><p>РўРІРѕРё РґР°РЅРЅС‹Рµ, СЃРѕС…СЂР°РЅС‘РЅРЅС‹Рµ РІ Р»РёС‡РЅРѕРј РїСЂРѕСЃС‚СЂР°РЅСЃС‚РІРµ.</p></div>{page !== "insights" && page !== "analytics" && <button className="new-project-button" onClick={() => setModal(true)}>пј‹ <span>New {page === "projects" ? "Project" : "Entry"}</span></button>}</section>
          {page === "insights" ? <article className="panel empty-state"><div className="empty-icon">вњ§</div><h2>AI Insights РµС‰С‘ РЅРµ РїРѕРґРєР»СЋС‡С‘РЅ</h2><p>РќРёРєР°РєРёРµ СЂРµРєРѕРјРµРЅРґР°С†РёРё РЅРµ РіРµРЅРµСЂРёСЂСѓСЋС‚СЃСЏ Рё РЅРµ РїРѕРєР°Р·С‹РІР°СЋС‚СЃСЏ РєР°Рє СЂРµР°Р»СЊРЅС‹Рµ, РїРѕРєР° РЅРµ РЅР°СЃС‚СЂРѕРµРЅ AI-РїСЂРѕРІР°Р№РґРµСЂ.</p></article>
          : page === "analytics" ? <div className="metrics-grid analytics-metrics">{metricCards.map(card => <article className="metric-card" key={card.label}><div className="metric-top"><span>{card.label}</span></div><div className="metric-value">{card.value}</div><div className="metric-note">{card.note}</div></article>)}</div>
          : page === "time" ? <div className="time-page-grid"><article className="timer-card large-timer"><div className="timer-heading"><span>Time Tracker</span>{timerStarted === null ? <button className="timer-start" onClick={() => setTimerStarted(Date.now())}>в–¶ Start</button> : <button className="timer-stop" onClick={stopTimer}>в–  Stop & Save</button>}</div><input className="timer-name" value={timerTitle} onChange={e => setTimerTitle(e.target.value)} /><div className="large-clock">{new Date(currentElapsed * 1000).toISOString().slice(11, 19)}</div><p>РЎРµСЃСЃРёСЏ СЃРѕС…СЂР°РЅСЏРµС‚СЃСЏ РІ РёСЃС‚РѕСЂРёСЋ РїРѕСЃР»Рµ РѕСЃС‚Р°РЅРѕРІРєРё.</p></article><article className="panel"><h2>Recent sessions</h2>{(dashboard?.timeEntries ?? []).length ? dashboard!.timeEntries.slice().reverse().map(entry => <div className="record-row" key={entry.id}><strong>{rowsTitle(entry)}</strong><span>{duration(Number(entry.durationSec ?? 0))}</span></div>) : <div className="empty-inline">РЎРѕС…СЂР°РЅС‘РЅРЅС‹С… СЃРµСЃСЃРёР№ РїРѕРєР° РЅРµС‚.</div>}</article></div>
          : <article className="panel records-panel">{loading ? <div className="empty-state">Р—Р°РіСЂСѓР·РєР°вЂ¦</div> : rows.length ? rows.map(row => <div className="record-row" key={row.id}><div><strong>{rowsTitle(row)}</strong><small>{String(row.description ?? row.content ?? row.status ?? "")}</small></div><div className="record-actions">{page === "tasks" && row.status !== "completed" && <button className="record-action" onClick={() => updateRecord(row.id, { status: "completed", completedAt: new Date().toISOString() })}>Complete</button>}{page === "tasks" && row.status === "completed" && <span className="record-done">Completed</span>}{page === "habits" && <button className="record-action" onClick={() => checkInHabit(row.id)}>Check in</button>}{page === "goals" && <button className="record-action" onClick={() => updateRecord(row.id, { progress: Math.min(100, Number(row.progress ?? 0) + 10) })}>{String(row.progress ?? 0)}% · +10%</button>}<button className="record-action" onClick={() => editRecord(row)}>Edit</button><button className="delete-button" onClick={() => deleteRecord(row.id)} aria-label="Delete">×</button></div></div>) : <div className="empty-state"><div className="empty-icon">{activeNav?.icon}</div><h2>РџРѕРєР° Р·РґРµСЃСЊ РїСѓСЃС‚Рѕ</h2><p>Р”РѕР±Р°РІСЊ РїРµСЂРІСѓСЋ Р·Р°РїРёСЃСЊ. Р—РґРµСЃСЊ Р±СѓРґСѓС‚ РѕС‚РѕР±СЂР°Р¶Р°С‚СЊСЃСЏ С‚РѕР»СЊРєРѕ С‚РІРѕРё СЂРµР°Р»СЊРЅС‹Рµ РґР°РЅРЅС‹Рµ.</p><button className="new-project-button" onClick={() => setModal(true)}>пј‹ <span>РЎРѕР·РґР°С‚СЊ Р·Р°РїРёСЃСЊ</span></button></div>}</article>}
        </>}
        {error && <div className="global-error" role="alert">{error}<button onClick={() => setError("")}>Г—</button></div>}
        <footer className="footer-note">EQUA <span>В·</span> Personal Operating System</footer>
      </div>
    </main>

    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false); }}><form className="entry-modal" onSubmit={createRecord}><div className="modal-head"><h2>РќРѕРІР°СЏ Р·Р°РїРёСЃСЊ</h2><button type="button" onClick={() => setModal(false)}>Г—</button></div><label>{page === "projects" ? "РќР°Р·РІР°РЅРёРµ РїСЂРѕРµРєС‚Р°" : "РќР°Р·РІР°РЅРёРµ"}<input autoFocus required value={title} onChange={e => setTitle(e.target.value)} maxLength={160} /></label><label>РћРїРёСЃР°РЅРёРµ<textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} maxLength={3000} /></label>{["calendar", "tasks", "goals", "projects"].includes(page) && <label>Р”Р°С‚Р°<input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} /></label>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(false)}>РћС‚РјРµРЅР°</button><button className="new-project-button">РЎРѕС…СЂР°РЅРёС‚СЊ</button></div></form></div>}
    <nav className="mobile-nav">{["overview", "projects", "calendar", "tasks", "goals"].map(id => { const item = nav.find(n => n.id === id)!; return <button key={id} className={page === id ? "mobile-nav-item active" : "mobile-nav-item"} onClick={() => setPage(id)}><span>{item.icon}</span><small>{item.label}</small></button>; })}<button className="mobile-nav-item" onClick={() => setMobileMenu(true)}><span>В·В·В·</span><small>More</small></button></nav>
  </div>;
}
