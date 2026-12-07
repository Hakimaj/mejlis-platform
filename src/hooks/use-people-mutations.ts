import { useMutation, useQueryClient } from '@tanstack/react-query';
import { peopleApi } from '@/api/people';
import { queryKeys } from './use-api-queries';
import type { PersonInput, PositionInput } from '@/types/api';

export function usePeopleMutations(personId?: string) {
  const qc = useQueryClient();
  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: ['people'] });
    void qc.invalidateQueries({ queryKey: ['institutions'] });
    if (personId) {
      void qc.invalidateQueries({ queryKey: queryKeys.personDetail(personId) });
    }
  };

  const createPerson = useMutation({
    mutationFn: (input: PersonInput) => peopleApi.create(input),
    onSuccess: invalidateAll,
  });

  const updatePerson = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<PersonInput> }) =>
      peopleApi.update(id, input),
    onSuccess: invalidateAll,
  });

  const removePerson = useMutation({
    mutationFn: (id: string) => peopleApi.remove(id),
    onSuccess: invalidateAll,
  });

  const addPosition = useMutation({
    mutationFn: ({ id, input }: { id: string; input: PositionInput }) =>
      peopleApi.addPosition(id, input),
    onSuccess: invalidateAll,
  });

  const updatePosition = useMutation({
    mutationFn: ({ positionId, input }: { positionId: string; input: Partial<PositionInput> }) =>
      peopleApi.updatePosition(positionId, input),
    onSuccess: invalidateAll,
  });

  const removePosition = useMutation({
    mutationFn: (positionId: string) => peopleApi.removePosition(positionId),
    onSuccess: invalidateAll,
  });

  return {
    createPerson,
    updatePerson,
    removePerson,
    addPosition,
    updatePosition,
    removePosition,
  };
}
