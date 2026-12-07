import type {
  Donation,
  Event,
  FundType,
  Institution,
  InstitutionType,
  LandStatus,
  Role,
  User,
} from './index';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Session {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface TwoFactorChallenge {
  requiresTwoFactor: true;
  challengeId: string;
  destination: string;
}

export type LoginResponse = Session | TwoFactorChallenge;

export interface LoginInput {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface DashboardFundBreakdown {
  zakat: number;
  sadaqah: number;
  waqf: number;
  emergency: number;
}

export interface FundSeriesPoint extends DashboardFundBreakdown {
  month: string;
  labelAm: string;
  labelEn: string;
}

export interface MasjidZoneCount {
  zoneId: string;
  nameAm: string;
  nameEn: string;
  count: number;
}

export interface PendingApproval {
  id: string;
  entityType: 'institution' | 'campaign' | 'zakat';
  title: string;
  submittedAt: string;
  href: string;
}

export interface AttentionItem {
  id: string;
  kind: 'missing_area' | 'duplicate_name' | 'missing_map' | 'missing_phone' | 'campaign_overdue';
  title: string;
  href: string;
}

export interface DashboardSummary {
  totalMasjids: number;
  masjidsWithoutMap: number;
  activeCampaigns: number;
  fundsThisMonth: DashboardFundBreakdown;
  pendingApprovals: number;
  upcomingEvents: number;
  fundsOverTime: FundSeriesPoint[];
  masjidsByZone: MasjidZoneCount[];
  recentDonations: (Donation & { campaignTitle: string; fundType: FundType })[];
  pendingApprovalsList: PendingApproval[];
  upcomingEventsList: Event[];
  needsAttention: AttentionItem[];
  scope: { kind: 'region' | 'zone' | 'institution'; labelAm: string; labelEn: string };
}

export type SearchEntityType = 'institution' | 'person' | 'campaign';

export interface SearchResultItem {
  id: string;
  type: SearchEntityType;
  title: string;
  subtitle?: string;
  href: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResultItem[];
  total: number;
}

export interface NotificationItem {
  id: string;
  messageKey: string;
  params?: Record<string, string | number>;
  href: string;
  createdAt: string;
  read: boolean;
  tone: 'info' | 'success' | 'warning';
}

export interface NotificationResponse {
  items: NotificationItem[];
  unread: number;
}

export interface InstitutionListParams {
  type?: InstitutionType;
  q?: string;
  zoneId?: string;
  subCityId?: string;
  status?: string;
  landStatus?: LandStatus | '';
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface InstitutionListItem extends Institution {
  zoneNameAm: string;
  subCityNameAm?: string;
}

export interface DevLoginInput {
  role: Role;
}

export interface RevealLogInput {
  personId: string;
  field: 'phone' | 'email';
}
