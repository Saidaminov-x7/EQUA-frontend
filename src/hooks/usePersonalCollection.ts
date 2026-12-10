import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { PersonalRecord } from '../lib/personalCrudApi';

type PersonalApi<T extends PersonalRecord> = {
  list: () => Promise<T[]>;
  create: (value: Partial<T>) => Promise<T>;
  update: (id: string, value: Partial<T>) => Promise<T>;
  remove: (id: string) => Promise<void>;
};

export function usePersonalCollection<T extends PersonalRecord>(resource: string, api: PersonalApi<T>) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: [resource], queryFn: api.list });
  const save = useMutation({
    mutationFn: ({ id, value }: { id?: string; value: Partial<T> }) => id ? api.update(id, value) : api.create(value),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: [resource] }); },
    onError: () => toast.error('Could not save changes'),
  });
  const remove = useMutation({
    mutationFn: api.remove,
    onSuccess: async () => { await client.invalidateQueries({ queryKey: [resource] }); toast.success('Deleted'); },
    onError: () => toast.error('Could not delete item'),
  });
  return { query, save, remove };
}
