import { HttpResponse } from 'msw';
import { commentInputSchema, type TrainerComment } from '@/entities/comment/model';
import { newestFirst } from '@/entities/report/progress';
import {
  isPlaceholderPhoto,
  MAX_PHOTO_BYTES,
  reportInputSchema,
  type PhotoUpload,
  type ProgressReport,
} from '@/entities/report/model';
import { createId } from '@/shared/lib/id';
import { isoDateSchema } from '@/shared/lib/schema';
import type { MockDatabase } from '../db/database';
import { findClient } from './dto';
import {
  ApiError,
  authenticate,
  conflict,
  forbidden,
  notFound,
  pageParams,
  paginateAll,
  readJson,
  validate,
  type Actor,
} from './http';
import { isChatParticipant } from './chat';
import { assertOwnPhotos } from './profiles';
import type { Router } from './router';

function targetClientId(db: MockDatabase, actor: Actor, requested: string | null): string {
  if (actor.client) {
    if (requested && requested !== actor.client.id)
      throw forbidden('Можно смотреть только свои данные');
    return actor.client.id;
  }
  if (!requested) throw new ApiError(400, 'VALIDATION', 'Укажите clientId');
  return findClient(db, requested).id;
}

function canSee(actor: Actor, clientId: string) {
  return actor.trainer !== undefined || actor.client?.id === clientId;
}

export function reportRoutes(r: Router) {
  r.get('/reports', ({ request, url, db }) => {
    const actor = authenticate(db, request);
    const clientId = targetClientId(db, actor, url.searchParams.get('clientId'));
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    if (from) validate(isoDateSchema, from);
    if (to) validate(isoDateSchema, to);
    const items = newestFirst(
      db.data.reports.filter(
        (x) => x.clientId === clientId && (!from || x.date >= from) && (!to || x.date <= to),
      ),
    );
    const { page, perPage } = url.searchParams.has('page')
      ? pageParams(url, 5)
      : { page: 1, perPage: Math.max(1, items.length) };
    return HttpResponse.json(paginateAll(items, page, perPage));
  });

  r.get('/reports/:reportId', ({ request, params, db }) => {
    const actor = authenticate(db, request);
    const report = db.data.reports.find((x) => x.id === params['reportId']);
    if (!report || !canSee(actor, report.clientId)) throw notFound('Отчёт');
    return HttpResponse.json<ProgressReport>(report);
  });

  r.post('/reports', async ({ request, db }) => {
    const { user, client } = authenticate(db, request, ['client']);
    if (!client) throw notFound('Профиль');
    const input = validate(reportInputSchema(db.clock.today()), await readJson(request));
    if (db.data.reports.some((x) => x.clientId === client.id && x.date === input.date)) {
      throw conflict('Отчёт за эту дату уже есть', { date: 'Отчёт за эту дату уже есть' });
    }
    assertOwnPhotos(db, user.id, [input.photos.front, input.photos.side, input.photos.back]);
    const report: ProgressReport = {
      id: createId('rep'),
      clientId: client.id,
      ...input,
      createdAt: db.clock.now(),
      seenByTrainerAt: null,
    };
    db.mutate((s) => void s.reports.push(report));
    return HttpResponse.json<ProgressReport>(report, { status: 201 });
  });

  r.get('/comments', ({ request, url, db }) => {
    const actor = authenticate(db, request);
    const clientId = targetClientId(db, actor, url.searchParams.get('clientId'));
    const reportId = url.searchParams.get('reportId');
    const items = db.data.comments
      .filter((c) => c.clientId === clientId && (!reportId || c.reportId === reportId))
      .sort(
        (a, b) =>
          b.reportDate.localeCompare(a.reportDate) || b.createdAt.localeCompare(a.createdAt),
      );
    const { page, perPage } = pageParams(url, 10);
    return HttpResponse.json(paginateAll(items, page, perPage));
  });

  r.post('/comments', async ({ request, db }) => {
    const { user } = authenticate(db, request, ['trainer']);
    const input = validate(commentInputSchema, await readJson(request));
    const report = db.data.reports.find((x) => x.id === input.reportId);
    if (!report) throw notFound('Отчёт');
    const now = db.clock.now();
    const comment: TrainerComment = {
      id: createId('com'),
      clientId: report.clientId,
      reportId: report.id,
      reportDate: report.date,
      authorId: user.id,
      text: input.text,
      createdAt: now,
    };
    db.mutate((s) => {
      s.comments.push(comment);
      const target = s.reports.find((x) => x.id === report.id);
      if (target && target.seenByTrainerAt === null) target.seenByTrainerAt = now;
    });
    return HttpResponse.json<TrainerComment>(comment, { status: 201 });
  });

  r.post('/photos', async ({ request, db }) => {
    const { user } = authenticate(db, request);
    const type = (request.headers.get('Content-Type') ?? '').split(';')[0]?.trim() ?? '';
    if (!type.startsWith('image/')) {
      throw new ApiError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Нужна фотография в формате JPG, PNG или HEIC',
      );
    }
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength === 0) throw new ApiError(400, 'VALIDATION', 'Файл пустой');
    if (bytes.byteLength > MAX_PHOTO_BYTES) {
      throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Файл больше 10 МБ, выберите поменьше');
    }
    const id = createId('pho');
    await db.blobs.put(id, { type, bytes });
    db.mutate(
      (s) =>
        void s.photos.push({
          id,
          ownerUserId: user.id,
          type,
          size: bytes.byteLength,
          createdAt: db.clock.now(),
        }),
    );
    return HttpResponse.json<PhotoUpload>({ id, type, size: bytes.byteLength }, { status: 201 });
  });

  r.get('/photos/:photoId', async ({ request, params, db }) => {
    const actor = authenticate(db, request);
    const id = params['photoId'] ?? '';
    if (isPlaceholderPhoto(id)) throw notFound('Фото');
    const meta = db.data.photos.find((p) => p.id === id);
    const owner = meta && db.data.users.find((u) => u.id === meta.ownerUserId);
    const assignedTrainer = actor.client
      ? db.data.trainers.find((trainer) => trainer.id === actor.client?.trainerId)
      : undefined;
    const trainerAvatar =
      assignedTrainer?.avatarId === id && assignedTrainer.userId === meta?.ownerUserId;
    const allowed =
      meta &&
      (meta.ownerUserId === actor.user.id ||
        (actor.trainer !== undefined && owner?.role === 'client') ||
        trainerAvatar);
    const shared = db.data.messages.filter((message) => message.photoId === id);
    const canRead = shared.length
      ? shared.some((message) => isChatParticipant(db, actor, message.clientId))
      : allowed;
    if (!meta || !canRead) throw notFound('Фото');
    const blob = await db.blobs.get(id);
    if (!blob) throw notFound('Фото');
    return new HttpResponse(blob.bytes, {
      headers: {
        'Content-Type': blob.type,
        'Cache-Control': shared.length || trainerAvatar ? 'no-store' : 'private, max-age=3600',
        Vary: 'Authorization',
      },
    });
  });
}
