import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_PUBLIC_SETTINGS } from '../config/constants';
import { api, ApiClientError, clearStoredToken, getStoredToken, setStoredToken } from '../services/api';
import { AppNotification, Company, PublicJob, PublicSettings, ServicePackage, User } from '../types';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AuthContextValue {
  user: User | null;
  company: Company | null;
  notifications: AppNotification[];
  packages: ServicePackage[];
  settings: PublicSettings;
  openJobs: PublicJob[];
  bootLoading: boolean;
  backendConfigured: boolean;
  backendError: string | null;
  toasts: ToastItem[];
  capturedReferralCode: string;
  showToast: (type: ToastItem['type'], message: string) => void;
  dismissToast: (id: string) => void;
  login: (email: string, password: string) => Promise<User>;
  registerClient: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshPublicData: () => Promise<void>;
  markNotificationsRead: (notificationId?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const REF_STORAGE_KEY = 'har_captured_ref';

function extractReferralFromUrl(): string {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const fromSearch = searchParams.get('ref');
    if (fromSearch) return fromSearch.trim().toUpperCase();

    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    if (qIdx !== -1) {
      const hashParams = new URLSearchParams(hash.slice(qIdx + 1));
      const fromHash = hashParams.get('ref');
      if (fromHash) return fromHash.trim().toUpperCase();
    }
    return sessionStorage.getItem(REF_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const [settings, setSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [openJobs, setOpenJobs] = useState<PublicJob[]>([]);
  const [bootLoading, setBootLoading] = useState<boolean>(true);
  const [backendConfigured, setBackendConfigured] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [capturedReferralCode, setCapturedReferralCode] = useState<string>('');

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastItem['type'], message: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, 5000);
    },
    [dismissToast]
  );

  const refreshPublicData = useCallback(async () => {
    try {
      const data = await api.publicBootstrap();
      setPackages(data.packages || []);
      setSettings((prev) => ({
        ...DEFAULT_PUBLIC_SETTINGS,
        ...(data.settings || {}),
        PAYMENT_INSTRUCTIONS: prev.PAYMENT_INSTRUCTIONS
      }));
      setOpenJobs(data.openJobs || []);
      setBackendConfigured(true);
      setBackendError(null);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'CONFIG_MISSING') {
        setBackendConfigured(false);
        setBackendError(err.message);
      } else {
        setBackendError(err instanceof Error ? err.message : 'Unable to load public data.');
      }
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setCompany(null);
      setNotifications([]);
      setSettings((prev) => ({ ...prev, PAYMENT_INSTRUCTIONS: undefined }));
      return;
    }
    try {
      const data = await api.me();
      setUser(data.user);
      setCompany(data.company);
      setNotifications(data.notifications || []);
      const pi = (data as { paymentInstructions?: string }).paymentInstructions;
      if (pi) {
        setSettings((prev) => ({ ...prev, PAYMENT_INSTRUCTIONS: pi }));
      }
    } catch {
      clearStoredToken();
      setUser(null);
      setCompany(null);
      setNotifications([]);
      setSettings((prev) => ({ ...prev, PAYMENT_INSTRUCTIONS: undefined }));
    }
  }, []);

  useEffect(() => {
    const ref = extractReferralFromUrl();
    if (ref) {
      setCapturedReferralCode(ref);
      try {
        sessionStorage.setItem(REF_STORAGE_KEY, ref);
      } catch {
        // Ignore
      }
    }

    let active = true;
    (async () => {
      await Promise.all([refreshPublicData(), refreshUser()]);
      if (active) setBootLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshPublicData, refreshUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const res = await api.login({ email, password });
      setStoredToken(res.token);
      setUser(res.user);
      setCompany(res.company);
      setNotifications(res.notifications || []);
      const pi = (res as { paymentInstructions?: string }).paymentInstructions;
      if (pi) {
        setSettings((prev) => ({ ...prev, PAYMENT_INSTRUCTIONS: pi }));
      }
      showToast('success', `Welcome back, ${res.user.fullName}`);
      return res.user;
    },
    [showToast]
  );

  const registerClient = useCallback(
    async (payload: Record<string, unknown>): Promise<User> => {
      const res = await api.registerClient(payload);
      setStoredToken(res.token);
      setUser(res.user);
      setCompany(res.company);
      setNotifications([]);
      try {
        sessionStorage.removeItem(REF_STORAGE_KEY);
      } catch {
        // Ignore
      }
      setCapturedReferralCode('');
      showToast('success', `Account created for ${res.company.companyName}`);
      return res.user;
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await api.logout();
      }
    } catch {
      // Proceed with local cleanup even if session already expired
    } finally {
      clearStoredToken();
      setUser(null);
      setCompany(null);
      setNotifications([]);
      setSettings((prev) => ({ ...prev, PAYMENT_INSTRUCTIONS: undefined }));
      showToast('info', 'Signed out successfully.');
    }
  }, [showToast]);

  const markNotificationsRead = useCallback(async (notificationId?: string) => {
    try {
      const res = await api.markNotificationsRead(notificationId);
      setNotifications(res.notifications || []);
    } catch {
      // Ignore transient error
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        notifications,
        packages,
        settings,
        openJobs,
        bootLoading,
        backendConfigured,
        backendError,
        toasts,
        capturedReferralCode,
        showToast,
        dismissToast,
        login,
        registerClient,
        logout,
        refreshUser,
        refreshPublicData,
        markNotificationsRead
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
