import type { Client } from '@/entities/client/model';
import type { Trainer } from '@/entities/trainer/model';
import type { PublicUser } from '@/entities/user/model';
import type { MockDatabase } from '../db/database';
import type { ClientRecord, TrainerRecord, UserRecord } from '../db/state';
import { notFound } from './http';

const userOf = (db: MockDatabase, userId: string) => {
  const user = db.data.users.find((u) => u.id === userId);
  if (!user) throw notFound('Пользователь');
  return user;
};

export const toClient = (db: MockDatabase, record: ClientRecord): Client => ({
  ...record,
  email: userOf(db, record.userId).email,
});

export const toTrainer = (db: MockDatabase, record: TrainerRecord): Trainer => {
  const { email } = userOf(db, record.userId);
  if (!email) throw notFound('Почта тренера');
  return { ...record, email };
};

export const toPublicUser = ({ id, role, email }: UserRecord, phone?: string): PublicUser => ({
  id,
  role,
  ...(email ? { email } : phone ? { phone } : {}),
});

export function findClient(db: MockDatabase, id: string) {
  const client = db.data.clients.find((c) => c.id === id);
  if (!client) throw notFound('Клиент');
  return client;
}
