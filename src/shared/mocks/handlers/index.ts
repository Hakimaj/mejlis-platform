import { adminHandlers } from './admin';
import { approvalHandlers } from './approvals';
import { authHandlers } from './auth';
import { campaignHandlers } from './campaigns';
import { dashboardHandlers } from './dashboard';
import { documentHandlers } from './documents';
import { donationHandlers } from './donations';
import { eventHandlers } from './events';
import { expenseHandlers } from './expenses';
import { geographyHandlers } from './geography';
import { institutionHandlers } from './institutions';
import { peopleHandlers } from './people';
import { publicHandlers } from './public';
import { announcementHandlers } from './announcements';
import { searchHandlers } from './search';

export const handlers = [
  ...authHandlers,
  ...geographyHandlers,
  ...dashboardHandlers,
  ...institutionHandlers,
  ...documentHandlers,
  ...peopleHandlers,
  ...campaignHandlers,
  ...donationHandlers,
  ...expenseHandlers,
  ...eventHandlers,
  ...approvalHandlers,
  ...adminHandlers,
  ...searchHandlers,
  ...publicHandlers,
  ...announcementHandlers,
];
