export type UserRole = 'CLIENT' | 'VALIDATOR' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export type PackageModelType = 'SHORTLIST' | 'SUCCESS_HIRE' | 'HYBRID';

export type JobStatus =
  | 'SUBMITTED'
  | 'SOURCING'
  | 'VALIDATION'
  | 'SHORTLIST_READY'
  | 'DELIVERED'
  | 'INTERVIEWING'
  | 'HIRED'
  | 'CLOSED';

export type ApplicationStage =
  | 'APPLIED'
  | 'AI_SCREENED'
  | 'VALIDATION_SCHEDULED'
  | 'VALIDATED'
  | 'REJECTED'
  | 'SHORTLISTED'
  | 'HIRED'
  | 'DECLINED';

export type ClientDecision = 'PENDING' | 'INTERVIEW' | 'HIRED' | 'DECLINED';
export type ValidationRecommendation = 'APPROVE_SHORTLIST' | 'HOLD' | 'REJECT';
export type InvoiceTriggerType = 'SHORTLIST_DELIVERY' | 'HIRE_COMPLETION';
export type InvoiceStatus = 'ISSUED' | 'PENDING_VERIFICATION' | 'PAID' | 'OVERDUE' | 'VOID';

export interface User {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  companyId: string;
  status: UserStatus;
  createdAt: string;
  lastLoginAt: string;
}

export interface Company {
  companyId: string;
  companyName: string;
  industry: string;
  sizeBand: string;
  website: string;
  billingEmail: string;
  referralCode: string;
  referredByCompanyId: string;
  creditBalance: number;
  createdAt: string;
}

export interface ServicePackage {
  packageId: string;
  name: string;
  modelType: PackageModelType;
  shortlistFee: number;
  hireFixedFee: number;
  hireSalaryPct: number;
  guaranteeDays: number;
  description: string;
  isActive: boolean | string;
}

export interface PublicSettings {
  CURRENCY: string;
  REFERRAL_REWARD_AMOUNT: string;
  INVOICE_DUE_DAYS: string;
  SUPPORT_EMAIL: string;
  COMPANY_LEGAL_NAME: string;
  SOCIAL_LINKEDIN: string;
  SOCIAL_X: string;
  SOCIAL_YOUTUBE: string;
  SOCIAL_GITHUB: string;
  PAYMENT_INSTRUCTIONS?: string;
}

export interface PublicJob {
  jobId: string;
  title: string;
  department: string;
  seniority: string;
  locationType: string;
  location: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  mustHaveSkills: string;
  niceToHaveSkills: string;
  description: string;
  companyName: string;
  createdAt: string;
}

export interface JobListItem {
  jobId: string;
  companyId: string;
  companyName: string;
  assignedValidatorId: string;
  assignedValidatorName: string;
  title: string;
  department: string;
  seniority: string;
  locationType: string;
  location: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  packageId: string;
  packageName: string;
  isPublic: boolean | string;
  status: JobStatus;
  targetDate: string;
  createdAt: string;
  updatedAt: string;
  counts: {
    total?: number;
    validated?: number;
    shortlisted: number;
    hired: number;
  };
}

export interface JobRequestFull {
  jobId: string;
  companyId: string;
  createdByUserId: string;
  assignedValidatorId: string;
  title: string;
  department: string;
  seniority: string;
  locationType: string;
  location: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  packageId: string;
  mustHaveSkills: string;
  niceToHaveSkills: string;
  description: string;
  jdDriveFileId: string;
  aiRubricJson: string;
  aiSourcingKitJson: string;
  isPublic: boolean | string;
  status: JobStatus;
  targetDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiAnalysis {
  mode: string;
  overallScore: number;
  tier: string;
  criteriaScores: Array<{ criterion: string; score: number; note: string }>;
  strengths: string[];
  gaps: string[];
  validationQuestions: string[];
  summary: string;
}

export interface ValidationLog {
  validationId: string;
  applicationId: string;
  validatorUserId: string;
  techFitScore: number;
  commScore: number;
  cultureScore: number;
  compAligned: boolean | string;
  workAuthVerified: boolean | string;
  recommendation: ValidationRecommendation;
  summaryPitch: string;
  createdAt: string;
}

export interface EnrichedApplication {
  applicationId: string;
  jobId: string;
  candidateId: string;
  stage: ApplicationStage;
  aiScore: number | string;
  aiAnalysis: AiAnalysis | null;
  humanScore: number | string;
  humanNotes: string;
  validatedAt: string;
  clientDecision: ClientDecision;
  clientFeedback: string;
  validation: ValidationLog | null;
  candidate: {
    candidateId: string;
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedinUrl: string;
    yearsExperience: number;
    currentTitle: string;
    skillsCsv: string;
    hasCvFile: boolean;
    cvDriveFileId: string;
    source: string;
  };
}

export interface Shortlist {
  shortlistId: string;
  jobId: string;
  companyId: string;
  applicationIdsJson: string;
  publishedByUserId: string;
  publishedAt: string;
  guaranteeExpiresAt: string;
  replacementUsedCount: number;
  status: 'DRAFT' | 'PUBLISHED' | 'COMPLETED';
}

export interface Interview {
  interviewId: string;
  applicationId: string;
  jobId: string;
  interviewType: 'HUMAN_VALIDATION' | 'CLIENT_INTERVIEW';
  scheduledStart: string;
  durationMins: number;
  calendarEventId: string;
  meetingLink: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  createdByUserId: string;
  createdAt: string;
}

export interface PoolSuggestion {
  candidateId: string;
  fullName: string;
  currentTitle: string;
  yearsExperience: number;
  skillsCsv: string;
  location: string;
  quickScore: number;
}

export interface JobDetailResponse {
  job: JobRequestFull;
  company: Company | null;
  pkg: ServicePackage | null;
  shortlist: Shortlist | null;
  applications: EnrichedApplication[];
  interviews: Interview[];
  poolSuggestions: PoolSuggestion[];
}

export interface Invoice {
  invoiceId: string;
  invoiceNumber: string;
  companyId: string;
  companyName?: string;
  jobId: string;
  jobTitle?: string;
  triggerType: InvoiceTriggerType;
  baseAmount: number;
  creditApplied: number;
  totalAmount: number;
  currency: string;
  agreedHireSalary: number;
  status: InvoiceStatus;
  dueDate: string;
  paidAt: string;
  verifiedByAdminId: string;
  driveFileId: string;
  lastReminderAt: string;
  createdAt: string;
}

export interface Referral {
  referralId: string;
  referrerCompanyId: string;
  referredCompanyId: string;
  referralCode: string;
  rewardAmount: number;
  status: 'PENDING' | 'QUALIFIED' | 'CREDITED';
  createdAt: string;
  creditedAt: string;
}

export interface ReferralDashboardData {
  referralCode?: string;
  creditBalance?: number;
  rewardAmount?: number;
  referrals: Referral[];
}

export interface SupportTicket {
  ticketId: string;
  userId: string;
  email: string;
  name: string;
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  adminReply: string;
  createdAt: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  linkRoute: string;
  isRead: boolean | string;
  createdAt: string;
}

export interface AuditLog {
  auditId: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  detailsJson: string;
  timestamp: string;
}

export interface ErrorLog {
  errorId: string;
  context: string;
  message: string;
  stack: string;
  timestamp: string;
}

export interface AdminDashboardData {
  kpis: {
    totalCompanies: number;
    totalRoles: number;
    deliveredShortlists: number;
    totalHires: number;
    totalApplications: number;
    aiToValidatedRatePct: number;
    shortlistToHireRatePct: number;
    avgTurnaroundHours: number;
    paidRevenue: number;
    pendingRevenue: number;
    creditedReferrals: number;
    mailQuotaRemaining: number;
    geminiConfigured: boolean;
  };
  users: User[];
  companies: Company[];
  packages: ServicePackage[];
  settings: PublicSettings;
  tickets: SupportTicket[];
  auditLogs: AuditLog[];
  errorLogs: ErrorLog[];
}

export interface FileUploadPayload {
  fileName: string;
  base64Data: string;
}

export interface FileDownloadResponse {
  fileId: string;
  fileName: string;
  mimeType: string;
  base64Data: string;
}

export interface PublicBootstrapData {
  packages: ServicePackage[];
  settings: PublicSettings;
  openJobs: PublicJob[];
}

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: {
    requestId: string;
    timestamp: string;
  };
}
