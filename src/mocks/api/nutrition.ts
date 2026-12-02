import { HttpResponse } from 'msw';
import {
  assignmentInputSchema,
  dayPlanInputSchema,
  nameInputSchema,
  type AssignmentResponse,
  type CategoryTree,
  type DayPlan,
  type DayPlanList,
  type NutritionAssignment,
  type NutritionSubcategory,
} from '@/entities/nutrition/model';
import { createId } from '@/shared/lib/id';
import { uniqueSlug } from '@/shared/lib/slug';
import type { MockDatabase } from '../db/database';
import { findClient } from './dto';
import { ApiError, authenticate, conflict, notFound, readJson, validate } from './http';
import type { Router } from './router';

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function findCategory(db: MockDatabase, slug: string) {
  const category = db.data.categories.find((c) => c.slug === slug);
  if (!category) throw notFound('Категория');
  return category;
}

function findSubcategory(db: MockDatabase, categorySlug: string, slug: string) {
  const category = findCategory(db, categorySlug);
  const subcategory = db.data.subcategories.find(
    (s) => s.categoryId === category.id && s.slug === slug,
  );
  if (!subcategory) throw notFound('Подкатегория');
  return { category, subcategory };
}

const tree = (db: MockDatabase): CategoryTree[] =>
  [...db.data.categories]
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'))
    .map((c) => ({
      ...c,
      subcategories: db.data.subcategories
        .filter((s) => s.categoryId === c.id)
        .sort((a, b) => a.name.localeCompare(b.name, 'ru')),
    }));

export function nutritionRoutes(r: Router) {
  r.get('/nutrition/categories', ({ request, db }) => {
    authenticate(db, request, ['trainer']);
    return HttpResponse.json<CategoryTree[]>(tree(db));
  });

  r.post('/nutrition/categories', async ({ request, db }) => {
    authenticate(db, request, ['trainer']);
    const { name } = validate(nameInputSchema, await readJson(request));
    if (db.data.categories.some((c) => sameName(c.name, name))) {
      throw conflict('Категория с таким названием уже есть', {
        name: 'Категория с таким названием уже есть',
      });
    }
    const category = {
      id: createId('cat'),
      name,
      slug: uniqueSlug(
        name,
        db.data.categories.map((c) => c.slug),
      ),
      createdAt: db.clock.now(),
    };
    db.mutate((s) => void s.categories.push(category));
    return HttpResponse.json<CategoryTree>({ ...category, subcategories: [] }, { status: 201 });
  });

  r.post('/nutrition/categories/:categorySlug/subcategories', async ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const category = findCategory(db, params['categorySlug'] ?? '');
    const { name } = validate(nameInputSchema, await readJson(request));
    const siblings = db.data.subcategories.filter((s) => s.categoryId === category.id);
    if (siblings.some((s) => sameName(s.name, name))) {
      throw conflict('В этой категории уже есть подкатегория с таким названием', {
        name: 'В этой категории уже есть подкатегория с таким названием',
      });
    }
    const subcategory: NutritionSubcategory = {
      id: createId('sub'),
      categoryId: category.id,
      name,
      slug: uniqueSlug(
        name,
        siblings.map((s) => s.slug),
      ),
      createdAt: db.clock.now(),
    };
    db.mutate((s) => void s.subcategories.push(subcategory));
    return HttpResponse.json<NutritionSubcategory>(subcategory, { status: 201 });
  });

  const dayPlansPath =
    '/nutrition/categories/:categorySlug/subcategories/:subcategorySlug/day-plans';

  r.get(dayPlansPath, ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const { category, subcategory } = findSubcategory(
      db,
      params['categorySlug'] ?? '',
      params['subcategorySlug'] ?? '',
    );
    const items = db.data.dayPlans.filter((d) => d.subcategoryId === subcategory.id);
    return HttpResponse.json<DayPlanList>({ category, subcategory, items });
  });

  r.post(dayPlansPath, async ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const { subcategory } = findSubcategory(
      db,
      params['categorySlug'] ?? '',
      params['subcategorySlug'] ?? '',
    );
    const input = validate(dayPlanInputSchema, await readJson(request));
    const plan: DayPlan = {
      id: createId('day'),
      subcategoryId: subcategory.id,
      title: input.title,
      meals: input.meals.map((m) => ({ id: createId('meal'), ...m })),
      createdAt: db.clock.now(),
    };
    db.mutate((s) => void s.dayPlans.push(plan));
    return HttpResponse.json<DayPlan>(plan, { status: 201 });
  });

  r.get('/nutrition/day-plans/:dayPlanId', ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const plan = db.data.dayPlans.find((d) => d.id === params['dayPlanId']);
    if (!plan) throw notFound('План дня');
    return HttpResponse.json<DayPlan>(plan);
  });

  const activeOf = (db: MockDatabase, clientId: string) =>
    db.data.assignments.find((a) => a.clientId === clientId && a.active) ?? null;

  r.get('/clients/:clientId/assignment', ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const client = findClient(db, params['clientId'] ?? '');
    return HttpResponse.json<AssignmentResponse>({ assignment: activeOf(db, client.id) });
  });

  r.put('/clients/:clientId/assignment', async ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const client = findClient(db, params['clientId'] ?? '');
    const input = validate(assignmentInputSchema, await readJson(request));
    const fields: Record<string, string> = {};
    const days = input.days.flatMap((d, i) => {
      const source = db.data.dayPlans.find((p) => p.id === d.dayPlanId);
      if (!source) {
        fields[`days.${i}.dayPlanId`] = 'План дня не найден';
        return [];
      }
      return [{ sourceDayPlanId: source.id, title: source.title, meals: d.meals ?? source.meals }];
    });
    if (Object.keys(fields).length > 0) {
      throw new ApiError(400, 'VALIDATION', 'Проверьте выбранные дни', fields);
    }
    const assignment: NutritionAssignment = {
      id: createId('asg'),
      clientId: client.id,
      startDate: input.startDate,
      days,
      publishedAt: db.clock.now(),
      active: true,
    };
    db.mutate((s) => {
      for (const a of s.assignments) if (a.clientId === client.id) a.active = false;
      s.assignments.push(assignment);
    });
    return HttpResponse.json<AssignmentResponse>({ assignment }, { status: 201 });
  });

  r.get('/me/assignment', ({ request, db }) => {
    const { client } = authenticate(db, request, ['client']);
    if (!client) throw notFound('Профиль');
    return HttpResponse.json<AssignmentResponse>({ assignment: activeOf(db, client.id) });
  });
}
