import { baseApi } from '@/shared/api/baseApi';
import { paginatedSchema, type Paginated } from '@/shared/lib/schema';
import { commentSchema, type CommentInput, type TrainerComment } from './model';

export interface CommentsQuery {
  clientId?: string;
  reportId?: string;
  page: number;
  perPage: number;
}

export const commentApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getComments: build.query<Paginated<TrainerComment>, CommentsQuery>({
      query: (params) => ({ url: 'comments', params }),
      responseSchema: paginatedSchema(commentSchema),
      providesTags: (_r, _e, { clientId }) => [{ type: 'Comment', id: clientId ?? 'me' }],
    }),
    addComment: build.mutation<TrainerComment, CommentInput>({
      query: (body) => ({ url: 'comments', method: 'POST', body }),
      responseSchema: commentSchema,
      invalidatesTags: (r) =>
        r
          ? [
              { type: 'Comment', id: r.clientId },
              { type: 'Comment', id: 'me' },
              { type: 'Report', id: r.clientId },
              'ClientList',
            ]
          : ['ClientList'],
    }),
  }),
});

export const { useGetCommentsQuery, useAddCommentMutation } = commentApi;
