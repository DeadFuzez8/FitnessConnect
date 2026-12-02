import { baseApi } from '@/shared/api/baseApi';
import { trainerSchema, type Trainer, type TrainerUpdate } from './model';

export const trainerApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getTrainer: build.query<Trainer, void>({
      query: () => 'trainer',
      responseSchema: trainerSchema,
      providesTags: ['Trainer'],
    }),
    updateTrainer: build.mutation<Trainer, TrainerUpdate>({
      query: (body) => ({ url: 'trainer', method: 'PATCH', body }),
      responseSchema: trainerSchema,
      invalidatesTags: ['Trainer'],
    }),
  }),
});

export const { useGetTrainerQuery, useUpdateTrainerMutation } = trainerApi;
