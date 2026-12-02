import { z } from 'zod';
import { messageSchema } from '@/entities/chat/model';
import { clientSchema } from '@/entities/client/model';
import { commentSchema } from '@/entities/comment/model';
import {
  assignmentSchema,
  categorySchema,
  dayPlanSchema,
  subcategorySchema,
} from '@/entities/nutrition/model';
import { progressReportSchema } from '@/entities/report/model';
import { trainerSchema } from '@/entities/trainer/model';
import { roleSchema } from '@/entities/user/model';
import { emailSchema, idSchema, isoDateTimeSchema } from '@/shared/lib/schema';

export const DB_VERSION = 1;

export const userRecordSchema = z.object({
  id: idSchema,
  role: roleSchema,
  email: emailSchema.optional(),
  passwordHash: z.string(),
  passwordSalt: z.string(),
  createdAt: isoDateTimeSchema,
});
export type UserRecord = z.infer<typeof userRecordSchema>;

export const sessionRecordSchema = z.object({
  token: z.string(),
  userId: idSchema,
  createdAt: isoDateTimeSchema,
});
export type SessionRecord = z.infer<typeof sessionRecordSchema>;

export const photoRecordSchema = z.object({
  id: idSchema,
  ownerUserId: idSchema,
  type: z.string(),
  size: z.number().int().min(0),
  createdAt: isoDateTimeSchema,
});
export type PhotoRecord = z.infer<typeof photoRecordSchema>;

export const trainerRecordSchema = trainerSchema.omit({ email: true });
export type TrainerRecord = z.infer<typeof trainerRecordSchema>;
export const clientRecordSchema = clientSchema.omit({ email: true });
export type ClientRecord = z.infer<typeof clientRecordSchema>;

export const dbStateSchema = z.object({
  version: z.literal(DB_VERSION),
  seededFor: z.string(),
  users: z.array(userRecordSchema),
  sessions: z.array(sessionRecordSchema),
  passwordResets: z
    .array(
      z.object({
        userId: idSchema,
        code: z.string(),
        expiresAt: isoDateTimeSchema,
      }),
    )
    .default([]),
  trainers: z.array(trainerRecordSchema),
  clients: z.array(clientRecordSchema),
  reports: z.array(progressReportSchema),
  comments: z.array(commentSchema),
  photos: z.array(photoRecordSchema),
  categories: z.array(categorySchema),
  subcategories: z.array(subcategorySchema),
  dayPlans: z.array(dayPlanSchema),
  assignments: z.array(assignmentSchema),
  messages: z.array(messageSchema).default([]),
});
export type DbState = z.infer<typeof dbStateSchema>;
