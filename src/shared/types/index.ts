export type Role =
  | 'SUPER_ADMIN'
  | 'ZONE_ADMIN'
  | 'MASJID_ADMIN'
  | 'FINANCE_OFFICER'
  | 'ULAMA_COMMITTEE'
  | 'VIEWER';

export type Permission =
  | 'institution.view'
  | 'institution.create'
  | 'institution.edit'
  | 'institution.approve'
  | 'institution.export'
  | 'person.view'
  | 'person.view_contact'
  | 'person.create'
  | 'person.edit'
  | 'campaign.view'
  | 'campaign.create'
  | 'campaign.approve_zakat'
  | 'donation.view'
  | 'expense.view'
  | 'expense.create'
  | 'event.view'
  | 'event.create'
  | 'approval.view'
  | 'report.view'
  | 'user.manage'
  | 'audit.view'
  | 'settings.manage'
  | 'announcement.view'
  | 'announcement.create'
  | 'announcement.publish'
  | 'announcement.approve'
  | 'membership.view'
  | 'membership.manage'
  | 'membership.payments'
  | 'membership.refund';

export type CalendarSystem = 'ethiopian' | 'gregorian' | 'hijri';
export type AppLocale = 'am' | 'en';
export type ThemeMode = 'light' | 'dark';
export type Density = 'comfortable' | 'compact';

export interface Zone {
  id: string;
  nameAm: string;
  nameEn: string;
}

export interface City {
  id: string;
  zoneId: string;
  nameAm: string;
  nameEn: string;
}

export interface SubCity {
  id: string;
  cityId: string;
  nameAm: string;
  nameEn: string;
}

export interface SubCityAlias {
  id: string;
  subCityId: string;
  alias: string;
}

export type InstitutionType =
  | 'masjid'
  | 'madrasa'
  | 'harima'
  | 'iddir'
  | 'school'
  | 'charity'
  | 'income_property';

export type LandStatus = 'has_map' | 'no_map' | 'waqf' | 'purchased' | 'rented' | 'other';
export type InstitutionStatus =
  | 'active'
  | 'inactive'
  | 'ordered_to_demolish'
  | 'under_construction'
  | 'disputed';
export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type IncomeAcquiredBy = 'waqf' | 'purchase' | 'around_masjid' | 'other';

export type PublicAmenity =
  | 'womens_prayer'
  | 'ablution'
  | 'parking'
  | 'wheelchair'
  | 'quran_classes'
  | 'library'
  | 'travelers'
  | 'water';
export type KhutbahLanguage = 'Amharic' | 'Arabic' | 'Afaan_Oromo' | 'English';
export type PublicInstitutionType = 'masjid' | 'madrasa' | 'school' | 'charity';

export interface Institution {
  id: string;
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
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  approvalStatus: ApprovalStatus;
  managerName?: string;
  managerPhone?: string;
  level?: string;
  coordinatorName?: string;
  coordinatorPhone?: string;
  acquiredBy?: IncomeAcquiredBy;
  usedFor?: string;
  contactPhone?: string;
  publicVisible?: boolean;
  publicPhone?: string;
  jumuahTime?: string;
  eidPrayerNote?: string;
  amenities?: PublicAmenity[];
  khutbahLanguages?: KhutbahLanguage[];
  publicDescriptionAm?: string;
  publicDescriptionEn?: string;
  photos?: string[];
  publicNotes?: string;
}

export interface Person {
  id: string;
  fullName: string;
  phone?: string;
  email?: string;
  photoUrl?: string;
  isPublic: boolean;
  notes?: string;
}

export type PositionBody =
  | 'zone_executive'
  | 'ulama_council'
  | 'youth'
  | 'women'
  | 'scholars'
  | 'sharia_court'
  | 'masjid_committee';

export interface Position {
  id: string;
  personId: string;
  body: PositionBody;
  title: string;
  zoneId?: string;
  institutionId?: string;
  termStart?: string;
  termEnd?: string;
  isActive: boolean;
}

export type DocumentKind = 'deed_map' | 'photo' | 'letter' | 'other';

export interface Document {
  id: string;
  institutionId: string;
  kind: DocumentKind;
  fileName: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
  verified: boolean;
}

export type FundType = 'zakat' | 'sadaqah' | 'waqf' | 'emergency' | 'membership';
export type CampaignCategory =
  | 'building'
  | 'feeding'
  | 'zakat'
  | 'sadaqah'
  | 'education'
  | 'emergency';
export type CampaignStatus =
  | 'draft'
  | 'pending_approval'
  | 'active'
  | 'paused'
  | 'completed'
  | 'rejected';
export type ZakatEligibility = 'not_applicable' | 'pending_review' | 'approved' | 'rejected';
export type ZakatCategory =
  | 'fuqara'
  | 'masakin'
  | 'amilin'
  | 'muallaf'
  | 'riqab'
  | 'gharimin'
  | 'fi_sabilillah'
  | 'ibn_sabil';

export interface CampaignBudgetItem {
  id: string;
  item: string;
  quantity: number;
  unitPrice: number;
}

export interface CampaignUpdate {
  id: string;
  title: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  slug?: string;
  featured?: boolean;
  titleAm: string;
  titleEn?: string;
  description: string;
  category: CampaignCategory;
  fundType: FundType;
  goalAmount: number;
  raisedAmount: number;
  startDate: string;
  endDate: string;
  institutionId?: string;
  zoneId?: string;
  status: CampaignStatus;
  zakatEligible: ZakatEligibility;
  zakatCategory?: ZakatCategory;
  zakatChecklist?: Record<string, boolean>;
  zakatReviewNote?: string;
  coverImage?: string;
  suggestedAmounts?: number[];
  allowRecurring?: boolean;
  beneficiaryDescription?: string;
  location?: string;
  budgetItems?: CampaignBudgetItem[];
  updates?: CampaignUpdate[];
  documents?: Array<{ id: string; fileName: string; kind: string; url: string }>;
  publicSummaryAm?: string;
  publicSummaryEn?: string;
  galleryImages?: string[];
  allowCustomAmount?: boolean;
  minAmount?: number;
}

export type AnnouncementCategory =
  | 'program'
  | 'ramadan'
  | 'eid'
  | 'hajj'
  | 'meeting'
  | 'campaign'
  | 'urgent'
  | 'general';
export type AnnouncementScopeLevel = 'region' | 'zone' | 'institution';
export type AnnouncementStatus =
  | 'draft'
  | 'pending_approval'
  | 'scheduled'
  | 'published'
  | 'archived'
  | 'rejected';

export interface AnnouncementAttachment {
  id: string;
  name: string;
  url: string;
  mediaType: 'pdf' | 'image';
}

export interface Announcement {
  id: string;
  slug: string;
  titleAm: string;
  titleEn?: string;
  bodyAm: string;
  bodyEn?: string;
  category: AnnouncementCategory;
  scopeLevel: AnnouncementScopeLevel;
  zoneId?: string;
  institutionId?: string;
  coverImage?: string;
  attachments: AnnouncementAttachment[];
  publishAt: string;
  expiresAt?: string;
  pinned: boolean;
  urgent: boolean;
  linkedEventId?: string;
  linkedCampaignId?: string;
  status: AnnouncementStatus;
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicAnnouncement
  extends Omit<Announcement, 'createdBy' | 'approvedBy'> {
  zoneNameAm?: string;
  institutionNameAm?: string;
  linkedEvent?: Pick<Event, 'id' | 'titleAm' | 'titleEn' | 'startDateTime' | 'location' | 'lat' | 'lng'>;
  linkedCampaign?: Pick<
    Campaign,
    'id' | 'slug' | 'titleAm' | 'titleEn' | 'coverImage' | 'goalAmount' | 'raisedAmount' | 'fundType'
  >;
}

export type Gateway = 'telebirr' | 'chapa' | 'arifpay' | 'santimpay' | 'cash' | 'bank';
export type DonationStatus = 'pending' | 'success' | 'failed' | 'refunded' | 'cancelled' | 'expired';

export interface Donation {
  id: string;
  campaignId: string;
  amount: number;
  currency: 'ETB';
  gateway: Gateway;
  txRef: string;
  status: DonationStatus;
  donorName?: string;
  donorPhone?: string;
  isAnonymous: boolean;
  createdAt: string;
  receiptNumber?: string;
  depositSlipUrl?: string;
  timeline?: Array<{ step: string; at: string }>;
  source?: 'public_site' | 'offline' | 'membership';
  showNamePublicly?: boolean;
  donorMessage?: string;
}

export type ExpenseCategory =
  | 'construction_materials'
  | 'labor'
  | 'food'
  | 'transport'
  | 'administrative'
  | 'other';

export interface Expense {
  id: string;
  campaignId: string;
  amount: number;
  description: string;
  category: string;
  receiptUrl?: string;
  approvedBy?: string;
  approvalStatus?: ApprovalStatus;
  isReportPublished?: boolean;
  date: string;
}

export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';
export type PaymentStatus = 'pending' | 'paid' | 'free' | 'refunded';

export interface Event {
  id: string;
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
  cancelReason?: string;
  capacity?: number;
  registeredCount: number;
  status: EventStatus;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  paymentStatus: PaymentStatus;
  registeredAt: string;
  checkedIn?: boolean;
  checkedInAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  zoneId?: string;
  institutionId?: string;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ip?: string;
  createdAt: string;
}

export type ScopeKind = 'region' | 'zone' | 'institution';

export interface Scope {
  kind: ScopeKind;
  zoneId?: string;
  institutionId?: string;
}

export type FeeSchedulePeriod = 'ramadan'|'annual'|'monthly'|'custom';
export type FeeScheduleStatus = 'draft'|'active'|'closed';
export type MemberStatus = 'pending'|'active'|'inactive'|'suspended';
export type MembershipPaymentStatus = 'pending'|'success'|'failed'|'refunded';

export interface FeeCategory {
  id: string;
  nameAm: string;
  nameEn?: string;
  amount: number;
}

export interface FeeSchedule {
  id: string;
  nameAm: string;
  nameEn?: string;
  periodType: FeeSchedulePeriod;
  hijriYear?: number;
  ethiopianYear?: number;
  startDate: string;
  endDate: string;
  dueDate: string;
  categories: FeeCategory[];
  allowPayMore: boolean;
  scopeLevel: 'region'|'zone'|'institution';
  zoneId?: string;
  institutionId?: string;
  allocation: { masjidPct: number; zonePct: number; regionPct: number };
  status: FeeScheduleStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  memberNo: string;
  fullNameAm: string;
  fullNameEn?: string;
  phone: string;
  zoneId: string;
  institutionId: string;
  categoryId?: string;
  status: MemberStatus;
  joinedAt: string;
  notes?: string;
}

export interface MembershipPayment {
  id: string;
  memberId: string;
  scheduleId: string;
  categoryId: string;
  amount: number;
  status: MembershipPaymentStatus;
  source: 'public_site'|'offline';
  txRef?: string;
  donationId?: string;
  receiptNo: string;
  collectedBy?: string;
  offlineReceiptBookNo?: string;
  paidAt: string;
  allocationSnapshot: { masjidAmount: number; zoneAmount: number; regionAmount: number };
}
