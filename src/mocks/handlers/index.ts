import { authHandlers } from './auth';
import { geographyHandlers } from './geography';
import { institutionHandlers } from './institutions';
import { dashboardHandlers } from './dashboard';
import { searchHandlers } from './search';

export const handlers = [
  ...authHandlers,
  ...geographyHandlers,
  ...institutionHandlers,
  ...dashboardHandlers,
  ...searchHandlers,
];
