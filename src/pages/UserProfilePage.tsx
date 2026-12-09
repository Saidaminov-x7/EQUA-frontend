import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Layout';
import { Button, Card } from '../components/ui';
import { getAdminUserByIdApi, blockUserApi, unblockUserApi, getUserActivityApi, getUserSessionsApi, revokeUserSessionApi } from '../lib/usersApi';

export default function UserProfilePage() {
  const { id = '' } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const client = useQueryClient();
  const user = useQuery({ queryKey: ['admin', 'user', id], queryFn: () => getAdminUserByIdApi(id), enabled: Boolean(id) });
  const activity = useQuery({ queryKey: ['admin', 'user', id, 'activity'], queryFn: () => getUserActivityApi(id), enabled: Boolean(id) });
  const sessions = useQuery({ queryKey: ['admin', 'user', id, 'sessions'], queryFn: () => getUserSessionsApi(id), enabled: Boolean(id) });
  const block = useMutation({ mutationFn: () => blockUserApi(id, 'Blocked by administrator'), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'user', id] }); toast.success('Account blocked'); } });
  const unblock = useMutation({ mutationFn: () => unblockUserApi(id), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'user', id] }); toast.success('Account unblocked'); } });
  const revoke = useMutation({ mutationFn: (sessionId: string) => revokeUserSessionApi(id, sessionId), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'user', id, 'sessions'] }); toast.success('Session revoked'); } });
  const person = user.data;
  return <Layout title={person?.name || t('users.title')}><div className="admin-page-full-width space-y-5"><Link to="/users" className="text-sm text-muted hover:text-app">← {t('users.title')}</Link>{user.isLoading ? <Card padding="lg">Loading…</Card> : user.isError || !person ? <Card padding="lg" role="alert">{t('users.userMissing')}</Card> : <><Card padding="lg" className="rounded-[var(--radius-card)]"><div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-semibold text-app">{person.name}</h1><p className="mt-1 text-sm text-muted">{person.email} · {person.phone}</p></div>{person.isBlocked ? <Button type="button" variant="outline" disabled={unblock.isPending} onClick={() => unblock.mutate()}>Unblock</Button> : <Button type="button" variant="danger" disabled={block.isPending} onClick={() => block.mutate()}>Block</Button>}</div><dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3"><div><dt className="text-muted">Role</dt><dd className="mt-1 text-app">{person.adminRole || person.role}</dd></div><div><dt className="text-muted">Status</dt><dd className="mt-1 text-app">{person.isBlocked ? 'Blocked' : 'Active'}</dd></div><div><dt className="text-muted">Created</dt><dd className="mt-1 text-app">{new Date(person.createdAt).toLocaleString()}</dd></div></dl></Card><div className="grid gap-4 md:grid-cols-2"><Card padding="lg" className="rounded-[var(--radius-card)]"><h2 className="font-semibold">Recent activity</h2>{activity.data?.items?.length ? <ul className="mt-4 space-y-3">{activity.data.items.map((item) => <li key={item.id} className="border-b border-app pb-3 text-sm"><strong className="text-app">{item.action}</strong><span className="ml-2 text-muted">{new Date(item.createdAt).toLocaleString()}</span></li>)}</ul> : <p className="mt-4 text-sm text-muted">No activity recorded</p>}</Card><Card padding="lg" className="rounded-[var(--radius-card)]"><h2 className="font-semibold">Sessions</h2>{sessions.data?.length ? <ul className="mt-4 space-y-3">{sessions.data.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 border-b border-app pb-3 text-sm"><span className="min-w-0 truncate text-muted">{item.userAgent || 'Unknown device'}</span><Button type="button" variant="outline" size="sm" disabled={revoke.isPending} onClick={() => revoke.mutate(item.id)}>Revoke</Button></li>)}</ul> : <p className="mt-4 text-sm text-muted">No active sessions</p>}</Card></div></>}</div></Layout>;
}
