import { z } from 'zod';
import { idSchema, isoDateSchema, isoDateTimeSchema } from '@/shared/lib/schema';

export interface RichNode {
  type: string;
  attrs?: Record<string, unknown> | undefined;
  content?: RichNode[] | undefined;
  text?: string | undefined;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> | undefined }> | undefined;
}

const ALLOWED_NODES = new Set([
  'doc',
  'paragraph',
  'text',
  'heading',
  'bulletList',
  'orderedList',
  'listItem',
  'hardBreak',
]);
const ALLOWED_MARKS = new Set(['bold', 'italic', 'link']);
const SAFE_HREF = /^(https?:\/\/|mailto:)/i;
export const isRichHref = (href: unknown): href is string =>
  typeof href === 'string' && SAFE_HREF.test(href);
const MAX_TEXT = 5000;

const richNodeSchema: z.ZodType<RichNode, RichNode> = z.lazy(() =>
  z.object({
    type: z.string(),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(richNodeSchema).optional(),
    text: z.string().optional(),
    marks: z
      .array(z.object({ type: z.string(), attrs: z.record(z.string(), z.unknown()).optional() }))
      .optional(),
  }),
);

export function richDocProblem(doc: RichNode): string | null {
  if (doc.type !== 'doc') return 'Ожидается документ редактора';
  let length = 0;
  const walk = (node: RichNode): string | null => {
    if (!ALLOWED_NODES.has(node.type)) return `Недопустимый элемент: ${node.type}`;
    length += node.text?.length ?? 0;
    for (const mark of node.marks ?? []) {
      if (!ALLOWED_MARKS.has(mark.type)) return `Недопустимое оформление: ${mark.type}`;
      const href = mark.attrs?.['href'];
      if (mark.type === 'link' && !isRichHref(href)) {
        return 'Ссылка должна начинаться с http://, https:// или mailto:';
      }
    }
    for (const child of node.content ?? []) {
      const problem = walk(child);
      if (problem) return problem;
    }
    return null;
  };
  const problem = walk(doc);
  if (problem) return problem;
  if (length === 0) return 'Опишите, что входит в приём пищи';
  if (length > MAX_TEXT) return `Не больше ${MAX_TEXT} символов текста`;
  return null;
}

export const richDocSchema = richNodeSchema.superRefine((doc, ctx) => {
  const problem = richDocProblem(doc);
  if (problem) ctx.addIssue({ code: 'custom', message: problem });
});

export const docFromParagraphs = (...paragraphs: string[]): RichNode => ({
  type: 'doc',
  content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
});

export function plainText(node: RichNode): string {
  if (node.text) return node.text;
  return (node.content ?? []).map(plainText).join(node.type === 'doc' ? '\n' : ' ');
}

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Название от 2 символов')
  .max(60, 'Название до 60 символов');

export const nameInputSchema = z.object({ name: nameSchema });

export const categorySchema = z.object({
  id: idSchema,
  name: nameSchema,
  slug: z.string().regex(/^[a-z0-9-]+$/),
  createdAt: isoDateTimeSchema,
});
export type NutritionCategory = z.infer<typeof categorySchema>;

export const subcategorySchema = categorySchema.extend({ categoryId: idSchema });
export type NutritionSubcategory = z.infer<typeof subcategorySchema>;

export const categoryTreeSchema = categorySchema.extend({
  subcategories: z.array(subcategorySchema),
});
export type CategoryTree = z.infer<typeof categoryTreeSchema>;

export const mealTitleSchema = z
  .string()
  .trim()
  .min(2, 'Название приёма от 2 символов')
  .max(80, 'Название приёма до 80 символов');

export const mealSchema = z.object({
  id: idSchema,
  title: mealTitleSchema,
  content: richDocSchema,
});
export type Meal = z.infer<typeof mealSchema>;

export const dayPlanSchema = z.object({
  id: idSchema,
  subcategoryId: idSchema,
  title: z.string().trim().min(2, 'Название дня от 2 символов').max(80),
  meals: z.array(mealSchema).min(1, 'Добавьте хотя бы один приём пищи').max(10),
  createdAt: isoDateTimeSchema,
});
export type DayPlan = z.infer<typeof dayPlanSchema>;

export const dayPlanInputSchema = z.object({
  title: dayPlanSchema.shape.title,
  meals: z
    .array(z.object({ title: mealTitleSchema, content: richDocSchema }))
    .min(1, 'Добавьте хотя бы один приём пищи')
    .max(10, 'Не больше 10 приёмов пищи'),
});
export type DayPlanInput = z.input<typeof dayPlanInputSchema>;

export const assignedDaySchema = z.object({
  sourceDayPlanId: idSchema,
  title: dayPlanSchema.shape.title,
  meals: z.array(mealSchema).min(1),
});
export type AssignedDay = z.infer<typeof assignedDaySchema>;

export const assignmentSchema = z.object({
  id: idSchema,
  clientId: idSchema,
  startDate: isoDateSchema,
  days: z.array(assignedDaySchema).min(1).max(31),
  publishedAt: isoDateTimeSchema,
  active: z.boolean(),
});
export type NutritionAssignment = z.infer<typeof assignmentSchema>;

export const assignmentInputSchema = z.object({
  startDate: isoDateSchema,
  days: z
    .array(
      z.object({
        dayPlanId: idSchema,
        meals: z.array(mealSchema).min(1).max(10).optional(),
      }),
    )
    .min(1, 'Выберите хотя бы один день')
    .max(31, 'Не больше 31 дня'),
});
export type AssignmentInput = z.input<typeof assignmentInputSchema>;

export const dayPlanListSchema = z.object({
  category: categorySchema,
  subcategory: subcategorySchema,
  items: z.array(dayPlanSchema),
});
export type DayPlanList = z.infer<typeof dayPlanListSchema>;

export const assignmentResponseSchema = z.object({ assignment: assignmentSchema.nullable() });
export type AssignmentResponse = z.infer<typeof assignmentResponseSchema>;
