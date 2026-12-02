import { buildSeedData, DEMO_CLIENT_ID, DEMO_TODAY } from '@/mocks/db/seed';

const seed = buildSeedData(DEMO_TODAY);

export { DEMO_CLIENT_ID, DEMO_TODAY };
export const demoTrainer = seed.trainer;
export const demoClients = seed.clients;
export const demoReports = seed.reports;
export const demoComments = seed.comments;

export const clientById = (id: string) => demoClients.find((c) => c.id === id);
export const reportsOf = (clientId: string) => demoReports.filter((r) => r.clientId === clientId);
export const commentsOf = (clientId: string) => demoComments.filter((c) => c.clientId === clientId);
