import PersonalEntityPage, { type EntityConfig } from '../components/PersonalEntityPage';
const config: EntityConfig = { resource: 'habits', title: 'Habits', primary: 'title', checkIns: true, fields: [{ name: 'title', label: 'Habit', required: true }, { name: 'cadence', label: 'Cadence', kind: 'select', options: ['DAILY', 'WEEKLY', 'CUSTOM'] }, { name: 'status', label: 'Status', kind: 'select', options: ['ACTIVE', 'ARCHIVED'] }] };
export default function HabitsPage() { return <PersonalEntityPage config={config} />; }
