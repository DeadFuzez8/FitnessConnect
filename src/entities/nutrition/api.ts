import { z } from 'zod';
import { baseApi } from '@/shared/api/baseApi';
import {
  assignmentResponseSchema,
  categoryTreeSchema,
  dayPlanListSchema,
  dayPlanSchema,
  subcategorySchema,
  type AssignmentInput,
  type AssignmentResponse,
  type CategoryTree,
  type DayPlan,
  type DayPlanInput,
  type DayPlanList,
  type NutritionSubcategory,
} from './model';

interface SubcategoryRef {
  category: string;
  subcategory: string;
}

const path = (...parts: string[]) => parts.map(encodeURIComponent).join('/');

export const nutritionApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCategories: build.query<CategoryTree[], void>({
      query: () => 'nutrition/categories',
      responseSchema: z.array(categoryTreeSchema),
      providesTags: ['Category'],
    }),
    createCategory: build.mutation<CategoryTree, { name: string }>({
      query: (body) => ({ url: 'nutrition/categories', method: 'POST', body }),
      responseSchema: categoryTreeSchema,
      invalidatesTags: ['Category'],
    }),
    createSubcategory: build.mutation<NutritionSubcategory, { category: string; name: string }>({
      query: ({ category, name }) => ({
        url: `nutrition/categories/${path(category)}/subcategories`,
        method: 'POST',
        body: { name },
      }),
      responseSchema: subcategorySchema,
      invalidatesTags: ['Category'],
    }),
    getDayPlans: build.query<DayPlanList, SubcategoryRef>({
      query: ({ category, subcategory }) =>
        `nutrition/categories/${path(category)}/subcategories/${path(subcategory)}/day-plans`,
      responseSchema: dayPlanListSchema,
      providesTags: ['DayPlan'],
    }),
    createDayPlan: build.mutation<DayPlan, SubcategoryRef & { plan: DayPlanInput }>({
      query: ({ category, subcategory, plan }) => ({
        url: `nutrition/categories/${path(category)}/subcategories/${path(subcategory)}/day-plans`,
        method: 'POST',
        body: plan,
      }),
      responseSchema: dayPlanSchema,
      invalidatesTags: ['DayPlan'],
    }),
    getDayPlan: build.query<DayPlan, string>({
      query: (id) => `nutrition/day-plans/${path(id)}`,
      responseSchema: dayPlanSchema,
      providesTags: ['DayPlan'],
    }),
    getAssignment: build.query<AssignmentResponse, string>({
      query: (clientId) => `clients/${path(clientId)}/assignment`,
      responseSchema: assignmentResponseSchema,
      providesTags: (_r, _e, clientId) => [{ type: 'Assignment', id: clientId }],
    }),
    publishAssignment: build.mutation<
      AssignmentResponse,
      { clientId: string; plan: AssignmentInput }
    >({
      query: ({ clientId, plan }) => ({
        url: `clients/${path(clientId)}/assignment`,
        method: 'PUT',
        body: plan,
      }),
      responseSchema: assignmentResponseSchema,
      invalidatesTags: (result, _error, { clientId }) =>
        result
          ? [
              { type: 'Assignment', id: clientId },
              { type: 'Assignment', id: 'me' },
            ]
          : [],
    }),
    getMyAssignment: build.query<AssignmentResponse, void>({
      query: () => 'me/assignment',
      responseSchema: assignmentResponseSchema,
      providesTags: [{ type: 'Assignment', id: 'me' }],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useCreateSubcategoryMutation,
  useGetDayPlansQuery,
  useCreateDayPlanMutation,
  useGetDayPlanQuery,
  useGetAssignmentQuery,
  usePublishAssignmentMutation,
  useGetMyAssignmentQuery,
} = nutritionApi;
