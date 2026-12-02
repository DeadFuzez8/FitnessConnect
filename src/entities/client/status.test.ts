import { demoClients, demoReports, DEMO_TODAY } from '@/mocks/demo/data';
import { byAttention, toClientRow } from './status';

const rows = demoClients.map((c) => toClientRow(c, demoReports, DEMO_TODAY));
const row = (id: string) => rows.find((r) => r.client.id === id);

describe('статус клиента в списке тренера', () => {
  it('считает непросмотренные отчёты', () => {
    expect(row('elena-martynova')?.unseen).toBe(2);
    expect(row('dmitry-orlov')?.unseen).toBe(0);
  });

  it('помечает клиента без отчёта дольше 10 дней', () => {
    expect(row('igor-belov')).toMatchObject({ stale: true, daysSinceReport: 20 });
    expect(row('anna-sokolova')?.stale).toBe(false);
  });

  it('ставит наверх тех, кто ждёт реакции тренера', () => {
    const order = rows
      .filter((r) => r.client.starred)
      .sort(byAttention)
      .map((r) => r.client.id);
    expect(order).toEqual([
      'elena-martynova',
      'anna-sokolova',
      'igor-belov',
      'ksenia-lavrova',
      'dmitry-orlov',
    ]);
  });
});
