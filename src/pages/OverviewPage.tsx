import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { CheckCheck, CircleDot, Clock3, FolderKanban } from 'lucide-react';
import Layout from '../components/Layout';
import { Card } from '../components/ui';
import { api } from '../lib/axios';
import { useAuth } from '../hooks/useAuth';

type OverviewData = {
  metrics: { activeGoals: number; openTasks: number; activeHabits: number; focusSecondsToday: number };
  productivity: { totalFocusSeconds: number; weekDeltaPercent: number; dailyFocus: Array<{ date: string; seconds: number }> };
  balance: { workSeconds: number; lifeSeconds: number; totalSeconds: number };
  reminders: Array<{ id: string; title: string; description?: string | null; startsAt: string; endsAt: string }>;
};
const hours = (seconds = 0) => (seconds / 3600).toFixed(seconds < 3600 ? 1 : 0);
const formatClock = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}`;
const colors = ['#f4f4f5', '#8065f2', '#5b4a98', '#8065f2', 'url(#equa-stripe)', '#9a85ff', '#f4f4f5'];

export default function OverviewPage() {
  const { user } = useAuth();
  const [reminderIndex, setReminderIndex] = useState(0);
  const query = useQuery({ queryKey: ['personal-overview'], queryFn: async () => (await api.get<OverviewData>('/analytics/overview')).data, refetchInterval: 60_000 });
  const data = query.data;
  const metrics = data?.metrics;
  const focus = data?.productivity;
  const balance = data?.balance;
  const reminders = data?.reminders ?? [];
  const currentReminder = reminders.length ? reminders[reminderIndex % reminders.length] : undefined;
  const donut = balance?.totalSeconds ? [{ name: 'Work', value: balance.workSeconds }, { name: 'Life', value: balance.lifeSeconds }] : [];
  const share = (value: number) => balance?.totalSeconds ? Math.round((value / balance.totalSeconds) * 100) : 0;

  return <Layout title="Overview">
    <div className="equa-overview mx-auto max-w-[1320px] space-y-6">
      <header><h1 className="text-3xl font-medium text-app">Hello, {user?.name?.split(' ')[0] || 'there'}!</h1><p className="mt-1 text-muted">Here’s your weekly overview</p></header>
      {query.isError && <p role="alert" className="rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-500">Could not load personal metrics. Check your connection and refresh.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={<FolderKanban />} iconClass="bg-white text-black" value={metrics?.activeGoals ?? '—'} label="Active Goals" />
        <Metric icon={<CheckCheck />} iconClass="bg-[#8065f2] text-white" value={metrics?.openTasks ?? '—'} label="Open Tasks" />
        <Metric icon={<Clock3 />} iconClass="bg-[#292929] text-white" value={hours(focus?.totalFocusSeconds)} label="Focus Hours This Week" />
        <Metric icon={<CircleDot />} iconClass="bg-[#292929] text-[#f47718]" value={metrics?.activeHabits ?? '—'} label="Active Habits" dots />
      </div>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_252px]">
        <div className="space-y-3">
          <Card padding="lg" className="rounded-[var(--radius-card)] border-0 bg-[#101010] text-white shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-lg font-medium">Productivity Trends</h2><p className="mt-1 text-sm text-white/55">Daily focus hours</p><div className="mt-6 rounded-2xl bg-white/[.08] px-4 py-3"><strong className="text-4xl font-normal">{hours(focus?.totalFocusSeconds)}<small className="ml-1 text-base">h</small></strong><p className="mt-1 text-xs text-white/60">logged this week</p><span className="mt-2 inline-flex rounded-full bg-emerald-500/15 px-2 py-1 text-[11px] text-emerald-300">+{focus?.weekDeltaPercent ?? 0}% vs last week</span></div></div>
              <div className="h-44 min-w-[260px] flex-1 pt-2"><ResponsiveContainer width="100%" height="100%"><BarChart data={(focus?.dailyFocus ?? []).map((item) => ({ ...item, hours: item.seconds / 3600, day: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(`${item.date}T12:00:00Z`)) }))} barCategoryGap="13%"><defs><pattern id="equa-stripe" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="3" height="8" fill="#b6a6ff" /></pattern></defs><XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#858585', fontSize: 11 }} /><Tooltip cursor={false} contentStyle={{ background: '#242424', border: '1px solid #444', borderRadius: 12 }} formatter={(value) => [`${Number(value).toFixed(1)} h`, 'Focus']} /><Bar dataKey="hours" radius={[24, 24, 24, 24]} maxBarSize={52}>{(focus?.dailyFocus ?? []).map((_, index) => <Cell key={index} fill={colors[index]} />)}</Bar></BarChart></ResponsiveContainer></div></div>
          </Card>
          <div className="grid gap-3 md:grid-cols-[.8fr_1.2fr]">
            <Link to="/time-tracker"><Card padding="lg" className="h-full rounded-[var(--radius-card)] border-0 bg-white text-black shadow-card"><div className="flex items-center justify-between"><h2 className="font-semibold">Time Tracker</h2><span className="rounded-full bg-black p-2 text-white"><CircleDot size={17} /></span></div><div className="relative mx-auto mt-4 grid h-40 w-56 place-items-center"><svg viewBox="0 0 220 130" className="absolute inset-0 h-full w-full"><path d="M20 110 A90 90 0 0 1 200 110" fill="none" stroke="#e5e5e5" strokeWidth="11" strokeLinecap="round"/><path d="M20 110 A90 90 0 0 1 200 110" fill="none" stroke="#f47718" strokeWidth="11" strokeLinecap="round" strokeDasharray="282" strokeDashoffset="90"/></svg><span className="mt-12 text-4xl font-medium">{formatClock(metrics?.focusSecondsToday ?? 0)}</span></div></Card></Link>
            <Card padding="lg" className="rounded-[var(--radius-card)] border-0 bg-[#101010] text-white shadow-card"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Reminders</h2><p className="mt-1 text-sm text-white/50">What’s coming up next:</p></div><div className="flex gap-2"><button className="equa-round-control" aria-label="Previous reminder" onClick={() => setReminderIndex((index) => Math.max(0, index - 1))}>‹</button><button className="equa-round-control" aria-label="Next reminder" onClick={() => setReminderIndex((index) => index + 1)}>›</button></div></div><div className="mt-4 rounded-2xl bg-[#242424] p-4">{currentReminder ? <><h3 className="font-medium">{currentReminder.title}</h3><p className="mt-1 line-clamp-2 text-sm text-white/60">{currentReminder.description || 'Upcoming event'}</p><span className="mt-3 inline-flex items-center gap-2"><span className="rounded-md bg-[#f47718] px-2 py-1 text-xs">Work</span><time className="text-xs text-white/70">{new Date(currentReminder.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></span></> : <p className="py-3 text-sm text-white/60">No upcoming events</p>}</div></Card>
          </div>
        </div>
        <div className="space-y-3">
          <Card padding="lg" className="rounded-[var(--radius-card)] border-0 bg-[#101010] text-white shadow-card"><h2 className="text-center font-semibold">Work-Life Balance</h2><div className="relative mx-auto mt-2 h-44 w-full">{donut.length === 0 ? <svg viewBox="0 0 160 160" className="mx-auto h-full" aria-label="No work or life time logged"><circle cx="80" cy="80" r="60" fill="none" stroke="#343434" strokeWidth="18" /></svg> : <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={donut} dataKey="value" nameKey="name" innerRadius="67%" outerRadius="88%" paddingAngle={4} stroke="none" isAnimationActive={false}>{donut.map((_, i) => <Cell key={i} fill={i === 0 ? '#e8e1ff' : '#8065f2'} />)}</Pie><Tooltip contentStyle={{ background: '#242424', border: '1px solid #444', borderRadius: 10 }} /></PieChart></ResponsiveContainer>}<span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center text-xs leading-tight text-white/80">{donut.length ? 'Balance' : 'No data'}<small className="text-[10px] text-white/50">This week</small></span></div><div className="space-y-3">{[['Work', share(balance?.workSeconds ?? 0), '#e8e1ff'], ['Life', share(balance?.lifeSeconds ?? 0), '#8065f2']].map(([label, percent, color]) => <div key={String(label)} className="flex items-center gap-2 text-sm text-white/65"><i className="size-3 rounded-sm" style={{ background: String(color) }} />{label}<span className="ml-auto text-white">{percent}%</span></div>)}</div></Card>
          <Card padding="lg" className="rounded-[var(--radius-card)] border-0 bg-gradient-to-br from-[#8065f2] to-[#5140a9] text-white shadow-card"><span className="inline-flex rounded-full border border-white/30 px-3 py-1 text-xs">✦ AI Insights</span><p className="mt-4 rounded-2xl bg-white p-4 text-sm leading-relaxed text-[#171717]">Your week is taking shape. <strong>Protect focus time</strong> by keeping one priority task at the top of your list.</p><Link to="/ai-insights" className="mt-4 block rounded-full bg-[#171717] px-4 py-3 text-center text-sm font-semibold">Ignore</Link><Link to="/calendar" className="mt-2 block rounded-full bg-white px-4 py-3 text-center text-sm font-semibold text-black">Reschedule</Link></Card>
        </div>
      </div>
    </div>
  </Layout>;
}

function Metric({ icon, iconClass, value, label, dots }: { icon: React.ReactNode; iconClass: string; value: string | number; label: string; dots?: boolean }) {
  return <Card padding="lg" className="min-h-[152px] rounded-[var(--radius-card)] border-0 bg-[#101010] text-white shadow-card"><span className={`inline-grid size-10 place-items-center rounded-xl ${iconClass}`}>{icon}</span><div className="mt-3 flex items-baseline gap-2"><strong className="text-4xl font-normal">{value}</strong></div><p className="mt-1 text-sm text-white/55">{label}</p>{dots && <div className="mt-2 flex gap-1">{Array.from({ length: 16 }, (_, index) => <i key={index} className={`size-2 rounded-full ${index < 8 ? 'bg-[#f47718]' : 'bg-[#373737]'}`} />)}</div>}</Card>;
}
