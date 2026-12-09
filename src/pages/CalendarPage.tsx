import PersonalEntityPage, { type EntityConfig } from '../components/PersonalEntityPage';
const config: EntityConfig = { resource: 'calendar', title: 'Calendar', primary: 'title', fields: [{ name: 'title', label: 'Event', required: true }, { name: 'description', label: 'Description', kind: 'textarea' }, { name: 'startsAt', label: 'Starts', kind: 'datetime-local', required: true }, { name: 'endsAt', label: 'Ends', kind: 'datetime-local', required: true }] };
export default function CalendarPage() { return <PersonalEntityPage config={config} />; }
