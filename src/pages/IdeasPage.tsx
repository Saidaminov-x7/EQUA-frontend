import PersonalEntityPage, { type EntityConfig } from '../components/PersonalEntityPage';
const config: EntityConfig = { resource: 'ideas', title: 'Ideas', primary: 'title', fields: [{ name: 'title', label: 'Idea', required: true }, { name: 'content', label: 'Content', kind: 'textarea', required: true }] };
export default function IdeasPage() { return <PersonalEntityPage config={config} />; }
