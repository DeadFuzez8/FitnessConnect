import { baseApi } from '@/shared/api/baseApi';
import { paginatedSchema, type Paginated } from '@/shared/lib/schema';
import {
  photoUploadSchema,
  progressReportSchema,
  type PhotoUpload,
  type ProgressReport,
  type ReportInput,
} from './model';

export interface ReportsQuery {
  clientId?: string;
  from?: string;
  to?: string;
  page?: number;
  perPage?: number;
}

const reportsTag = (clientId?: string) => ({ type: 'Report' as const, id: clientId ?? 'me' });

export const reportApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getReports: build.query<Paginated<ProgressReport>, ReportsQuery>({
      query: (params) => ({ url: 'reports', params }),
      responseSchema: paginatedSchema(progressReportSchema),
      providesTags: (_r, _e, { clientId }) => [reportsTag(clientId)],
    }),
    getReport: build.query<ProgressReport, string>({
      query: (id) => `reports/${encodeURIComponent(id)}`,
      responseSchema: progressReportSchema,
      providesTags: (r) => [reportsTag(r?.clientId)],
    }),
    createReport: build.mutation<ProgressReport, ReportInput>({
      query: (body) => ({ url: 'reports', method: 'POST', body }),
      responseSchema: progressReportSchema,
      invalidatesTags: (r) => [reportsTag(), reportsTag(r?.clientId), 'ClientList'],
    }),
    uploadPhoto: build.mutation<PhotoUpload, Blob>({
      query: (file) => ({
        url: 'photos',
        method: 'POST',
        body: file,
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
      }),
      responseSchema: photoUploadSchema,
    }),
  }),
});

export const {
  useGetReportsQuery,
  useGetReportQuery,
  useCreateReportMutation,
  useUploadPhotoMutation,
} = reportApi;
