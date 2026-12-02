import { HttpResponse } from 'msw';
import { z } from 'zod';
import { clientUpdateSchema, type Client } from '@/entities/client/model';
import {
  byAttention,
  clientTabSchema,
  toClientRow,
  type ClientListItem,
} from '@/entities/client/status';
import type { PhotoSet } from '@/entities/report/model';
import { trainerUpdateSchema, type Trainer } from '@/entities/trainer/model';
import { phoneKey } from '@/shared/lib/schema';
import type { MockDatabase } from '../db/database';
import { findClient, toClient, toTrainer } from './dto';
import { ApiError, authenticate, conflict, notFound, readJson, validate } from './http';
import type { Router } from './router';

function assertEmailFree(db: MockDatabase, email: string, userId: string) {
  if (db.data.users.some((u) => u.email === email && u.id !== userId)) {
    throw conflict('Этот email уже занят', { email: 'Этот email уже занят' });
  }
}

export function assertOwnPhotos(
  db: MockDatabase,
  userId: string,
  ids: ReadonlyArray<string | undefined | null>,
  allowed: readonly string[] = [],
) {
  for (const id of ids) {
    if (!id || allowed.includes(id)) continue;
    const photo = db.data.photos.find((p) => p.id === id);
    if (!photo || photo.ownerUserId !== userId) {
      throw new ApiError(400, 'VALIDATION', 'Фото не найдено или принадлежит другому пользователю');
    }
  }
}

const photoIds = (p: PhotoSet) => [p.front, p.side, p.back];

export function profileRoutes(r: Router) {
  r.get('/trainer', ({ request, db }) => {
    const actor = authenticate(db, request);
    const trainerId = actor.trainer?.id ?? actor.client?.trainerId;
    const trainer = db.data.trainers.find((t) => t.id === trainerId);
    if (!trainer) throw notFound('Тренер');
    return HttpResponse.json<Trainer>(toTrainer(db, trainer));
  });

  r.patch('/trainer', async ({ request, db }) => {
    const actor = authenticate(db, request, ['trainer']);
    const patch = validate(trainerUpdateSchema, await readJson(request));
    if (patch.email) assertEmailFree(db, patch.email, actor.user.id);
    if (patch.avatarId) assertOwnPhotos(db, actor.user.id, [patch.avatarId]);
    db.mutate((s) => {
      const t = s.trainers.find((x) => x.id === actor.trainer?.id);
      const u = s.users.find((x) => x.id === actor.user.id);
      if (!t || !u) throw notFound('Тренер');
      const { email, avatarId, ...rest } = patch;
      Object.assign(t, rest);
      if (email) u.email = email;
      if (avatarId === null) delete t.avatarId;
      else if (avatarId !== undefined) t.avatarId = avatarId;
    });
    const updated = db.data.trainers.find((t) => t.id === actor.trainer?.id);
    if (!updated) throw notFound('Тренер');
    return HttpResponse.json<Trainer>(toTrainer(db, updated));
  });

  r.get('/me/profile', ({ request, db }) => {
    const { client } = authenticate(db, request, ['client']);
    if (!client) throw notFound('Профиль');
    return HttpResponse.json<Client>(toClient(db, client));
  });

  r.patch('/me/profile', async ({ request, db }) => {
    const { user, client } = authenticate(db, request, ['client']);
    if (!client) throw notFound('Профиль');
    const patch = validate(clientUpdateSchema, await readJson(request));
    if (patch.email) assertEmailFree(db, patch.email, user.id);
    const emailAfterUpdate = patch.email === undefined ? user.email : patch.email;
    const phoneAfterUpdate = patch.phone === undefined ? client.phone : patch.phone;
    if (!emailAfterUpdate && !phoneAfterUpdate) {
      throw new ApiError(400, 'VALIDATION', 'Укажите почту или телефон', {
        email: 'Укажите почту или телефон',
      });
    }
    const phone = patch.phone ? phoneKey(patch.phone) : undefined;
    if (
      phone &&
      phone !== (client.phone ? phoneKey(client.phone) : undefined) &&
      db.data.clients.some(
        (other) => other.id !== client.id && other.phone && phoneKey(other.phone) === phone,
      )
    ) {
      throw conflict('Этот телефон уже занят', { phone: 'Этот телефон уже занят' });
    }
    if (patch.photos)
      assertOwnPhotos(
        db,
        user.id,
        photoIds(patch.photos),
        photoIds(client.photos).filter((x) => x !== undefined),
      );
    if (patch.avatarId) assertOwnPhotos(db, user.id, [patch.avatarId]);
    db.mutate((s) => {
      const c = s.clients.find((x) => x.id === client.id);
      const u = s.users.find((x) => x.id === user.id);
      if (!c || !u) throw notFound('Профиль');
      const { email, phone, avatarId, experienceNote, currentDiet, ...rest } = patch;
      Object.assign(c, rest);
      if (email === null) delete u.email;
      else if (email !== undefined) u.email = email;
      if (phone === null) delete c.phone;
      else if (phone !== undefined) c.phone = phone;
      if (avatarId === null) delete c.avatarId;
      else if (avatarId !== undefined) c.avatarId = avatarId;
      if (experienceNote !== undefined) {
        if (experienceNote) c.experienceNote = experienceNote;
        else delete c.experienceNote;
      }
      if (currentDiet !== undefined) {
        if (currentDiet) c.currentDiet = currentDiet;
        else delete c.currentDiet;
      }
    });
    return HttpResponse.json<Client>(toClient(db, findClient(db, client.id)));
  });

  r.get('/clients', ({ request, url, db }) => {
    authenticate(db, request, ['trainer']);
    const tab = validate(clientTabSchema, url.searchParams.get('tab') ?? 'all');
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const today = db.clock.today();
    const items: ClientListItem[] = db.data.clients
      .map((record) => toClient(db, record))
      .filter((c) => tab === 'all' || (tab === 'active' ? c.starred : !c.starred))
      .filter((c) => !q || `${c.firstName} ${c.lastName}`.toLowerCase().includes(q))
      .map((c) => toClientRow(c, db.data.reports, today))
      .sort(byAttention)
      .map((row) => ({
        client: row.client,
        lastReportDate: row.lastReport?.date ?? null,
        unseenCount: row.unseen,
        daysSinceReport: row.daysSinceReport,
        stale: row.stale,
      }));
    return HttpResponse.json(items);
  });

  r.get('/clients/:clientId', ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    return HttpResponse.json<Client>(toClient(db, findClient(db, params['clientId'] ?? '')));
  });

  r.patch('/clients/:clientId', async ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const id = findClient(db, params['clientId'] ?? '').id;
    const { starred } = validate(z.object({ starred: z.boolean() }), await readJson(request));
    db.mutate((s) => {
      const c = s.clients.find((x) => x.id === id);
      if (c) c.starred = starred;
    });
    return HttpResponse.json<Client>(toClient(db, findClient(db, id)));
  });

  r.post('/clients/:clientId/seen', async ({ request, params, db }) => {
    authenticate(db, request, ['trainer']);
    const id = findClient(db, params['clientId'] ?? '').id;
    const selection = request.body
      ? validate(
          z.object({ reportIds: z.array(z.string().min(1).max(64)).min(1).max(100).optional() }),
          await readJson(request),
        )
      : undefined;
    const ids = selection?.reportIds ? new Set(selection.reportIds) : undefined;
    const now = db.clock.now();
    const updated = db.mutate((s) => {
      let n = 0;
      for (const report of s.reports) {
        if (
          report.clientId === id &&
          report.seenByTrainerAt === null &&
          (!ids || ids.has(report.id))
        ) {
          report.seenByTrainerAt = now;
          n += 1;
        }
      }
      return n;
    });
    return HttpResponse.json({ updated });
  });
}
