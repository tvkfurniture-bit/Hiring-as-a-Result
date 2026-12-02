import { ApplicationStage, InvoiceStatus, JobStatus, PublicSettings } from '../types';

export const APP_META = {
  NAME: 'Hiring as a Result',
  TAGLINE: '3 AI-Screened, Human-Validated Candidates Per Role',
  MAX_UPLOAD_BYTES: 4 * 1024 * 1024,
  ALLOWED_EXTENSIONS: ['pdf', 'txt', 'doc', 'docx']
} as const;

/**
 * Google Apps Script Web App /exec endpoint injected at build time via VITE_GAS_API_URL.
 * Never store private keys or admin credentials here.
 */
export const GAS_API_URL: string = (import.meta.env.VITE_GAS_API_URL || '').trim();

export const ROUTES = {
  HOME: '/',
  HOW_IT_WORKS: '/how-it-works',
  PRICING: '/pricing',
  OPEN_ROLES: '/roles',
  ABOUT: '/about',
  FAQS: '/faqs',
  CONTACT: '/contact',
  TERMS: '/terms',
  PRIVACY: '/privacy',
  LOGIN: '/login',
  REGISTER: '/register',
  CLIENT_DASHBOARD: '/client',
  VALIDATOR_WORKBENCH: '/validator',
  ADMIN_DASHBOARD: '/admin'
} as const;

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  CURRENCY: 'USD',
  REFERRAL_REWARD_AMOUNT: '250',
  INVOICE_DUE_DAYS: '14',
  SUPPORT_EMAIL: 'support@example.com',
  COMPANY_LEGAL_NAME: 'Hiring as a Result',
  SOCIAL_LINKEDIN: '',
  SOCIAL_X: '',
  SOCIAL_YOUTUBE: '',
  SOCIAL_GITHUB: ''
};

export const JOB_STATUS_LABELS: Record<JobStatus, { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' }> = {
  SUBMITTED: { label: 'Submitted', tone: 'neutral' },
  SOURCING: { label: 'AI Sourcing', tone: 'info' },
  VALIDATION: { label: 'Human Validation', tone: 'warning' },
  SHORTLIST_READY: { label: 'Shortlist Ready', tone: 'info' },
  DELIVERED: { label: '3 Candidates Delivered', tone: 'success' },
  INTERVIEWING: { label: 'Client Interviewing', tone: 'info' },
  HIRED: { label: 'Hired', tone: 'success' },
  CLOSED: { label: 'Closed', tone: 'neutral' }
};

export const APP_STAGE_LABELS: Record<ApplicationStage, { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }> = {
  APPLIED: { label: 'Applied', tone: 'neutral' },
  AI_SCREENED: { label: 'AI Screened', tone: 'info' },
  VALIDATION_SCHEDULED: { label: 'Validation Call Booked', tone: 'warning' },
  VALIDATED: { label: 'Human Validated', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
  SHORTLISTED: { label: 'In Top-3 Shortlist', tone: 'success' },
  HIRED: { label: 'Hired', tone: 'success' },
  DECLINED: { label: 'Declined by Client', tone: 'danger' }
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }> = {
  ISSUED: { label: 'Issued', tone: 'info' },
  PENDING_VERIFICATION: { label: 'Pending Admin Verification', tone: 'warning' },
  PAID: { label: 'Paid', tone: 'success' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  VOID: { label: 'Void', tone: 'neutral' }
};
