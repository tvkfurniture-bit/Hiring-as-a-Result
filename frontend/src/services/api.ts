import { APP_META, GAS_API_URL } from '../config/constants';
import {
  AdminDashboardData,
  ApiEnvelope,
  AppNotification,
  Company,
  FileDownloadResponse,
  FileUploadPayload,
  Invoice,
  JobDetailResponse,
  JobListItem,
  PublicBootstrapData,
  PublicSettings,
  ReferralDashboardData,
  ServicePackage,
  SupportTicket,
  User
} from '../types';

const TOKEN_STORAGE_KEY = 'har_session_token';

export class ApiClientError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
  }
}

export function getStoredToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string): void {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage restriction
  }
}

export function clearStoredToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Reads and validates a browser File object into a base64 upload DTO (max 4 MB).
 */
export async function readFileAsUploadPayload(file: File): Promise<FileUploadPayload> {
  const dotIdx = file.name.lastIndexOf('.');
  const ext = dotIdx !== -1 ? file.name.slice(dotIdx + 1).toLowerCase() : '';
  if (!(APP_META.ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new ApiClientError(
      'BAD_REQUEST',
      `Unsupported file extension ".${ext}". Allowed: ${APP_META.ALLOWED_EXTENSIONS.join(', ')}`
    );
  }
  if (file.size <= 0) {
    throw new ApiClientError('BAD_REQUEST', 'Selected file is empty.');
  }
  if (file.size > APP_META.MAX_UPLOAD_BYTES) {
    throw new ApiClientError('BAD_REQUEST', 'File size exceeds the 4 MB limit.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new ApiClientError('BAD_REQUEST', 'Failed to read selected file.'));
    reader.readAsDataURL(file);
  });

  return {
    fileName: file.name,
    base64Data: dataUrl
  };
}

/**
 * Core RPC POST transport compatible with Google Apps Script Web App 302 redirects.
 */
export async function apiCall<T>(action: string, payload?: Record<string, unknown>): Promise<T> {
  if (!GAS_API_URL) {
    throw new ApiClientError(
      'CONFIG_MISSING',
      'Backend API endpoint (VITE_GAS_API_URL) is not configured yet.'
    );
  }

  let response: Response;
  try {
    response = await fetch(GAS_API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action,
        token: getStoredToken(),
        payload: payload || {},
        clientMeta: {
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : ''
        }
      })
    });
  } catch {
    throw new ApiClientError(
      'NETWORK_ERROR',
      'Unable to reach the Hiring as a Result backend. Verify your connection and Apps Script deployment URL.'
    );
  }

  if (!response.ok) {
    throw new ApiClientError('HTTP_ERROR', `Server returned HTTP ${response.status}`);
  }

  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiClientError('PARSE_ERROR', 'Received an invalid response from the backend.');
  }

  if (!envelope.ok) {
    const code = envelope.error?.code || 'INTERNAL_ERROR';
    const message = envelope.error?.message || 'Operation failed.';
    if (code === 'UNAUTHORIZED') {
      clearStoredToken();
    }
    throw new ApiClientError(code, message);
  }

  return envelope.data as T;
}

export const api = {
  // Public
  publicBootstrap: () => apiCall<PublicBootstrapData>('public.bootstrap'),
  submitPublicApplication: (payload: Record<string, unknown>) =>
    apiCall<{ candidateId: string; applicationId: string | null; message: string }>('public.submitApplication', payload),
  submitSupportTicket: (payload: { name: string; email: string; subject: string; message: string }) =>
    apiCall<SupportTicket>('public.submitSupport', payload),

  // Auth & Profile
  registerClient: (payload: Record<string, unknown>) =>
    apiCall<{ token: string; expiresAt: string; user: User; company: Company }>('auth.registerClient', payload),
  login: (payload: { email: string; password: string }) =>
    apiCall<{
      token: string;
      expiresAt: string;
      user: User;
      company: Company | null;
      notifications: AppNotification[];
      paymentInstructions?: string;
    }>('auth.login', payload),
  logout: () => apiCall<{ loggedOut: boolean }>('auth.logout'),
  me: () =>
    apiCall<{
      user: User;
      company: Company | null;
      notifications: AppNotification[];
      paymentInstructions?: string;
    }>('auth.me'),
  requestPasswordReset: (email: string) =>
    apiCall<{ requested: boolean; message: string }>('auth.requestPasswordReset', { email }),
  confirmPasswordReset: (payload: { email: string; resetCode: string; newPassword: string }) =>
    apiCall<{ reset: boolean; message: string }>('auth.confirmPasswordReset', payload),
  updateProfile: (payload: Record<string, unknown>) =>
    apiCall<{ user: User; company: Company | null }>('auth.updateProfile', payload),
  markNotificationsRead: (notificationId?: string) =>
    apiCall<{ notifications: AppNotification[] }>('notification.markRead', notificationId ? { notificationId } : {}),

  // Jobs & Shortlists
  createJob: (payload: Record<string, unknown>) =>
    apiCall<{ job: unknown; poolMatchCount: number }>('job.create', payload),
  listJobs: () => apiCall<JobListItem[]>('job.list'),
  getJobDetail: (jobId: string) => apiCall<JobDetailResponse>('job.getDetail', { jobId }),
  assignValidator: (payload: Record<string, unknown>) => apiCall<{ job: unknown }>('job.assignValidator', payload),
  regenerateAiKit: (jobId: string) => apiCall<{ job: unknown }>('job.regenerateAiKit', { jobId }),

  // Candidates & Human Validation
  ingestCandidate: (payload: Record<string, unknown>) => apiCall<{ candidate: unknown; application: unknown }>('candidate.ingest', payload),
  runAiScreen: (applicationId: string) => apiCall<{ application: unknown; aiAnalysis: unknown }>('candidate.runAiScreen', { applicationId }),
  submitValidationScorecard: (payload: Record<string, unknown>) =>
    apiCall<{ validation: unknown; application: unknown; validatedCount: number }>('validation.submitScorecard', payload),
  publishShortlist: (jobId: string, applicationIds: string[]) =>
    apiCall<{ shortlist: unknown; invoice: Invoice | null }>('shortlist.publish', { jobId, applicationIds }),
  clientDecideCandidate: (payload: { applicationId: string; decision: string; feedback?: string; agreedHireSalary?: number }) =>
    apiCall<{ application: unknown }>('client.decideCandidate', payload),

  // Interviews, Billing, Files, Referrals, Support
  scheduleInterview: (payload: Record<string, unknown>) => apiCall<{ interview: unknown }>('interview.schedule', payload),
  listBilling: () => apiCall<Invoice[]>('billing.list'),
  issueHireInvoice: (jobId: string, agreedHireSalary: number) =>
    apiCall<{ invoice: Invoice }>('billing.issueHireInvoice', { jobId, agreedHireSalary }),
  markPaymentSubmitted: (invoiceId: string) =>
    apiCall<{ invoice: Invoice }>('billing.markPaymentSubmitted', { invoiceId }),
  verifyInvoicePaid: (invoiceId: string) =>
    apiCall<{ invoice: Invoice }>('billing.verifyPaid', { invoiceId }),
  voidInvoice: (invoiceId: string) =>
    apiCall<{ invoice: Invoice }>('billing.voidInvoice', { invoiceId }),
  downloadFile: (fileType: 'CV' | 'JD' | 'INVOICE', entityId: string) =>
    apiCall<FileDownloadResponse>('file.download', { fileType, entityId }),
  getReferralDashboard: () => apiCall<ReferralDashboardData>('referral.dashboard'),
  listSupportTickets: () => apiCall<SupportTicket[]>('support.list'),
  replySupportTicket: (payload: { ticketId: string; status: string; adminReply: string }) =>
    apiCall<{ ticket: SupportTicket }>('support.reply', payload),

  // Admin Ops
  getAdminDashboard: () => apiCall<AdminDashboardData>('admin.dashboardData'),
  manageUser: (payload: Record<string, unknown>) => apiCall<{ user: User }>('admin.manageUser', payload),
  updateSettings: (settings: Partial<PublicSettings>) => apiCall<{ settings: PublicSettings }>('admin.updateSettings', { settings }),
  updatePackage: (pkg: Partial<ServicePackage> & { packageId: string }) => apiCall<{ pkg: ServicePackage }>('admin.updatePackage', pkg),
  runBackup: () => apiCall<{ fileId: string; fileName: string; prunedCount: number }>('admin.runBackup'),
  runSweep: () => apiCall<Record<string, number>>('admin.runSweep'),
  installTriggers: () => apiCall<{ ok: boolean; triggers: string[] }>('admin.installTriggers')
};
