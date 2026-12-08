const navigation = [
  { label: "Обзор", icon: "▦", active: true },
  { label: "Цели", icon: "◎" },
  { label: "Задачи", icon: "☷" },
  { label: "Проекты", icon: "◇" },
  { label: "Привычки", icon: "↗" },
  { label: "Идеи", icon: "✧" },
  { label: "Образование", icon: "▤" },
  { label: "База знаний", icon: "▧" },
  { label: "Календарь", icon: "▦" },
  { label: "Аналитика", icon: "⌁" },
];

const metrics = [
  { label: "Активные цели", value: "12", note: "4 на этот квартал", icon: "◎", tone: "violet" },
  { label: "Привычки сегодня", value: "5 / 7", note: "71% выполнения", icon: "↗", tone: "green" },
  { label: "Активные проекты", value: "4", note: "2 в работе сейчас", icon: "◇", tone: "blue" },
  { label: "Часы обучения", value: "18.5", note: "За последние 7 дней", icon: "▤", tone: "amber" },
];

const goals = [
  { title: "Подготовка к IELTS", category: "Образование", progress: 42, color: "purple", date: "30 июня 2027" },
  { title: "SAT Math — 800 баллов", category: "Образование", progress: 18, color: "blue", date: "Август 2027" },
  { title: "Развитие в AI / ML", category: "Карьера", progress: 26, color: "green", date: "Декабрь 2027" },
];

const activity = [
  { title: "Повторить 30 английских слов", meta: "Образование · Сегодня", state: "Сегодня" },
  { title: "Разобрать тему по математике", meta: "SAT Math · Сегодня", state: "В работе" },
  { title: "Записать новые идеи", meta: "Личное · Вчера", state: "Открыто" },
];

export default function Home() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="EQUA home">
          <span className="brand-mark">E</span>
          <span><strong>EQUA</strong><small>PERSONAL OS</small></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <div className="sidebar-search"><span>⌕</span><span>Быстрый поиск</span><kbd>⌘ K</kbd></div>
        <nav className="nav-list" aria-label="Основная навигация">
          {navigation.map((item) => (
            <a className={item.active ? "nav-item active" : "nav-item"} href="#" key={item.label}>
              <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
              {item.label === "Задачи" && <span className="nav-count">8</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-divider" />
          <a className="nav-item" href="#"><span className="nav-icon">⚙</span><span>Настройки</span></a>
          <div className="profile">
            <div className="avatar">S</div>
            <div className="profile-copy"><strong>Мой аккаунт</strong><small>Личное пространство</small></div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">Workspace <span>/</span> <strong>Обзор</strong></div>
          <div className="topbar-actions">
            <label className="global-search"><span>⌕</span><input aria-label="Поиск" placeholder="Поиск по EQUA..." /><kbd>⌘ K</kbd></label>
            <button className="icon-button" aria-label="Уведомления">♧<i /></button>
            <button className="language-button">RU <span>⌄</span></button>
          </div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div><div className="eyebrow">ПОНЕДЕЛЬНИК, 8 ДЕКАБРЯ 2026</div><h1>Твой личный обзор</h1><p>Собирай цели, знания и проекты в одной системе.</p></div>
            <button className="primary-button">＋ Новая запись</button>
          </section>

          <section className="metrics-grid" aria-label="Ключевые показатели">
            {metrics.map((metric) => (
              <article className="metric-card" key={metric.label}>
                <div className="metric-top"><span>{metric.label}</span><span className={`metric-icon ${metric.tone}`}>{metric.icon}</span></div>
                <div className="metric-value">{metric.value}</div><div className="metric-note">{metric.note}</div>
              </article>
            ))}
          </section>

          <section className="dashboard-grid">
            <article className="panel goals-panel">
              <div className="panel-heading"><div><div className="eyebrow">ФОКУС И ПРОГРЕСС</div><h2>Главные цели</h2></div><a href="#">Все цели <span>→</span></a></div>
              <div className="goal-list">
                {goals.map((goal) => (
                  <div className="goal-row" key={goal.title}>
                    <div className="goal-info"><div><strong>{goal.title}</strong><span>{goal.category}</span></div><small>{goal.date}</small></div>
                    <div className="progress-line"><span className={goal.color} style={{ width: `${goal.progress}%` }} /></div>
                    <div className="progress-label">{goal.progress}%</div>
                  </div>
                ))}
              </div>
            </article>

            <article className="panel focus-panel">
              <div className="panel-heading"><div><div className="eyebrow">НЕДЕЛЬНАЯ АКТИВНОСТЬ</div><h2>Ритм недели</h2></div><button className="select-button">7 дней⌄</button></div>
              <div className="chart" aria-label="График активности за неделю">
                {[42, 68, 51, 86, 61, 94, 37].map((height, index) => (
                  <div className="chart-column" key={index}><div className="chart-track"><span style={{ height: `${height}%` }} /></div><small>{["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][index]}</small></div>
                ))}
              </div>
              <div className="chart-footer"><span><i /> Выполненные задачи</span><strong>24 <small>за неделю</small></strong></div>
            </article>
          </section>

          <section className="dashboard-grid lower-grid">
            <article className="panel activity-panel">
              <div className="panel-heading"><div><div className="eyebrow">ПЛАН НА СЕГОДНЯ</div><h2>Следующие действия</h2></div><a href="#">Открыть задачи <span>→</span></a></div>
              <div className="activity-list">
                {activity.map((item) => <div className="activity-row" key={item.title}><span className="task-check" /><div><strong>{item.title}</strong><small>{item.meta}</small></div><span className="activity-state">{item.state}</span></div>)}
              </div>
            </article>
            <article className="panel quick-panel">
              <div className="panel-heading"><div><div className="eyebrow">БЫСТРЫЙ ДОСТУП</div><h2>Твоё пространство</h2></div></div>
              <div className="quick-links">
                <a href="#"><span className="quick-icon violet">✧</span><span><strong>Идеи и заметки</strong><small>Сохраняй мысли и находки</small></span><b>→</b></a>
                <a href="#"><span className="quick-icon blue">▤</span><span><strong>База знаний</strong><small>Твои материалы и конспекты</small></span><b>→</b></a>
                <a href="#"><span className="quick-icon green">◇</span><span><strong>Проекты</strong><small>Планы и текущая работа</small></span><b>→</b></a>
              </div>
            </article>
          </section>
          <footer className="footer-note">EQUA <span>·</span> Личная система управления жизнью и развитием</footer>
        </div>
      </main>
    </div>
  );
}