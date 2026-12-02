import { HttpResponse } from 'msw';
import { z } from 'zod';
import { messageInputSchema, type ChatMessage, type Conversation } from '@/entities/chat/model';
import { fullName } from '@/entities/client/model';
import { idSchema } from '@/shared/lib/schema';
import type { MockDatabase } from '../db/database';
import { findClient } from './dto';
import {
  authenticate,
  conflict,
  forbidden,
  notFound,
  readJson,
  validate,
  type Actor,
} from './http';
import { assertOwnPhotos } from './profiles';
import type { Router } from './router';

function authorize(db: MockDatabase, request: Request, id: string) {
  const actor = authenticate(db, request);
  if (
    actor.client?.id !== id &&
    (!actor.trainer || findClient(db, id).trainerId !== actor.trainer.id)
  ) {
    throw forbidden('Можно открывать только свои переписки');
  }
  return actor;
}

export function isChatParticipant(db: MockDatabase, actor: Actor, clientId: string): boolean {
  return (
    actor.client?.id === clientId ||
    Boolean(
      actor.trainer &&
      db.data.clients.some(
        (client) => client.id === clientId && client.trainerId === actor.trainer?.id,
      ),
    )
  );
}

export function chatRoutes(r: Router) {
  r.get('/chat', ({ request, db }) => {
    const actor = authenticate(db, request);
    const assigned =
      actor.client && db.data.trainers.find((trainer) => trainer.id === actor.client?.trainerId);
    if (actor.client && !assigned) throw notFound('Тренер');
    const clients = actor.client
      ? [actor.client]
      : db.data.clients.filter((client) => client.trainerId === actor.trainer?.id);
    const allMessages = db.data.messages;
    const conversations: Conversation[] = clients.map((client) => {
      const messages = allMessages.filter((message) => message.clientId === client.id);
      return {
        clientId: client.id,
        name: fullName(assigned ?? client),
        starred: client.starred,
        unread: messages.filter(
          (message) => message.authorId !== actor.user.id && message.readAt === null,
        ).length,
        lastMessage: messages.at(-1) ?? null,
      };
    });
    conversations.sort(
      (a, b) =>
        Number(b.starred) - Number(a.starred) ||
        (b.lastMessage?.createdAt ?? '').localeCompare(a.lastMessage?.createdAt ?? '') ||
        a.name.localeCompare(b.name, 'ru'),
    );
    return HttpResponse.json(conversations);
  });

  r.get('/chat/:clientId', ({ request, db, params }) => {
    const clientId = params['clientId'] ?? '';
    authorize(db, request, clientId);
    return HttpResponse.json(db.data.messages.filter((message) => message.clientId === clientId));
  });

  r.post('/chat/:clientId', async ({ request, db, params }) => {
    const clientId = params['clientId'] ?? '';
    const actor = authorize(db, request, clientId);
    const input = validate(messageInputSchema, await readJson(request));
    const previous = db.data.messages.find((message) => message.id === input.id);
    if (previous) {
      if (
        previous.authorId === actor.user.id &&
        previous.clientId === clientId &&
        previous.text === input.text &&
        previous.photoId === input.photoId
      )
        return HttpResponse.json(previous);
      throw conflict('Сообщение с таким идентификатором уже существует');
    }
    if (input.photoId) assertOwnPhotos(db, actor.user.id, [input.photoId]);
    const message: ChatMessage = {
      ...input,
      clientId,
      authorId: actor.user.id,
      createdAt: db.clock.now(),
      readAt: null,
    };
    db.mutate((state) => void state.messages.push(message));
    return HttpResponse.json(message, { status: 201 });
  });

  r.post('/chat/:clientId/read', async ({ request, db, params }) => {
    const clientId = params['clientId'] ?? '';
    const actor = authorize(db, request, clientId);
    const { ids } = validate(
      z.object({ ids: z.array(idSchema).max(100) }),
      await readJson(request),
    );
    const targets = new Set(ids);
    const now = db.clock.now();
    const updated = db.mutate((state) => {
      let count = 0;
      for (const message of state.messages) {
        if (
          message.clientId === clientId &&
          message.authorId !== actor.user.id &&
          message.readAt === null &&
          targets.has(message.id)
        ) {
          message.readAt = now;
          count++;
        }
      }
      return count;
    });
    return HttpResponse.json({ updated });
  });
}
