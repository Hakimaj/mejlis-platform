import type {
  ApprovalStatus,
  AuditLog,
  Campaign,
  CampaignCategory,
  CampaignStatus,
  Document,
  DocumentKind,
  Donation,
  DonationStatus,
  Event,
  EventRegistration,
  EventStatus,
  Expense,
  FundType,
  Gateway,
  Institution,
  InstitutionStatus,
  InstitutionType,
  LandStatus,
  Person,
  Position,
  PositionBody,
  Role,
  User,
  ZakatCategory,
  ZakatEligibility,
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
  kind:
    | 'missing_area'
    | 'duplicate_name'
    | 'missing_map'
    | 'missing_phone'
    | 'campaign_overdue'
    | 'term_ended'
    | 'campaign_low_progress'
    | 'pending_verification';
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
  institutionsByLandStatus?: Array<{ status: string; count: number }>;
  campaignsByStatus?: Array<{ status: string; count: number }>;
  compareZones?: Array<{ zoneId: string; nameAm: string; nameEn: string; institutions: number; raised: number }>;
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
  cityId?: string;
  subCityId?: string;
  status?: string;
  landStatus?: LandStatus | '';
  approvalStatus?: ApprovalStatus | '';
  yearFrom?: number;
  yearTo?: number;
  areaMin?: number;
  areaMax?: number;
  missingData?: boolean;
  hasMapDoc?: boolean;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface InstitutionListItem extends Institution {
  zoneNameAm: string;
  cityNameAm?: string;
  subCityNameAm?: string;
  documentCount?: number;
  hasMapDoc?: boolean;
}

export interface InstitutionPersonLink {
  position: Position;
  person: Person;
}

export interface InstitutionDetail {
  institution: Institution;
  zoneNameAm: string;
  zoneNameEn: string;
  cityNameAm: string;
  cityNameEn: string;
  subCityNameAm?: string;
  subCityNameEn?: string;
  parentInstitution?: Pick<Institution, 'id' | 'type' | 'nameAm' | 'nameEn'>;
  documents: Document[];
  people: InstitutionPersonLink[];
  linkedInstitutions: InstitutionListItem[];
  linkedCampaigns: Campaign[];
  auditLogs: AuditLog[];
}

export interface InstitutionInput {
  type: InstitutionType;
  nameAm: string;
  nameEn?: string;
  zoneId: string;
  cityId: string;
  subCityId?: string;
  kebele?: string;
  areaSqm?: number;
  yearFounded?: number;
  landStatus: LandStatus;
  status: InstitutionStatus;
  lat?: number;
  lng?: number;
  notes?: string;
  parentInstitutionId?: string;
  approvalStatus?: ApprovalStatus;
  managerName?: string;
  managerPhone?: string;
  level?: string;
  coordinatorName?: string;
  coordinatorPhone?: string;
  acquiredBy?: Institution['acquiredBy'];
  usedFor?: string;
  contactPhone?: string;
  leadership?: Array<{ personId: string; title: string }>;
}

export interface DuplicateMatch {
  id: string;
  nameAm: string;
  nameEn?: string;
  subCityNameAm?: string;
  type: InstitutionType;
}

export interface BulkInstitutionInput {
  ids: string[];
  action: 'change_status' | 'submit_approval' | 'delete';
  status?: InstitutionStatus;
}

export interface ImportInstitutionRow {
  rowIndex: number;
  data: Partial<InstitutionInput>;
  mode?: 'create' | 'update';
  existingId?: string;
}

export interface ImportSummary {
  created: number;
  updated: number;
  skipped: number;
  errors: Array<{ rowIndex: number; message: string }>;
}

export interface PersonListParams {
  q?: string;
  body?: PositionBody | '';
  title?: string;
  zoneId?: string;
  institutionId?: string;
  isActive?: 'true' | 'false' | '';
  hasContact?: 'true' | 'false' | '';
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface PositionWithLabels extends Position {
  zoneNameAm?: string;
  zoneNameEn?: string;
  institutionNameAm?: string;
  institutionNameEn?: string;
}

export interface PersonListItem extends Person {
  positions: PositionWithLabels[];
}

export interface PersonDetail {
  person: Person;
  positions: PositionWithLabels[];
  auditLogs: AuditLog[];
}

export interface PersonInput {
  fullName: string;
  phone?: string;
  email?: string;
  photoUrl?: string;
  isPublic: boolean;
  notes?: string;
}

export interface PositionInput {
  body: PositionBody;
  title: string;
  zoneId?: string;
  institutionId?: string;
  termStart?: string;
  termEnd?: string;
  isActive: boolean;
}

export interface DocumentUploadInput {
  kind: DocumentKind;
  fileName: string;
  url: string;
  verified?: boolean;
}

export interface DevLoginInput {
  role: Role;
}

export interface RevealLogInput {
  personId: string;
  field: 'phone' | 'email';
}

export interface CampaignListParams {
  q?: string;
  category?: CampaignCategory | '';
  fundType?: FundType | '';
  status?: CampaignStatus | '';
  zoneId?: string;
  institutionId?: string;
  zakatEligible?: ZakatEligibility | '';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'newest' | 'closest_goal' | 'ending_soon';
  page?: number;
  pageSize?: number;
}

export interface CampaignListItem extends Campaign {
  zoneNameAm?: string;
  institutionNameAm?: string;
  donorCount: number;
}

export interface CampaignDetail {
  campaign: Campaign;
  zoneNameAm?: string;
  institutionNameAm?: string;
  donorCount: number;
  averageGift: number;
  gatewaySplit: Array<{ gateway: Gateway; amount: number; count: number }>;
  donations: Donation[];
  expenses: Expense[];
  auditLogs: AuditLog[];
}

export interface CampaignInput {
  titleAm: string;
  titleEn?: string;
  description: string;
  category: CampaignCategory;
  fundType: FundType;
  goalAmount: number;
  startDate: string;
  endDate: string;
  institutionId?: string;
  zoneId?: string;
  status?: CampaignStatus;
  zakatEligible?: ZakatEligibility;
  zakatCategory?: ZakatCategory;
  coverImage?: string;
  suggestedAmounts?: number[];
  allowRecurring?: boolean;
  beneficiaryDescription?: string;
  location?: string;
  budgetItems?: Campaign['budgetItems'];
  documents?: Campaign['documents'];
}

export interface DonationListParams {
  q?: string;
  campaignId?: string;
  fundType?: FundType | '';
  gateway?: Gateway | '';
  status?: DonationStatus | '';
  dateFrom?: string;
  dateTo?: string;
  amountMin?: number;
  amountMax?: number;
  page?: number;
  pageSize?: number;
}

export interface DonationListItem extends Donation {
  campaignTitleAm: string;
  fundType: FundType;
}

export interface DonationListResponse extends Paginated<DonationListItem> {
  totalsByFund: DashboardFundBreakdown;
}

export interface OfflineDonationInput {
  campaignId: string;
  amount: number;
  gateway: 'cash' | 'bank';
  donorName?: string;
  donorPhone?: string;
  isAnonymous: boolean;
  receiptNumber: string;
  depositSlipUrl?: string;
}

export interface ReconciliationRow {
  txRef: string;
  csvAmount: number;
  donationAmount?: number;
  donationId?: string;
  campaignTitleAm?: string;
  status: 'matched' | 'missing_in_system' | 'amount_mismatch';
}

export interface ExpenseListParams {
  campaignId?: string;
  category?: string;
  approvalStatus?: ApprovalStatus | '';
  page?: number;
  pageSize?: number;
}

export interface ExpenseListItem extends Expense {
  campaignTitleAm: string;
  fundType: FundType;
}

export interface CampaignFundsOverview {
  campaignId: string;
  titleAm: string;
  fundType: FundType;
  raised: number;
  spent: number;
  balance: number;
}

export interface ExpenseListResponse extends Paginated<ExpenseListItem> {
  overviews: CampaignFundsOverview[];
}

export interface ExpenseInput {
  campaignId: string;
  amount: number;
  description: string;
  category: string;
  date: string;
  receiptUrl?: string;
}

export interface EventListParams {
  q?: string;
  type?: string;
  status?: EventStatus | '';
  page?: number;
  pageSize?: number;
}

export interface EventInput {
  titleAm: string;
  titleEn?: string;
  type: string;
  startDateTime: string;
  endDateTime: string;
  timezone?: string;
  isRecurring?: boolean;
  location: string;
  lat?: number;
  lng?: number;
  isPaid: boolean;
  price?: number;
  linkedCampaignId?: string;
  registrationDeadline?: string;
  coverImage?: string;
  description?: string;
  capacity?: number;
  status?: EventStatus;
}

export interface EventDetailResponse {
  event: Event;
  registrations: EventRegistration[];
}

export type ApprovalKind = 'institution' | 'campaign' | 'zakat' | 'expense' | 'role_request';

export interface ApprovalComment {
  id: string;
  userId: string;
  userName: string;
  text: string;
  action?: 'approve' | 'request_changes' | 'reject' | 'comment';
  createdAt: string;
}

export interface ApprovalQueueItem {
  id: string;
  kind: ApprovalKind;
  title: string;
  subtitle: string;
  submittedBy: string;
  submittedAt: string;
  status: string;
  zoneId?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  attachments?: Array<{ fileName: string; url: string }>;
  comments: ApprovalComment[];
  campaign?: Campaign;
}

export interface UserAdminItem extends User {
  twoFactorEnabled: boolean;
  zoneNameAm?: string;
  institutionNameAm?: string;
}

export interface AuditLogItem extends AuditLog {
  userName: string;
}

export interface GatewaySetting {
  id: 'telebirr' | 'chapa' | 'arifpay' | 'santimpay';
  name: string;
  enabled: boolean;
  mode: 'test' | 'live';
  maskedKey: string;
  webhookUrl: string;
}

export interface SystemSettings {
  organization: {
    nameAm: string;
    nameEn: string;
    address: string;
    phone: string;
    email: string;
    logoUrl?: string;
  };
  gateways: GatewaySetting[];
  templates: {
    smsAm: string;
    smsEn: string;
    emailAm: string;
    emailEn: string;
  };
  fundRules: {
    expenseApprovalThreshold: number;
    receiptRequiredThreshold: number;
    zakatEligibleCategories: string[];
  };
  security: {
    sessionTimeoutMinutes: number;
    require2faRoles: Role[];
    minPasswordLength: number;
  };
  backup: {
    lastBackupAt: string;
    status: 'healthy' | 'warning';
  };
}
