import { clientSchema } from '@/entities/client/model';
import { commentSchema } from '@/entities/comment/model';
import { assignmentSchema, dayPlanSchema } from '@/entities/nutrition/model';
import { progressReportSchema } from '@/entities/report/model';
import { trainerSchema } from '@/entities/trainer/model';
import { testClock } from '@/test/mock-api';
import { DB_KEY, MockDatabase } from './database';
import { verifyPassword } from './password';
import { buildSeedData, DEMO_PASSWORD, DEMO_TODAY } from './seed';
import { memoryBlobStore, memoryTextStore } from './storage';

const open = (text = memoryTextStore(), blobs = memoryBlobStore()) =>
  MockDatabase.open({ text, blobs, clock: testClock });

describe('сиды', () => {
  const seed = buildSeedData(DEMO_TODAY);

  it('все демо-сущности проходят доменные схемы', () => {
    expect(trainerSchema.safeParse(seed.trainer).success).toBe(true);
    for (const c of seed.clients) expect(clientSchema.safeParse(c).error).toBeUndefined();
    for (const r of seed.reports) expect(progressReportSchema.safeParse(r).error).toBeUndefined();
    for (const c of seed.comments) expect(commentSchema.safeParse(c).error).toBeUndefined();
    for (const d of seed.dayPlans) expect(dayPlanSchema.safeParse(d).error).toBeUndefined();
    for (const a of seed.assignments) expect(assignmentSchema.safeParse(a).error).toBeUndefined();
  });

  it('каждый комментарий ссылается на существующий отчёт того же клиента', () => {
    for (const c of seed.comments) {
      const report = seed.reports.find((r) => r.id === c.reportId);
      expect(report).toMatchObject({ clientId: c.clientId, date: c.reportDate });
    }
  });

  it('сдвигает даты к текущему дню, сохраняя связи', () => {
    const later = buildSeedData('2027-01-18');
    const last = (s: typeof seed) =>
      s.reports.filter((r) => r.clientId === 'anna-sokolova').at(-1)?.date;
    expect(last(seed)).toBe('2026-11-16');
    expect(last(later)).toBe('2027-01-16');
    const comment = later.comments[0];
    expect(later.reports.find((r) => r.id === comment?.reportId)?.date).toBe(comment?.reportDate);
  });

  it('возвращает независимые копии', () => {
    const a = buildSeedData();
    const [client] = a.clients;
    if (client) client.firstName = 'Изменено';
    expect(buildSeedData().clients[0]?.firstName).not.toBe('Изменено');
  });
});

describe('MockDatabase', () => {
  it('добавляет пустую переписку в старую базу и подхватывает сообщение из другой вкладки', async () => {
    const text = memoryTextStore();
    const seed = await open(text);
    const { messages: _messages, ...legacy } = seed.data;
    text.write(DB_KEY, JSON.stringify(legacy));

    const client = await open(text);
    const trainer = await open(text);
    expect(client.recovered).toBe(false);
    expect(client.data.messages).toEqual([]);
    expect(client.data.reports).toHaveLength(legacy.reports.length);

    client.mutate((draft) =>
      draft.messages.push({
        id: 'msg_existing',
        clientId: 'anna-sokolova',
        authorId: 'usr_anna-sokolova',
        text: 'Готово',
        createdAt: testClock.now(),
        readAt: null,
      }),
    );
    expect(trainer.data.messages[0]?.text).toBe('Готово');
    trainer.mutate((draft) => {
      const message = draft.messages[0];
      if (message) message.readAt = testClock.now();
    });
    expect(client.data.messages[0]?.readAt).toBe(testClock.now());
  });
  it('создаёт базу из сидов с рабочими демо-паролями', async () => {
    const db = await open();
    expect(db.data.users).toHaveLength(9);
    const trainer = db.data.users.find((u) => u.role === 'trainer');
    expect(
      trainer && (await verifyPassword(DEMO_PASSWORD, trainer.passwordHash, trainer.passwordSalt)),
    ).toBe(true);
    expect(
      trainer && (await verifyPassword('wrong-pass1', trainer.passwordHash, trainer.passwordSalt)),
    ).toBe(false);
  });

  it('данные переживают «перезагрузку»: новая база читает то же хранилище', async () => {
    const text = memoryTextStore();
    const first = await open(text);
    first.mutate((s) => {
      const [client] = s.clients;
      if (client) client.starred = false;
    });
    const second = await open(text);
    expect(second.data.clients[0]?.starred).toBe(false);
    expect(second.recovered).toBe(false);
  });

  it('при ошибке внутри изменения данные остаются прежними', async () => {
    const db = await open();
    const before = db.data.reports.length;
    expect(() =>
      db.mutate((s) => {
        s.reports.pop();
        throw new Error('сбой');
      }),
    ).toThrow('сбой');
    expect(db.data.reports).toHaveLength(before);
  });

  it('повреждённые или устаревшие данные заменяются сидами', async () => {
    const broken = await open(memoryTextStore({ [DB_KEY]: '{не json' }));
    expect(broken.recovered).toBe(true);
    expect(broken.data.clients).toHaveLength(8);

    const wrongShape = await open(memoryTextStore({ [DB_KEY]: JSON.stringify({ version: 1 }) }));
    expect(wrongShape.recovered).toBe(true);
  });

  it('сброс возвращает сиды и удаляет загруженные фото', async () => {
    const blobs = memoryBlobStore();
    const db = await open(memoryTextStore(), blobs);
    await blobs.put('pho_1', { type: 'image/png', bytes: new Uint8Array([1]).buffer });
    db.mutate((s) => void s.clients.splice(0, 1));
    await db.reset();
    expect(db.data.clients).toHaveLength(8);
    expect(await blobs.get('pho_1')).toBeNull();
  });
});
