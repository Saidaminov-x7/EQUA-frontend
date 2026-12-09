import PersonalEntityPage, { type EntityConfig } from '../components/PersonalEntityPage';
const config: EntityConfig = { resource: 'projects', title: 'Projects', primary: 'name', fields: [{ name: 'name', label: 'Project', required: true }, { name: 'description', label: 'Description', kind: 'textarea' }, { name: 'status', label: 'Status', kind: 'select', options: ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED'] }] };
export default function ProjectsPage() { return <PersonalEntityPage config={config} />; }
