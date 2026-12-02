import { z } from 'zod';
import { idSchema, isoDateTimeSchema } from '@/shared/lib/schema';

export const messageInputSchema = z
  .object({
    id: idSchema,
    text: z.string().trim().max(2000, 'До 2000 символов'),
    photoId: idSchema.optional(),
  })
  .refine(
    (message) => Boolean(message.text || message.photoId),
    'Напишите сообщение или добавьте фото',
  );

export type MessageInput = z.input<typeof messageInputSchema>;

export const messageSchema = z.object({
  id: idSchema,
  text: z.string(),
  photoId: idSchema.optional(),
  clientId: idSchema,
  authorId: idSchema,
  createdAt: isoDateTimeSchema,
  readAt: isoDateTimeSchema.nullable(),
});

export type ChatMessage = z.infer<typeof messageSchema>;

export const conversationSchema = z.object({
  clientId: idSchema,
  name: z.string(),
  starred: z.boolean(),
  unread: z.number().int().nonnegative(),
  lastMessage: messageSchema.nullable(),
});

export type Conversation = z.infer<typeof conversationSchema>;
