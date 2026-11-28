import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { HorsePayload } from '../../api/horses';
import { createHorse, fetchHorses, updateHorse } from '../../api/horses';
import type { ApiError } from '../../api/http';
import type { Horse } from '../../api/schemas';

export const horseKeys = {
  all: ['horses'] as const,
};

export interface HorsesQueryData {
  horses: Horse[];
  skipped: number;
}

export function useHorses(timeoutMs?: number) {
  return useQuery<HorsesQueryData>({
    queryKey: horseKeys.all,
    queryFn: ({ signal }) => fetchHorses(signal, timeoutMs),
  });
}

export function useCreateHorse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: HorsePayload) => createHorse(payload),
    retry: false,
    onSuccess: (horse) => {
      queryClient.setQueryData<HorsesQueryData>(horseKeys.all, (current) =>
        current
          ? { ...current, horses: [...current.horses, horse] }
          : { horses: [horse], skipped: 0 },
      );
    },
    onError: (error: ApiError) => {
      if (error.kind === 'timeout' || error.kind === 'network') {
        void queryClient.invalidateQueries({ queryKey: horseKeys.all });
      }
    },
  });
}

export function useUpdateHorse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: HorsePayload }) =>
      updateHorse(id, payload),
    retry: false,
    onSuccess: (horse) => {
      queryClient.setQueryData<HorsesQueryData>(horseKeys.all, (current) =>
        current
          ? {
              ...current,
              horses: current.horses.map((item) =>
                item.id === horse.id ? horse : item,
              ),
            }
          : current,
      );
    },
    onError: (error: ApiError) => {
      if (error.kind === 'timeout' || error.kind === 'network') {
        void queryClient.invalidateQueries({ queryKey: horseKeys.all });
      }
    },
  });
}
