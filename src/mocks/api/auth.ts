import { HttpResponse } from 'msw';
import { registrationInputSchema } from '@/entities/client/registration';
import {
  loginInputSchema,
  recoveryContactSchema,
  resetPasswordSchema,
  type AuthResponse,
} from '@/entities/user/model';
import { createId } from '@/shared/lib/id';
import { phoneKey } from '@/shared/lib/schema';
import { hashPassword, randomHex, verifyPassword } from '../db/password';
import { toPublicUser } from './dto';
import { ApiError, authenticate, conflict, readJson, validate } from './http';
import type { Router } from './router';
import type { MockDatabase } from '../db/database';

function accountByContact(
  db: MockDatabase,
  input: { email?: string | undefined; phone?: string | undefined },
) {
  if (input.email) return db.data.users.find((user) => user.email === input.email);
  if (!input.phone) return undefined;
  const phone = phoneKey(input.phone);
  const clients = db.data.clients.filter(
    (client) => client.phone && phoneKey(client.phone) === phone,
  );
  return clients.length === 1
    ? db.data.users.find((user) => user.id === clients[0]?.userId)
    : undefined;
}

export function authRoutes(r: Router) {
  r.post('/auth/login', async ({ request, db }) => {
    const input = validate(loginInputSchema, await readJson(request));
    const user = accountByContact(db, input);
    const ok = user && (await verifyPassword(input.password, user.passwordHash, user.passwordSalt));
    if (
      !user ||
      !ok ||
      db.data.users.find(({ id }) => id === user.id)?.passwordHash !== user.passwordHash
    )
      throw new ApiError(
        401,
        'UNAUTHORIZED',
        input.phone ? 'Неверный телефон или пароль' : 'Неверный email или пароль',
      );
    const token = randomHex(24);
    db.mutate((s) => void s.sessions.push({ token, userId: user.id, createdAt: db.clock.now() }));
    const client = db.data.clients.find((client) => client.userId === user.id);
    return HttpResponse.json<AuthResponse>({ token, user: toPublicUser(user, client?.phone) });
  });

  r.post('/auth/password-reset/request', async ({ request, db }) => {
    const input = validate(recoveryContactSchema, await readJson(request));
    const user = accountByContact(db, input);
    if (!user) throw new ApiError(404, 'NOT_FOUND', 'Демо-аккаунт с таким контактом не найден');
    const now = new Date(db.clock.now()).getTime();
    const expiresAt = new Date(now + 10 * 60_000).toISOString();
    const code = randomHex(6);
    db.mutate((state) => {
      state.passwordResets = state.passwordResets.filter(
        (entry) => entry.userId !== user.id && Date.parse(entry.expiresAt) > now,
      );
      state.passwordResets.push({ userId: user.id, code, expiresAt });
    });
    return HttpResponse.json({ code, expiresAt }, { headers: { 'Cache-Control': 'no-store' } });
  });

  r.post('/auth/password-reset/confirm', async ({ request, db }) => {
    const input = validate(resetPasswordSchema, await readJson(request));
    const invalid = () =>
      new ApiError(400, 'VALIDATION', 'Код неверен или истёк. Запросите новый код.');
    const active = (entry: { code: string; expiresAt: string }) =>
      entry.code === input.code && Date.parse(entry.expiresAt) > Date.parse(db.clock.now());
    if (!db.data.passwordResets.some(active)) throw invalid();
    const { hash, salt } = await hashPassword(input.password);
    db.mutate((state) => {
      const reset = state.passwordResets.find(active);
      const user = state.users.find(({ id }) => id === reset?.userId);
      if (!reset || !user) throw invalid();
      user.passwordHash = hash;
      user.passwordSalt = salt;
      state.passwordResets = state.passwordResets.filter(({ userId }) => userId !== user.id);
      state.sessions = state.sessions.filter(({ userId }) => userId !== user.id);
    });
    return HttpResponse.json({ changed: true });
  });

  r.post('/auth/register', async ({ request, db }) => {
    const input = validate(registrationInputSchema, await readJson(request));
    const trainer = db.data.trainers[0];
    if (!trainer) throw new ApiError(500, 'INTERNAL', 'В демо нет тренера');
    const { hash, salt } = await hashPassword(input.password);
    if (input.email && db.data.users.some((u) => u.email === input.email)) {
      throw conflict('Этот email уже зарегистрирован', {
        email: 'Этот email уже зарегистрирован. Войдите или укажите другой.',
      });
    }
    const phone = input.phone ? phoneKey(input.phone) : undefined;
    if (
      phone &&
      db.data.clients.some((client) => client.phone && phoneKey(client.phone) === phone)
    ) {
      throw conflict('Этот телефон уже зарегистрирован', {
        phone: 'Этот телефон уже зарегистрирован. Войдите или укажите другой.',
      });
    }
    const now = db.clock.now();
    const today = db.clock.today();
    const userId = createId('usr');
    const clientId = createId('cli');
    const token = randomHex(24);
    const user = {
      id: userId,
      role: 'client' as const,
      ...(input.email ? { email: input.email } : {}),
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: now,
    };
    db.mutate((s) => {
      s.users.push(user);
      s.clients.push({
        id: clientId,
        userId,
        trainerId: trainer.id,
        firstName: input.firstName,
        lastName: input.lastName,
        ...(input.phone ? { phone: input.phone } : {}),
        age: input.age,
        height: input.height,
        goal: input.goal,
        limitations: input.limitations,
        experience: input.experience,
        ...(input.experienceNote ? { experienceNote: input.experienceNote } : {}),
        ...(input.currentDiet ? { currentDiet: input.currentDiet } : {}),
        photos: {},
        starred: false,
        registeredAt: today,
      });
      s.reports.push({
        id: createId('rep'),
        clientId,
        date: today,
        weight: input.weight,
        waist: input.waist,
        hips: input.hips,
        height: input.height,
        ...(input.chest !== undefined ? { chest: input.chest } : {}),
        age: input.age,
        ...(input.arm !== undefined ? { arm: input.arm } : {}),
        ...(input.leg !== undefined ? { leg: input.leg } : {}),
        photos: {},
        createdAt: now,
        seenByTrainerAt: null,
      });
      s.sessions.push({ token, userId, createdAt: now });
    });
    return HttpResponse.json<AuthResponse>(
      { token, user: toPublicUser(user, input.phone) },
      { status: 201 },
    );
  });

  r.get('/auth/me', ({ request, db }) => {
    const { user, client } = authenticate(db, request);
    return HttpResponse.json({ user: toPublicUser(user, client?.phone) });
  });

  r.post('/auth/logout', ({ request, db }) => {
    authenticate(db, request);
    const token = request.headers.get('Authorization')?.slice(7);
    db.mutate((s) => {
      s.sessions = s.sessions.filter((x) => x.token !== token);
    });
    return new HttpResponse(null, { status: 204 });
  });
}
