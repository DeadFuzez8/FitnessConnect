import { setupServer } from 'msw/node';
import { mockApiHandlers } from './mock-api';

export const server = setupServer(...mockApiHandlers);
