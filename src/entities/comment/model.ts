import { z } from 'zod';
import { idSchema, isoDateSchema, isoDateTimeSchema } from '@/shared/lib/schema';

export const commentTextSchema = z
  .string()
  .trim()
  .min(5, 'Напишите хотя бы пару слов')
  .max(1000, 'Не больше 1000 символов');

export const commentSchema = z.object({
  id: idSchema,
  clientId: idSchema,
  reportId: idSchema,
  reportDate: isoDateSchema,
  authorId: idSchema,
  text: commentTextSchema,
  createdAt: isoDateTimeSchema,
});
export type TrainerComment = z.infer<typeof commentSchema>;

export const commentInputSchema = z.object({
  reportId: idSchema,
  text: commentTextSchema,
});
export type CommentInput = z.input<typeof commentInputSchema>;
