import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Github,
  Globe,
  LayoutDashboard,
  Linkedin,
  LogOut,
  Menu,
  X,
  Youtube
} from 'lucide-react';
import { ROUTES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/formatters';

interface LayoutProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ currentRoute, onNavigate, children }) => {
  const {
    user,
    notifications,
    settings,
    backendConfigured,
    toasts,
    dismissToast,
    logout,
    markNotificationsRead
  } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter(
    (n) => n.isRead === false || String(n.isRead).toLowerCase() === 'false'
  ).length;

  const dashboardRoute =
    user?.role === 'ADMIN'
      ? ROUTES.ADMIN_DASHBOARD
      : user?.role === 'VALIDATOR'
        ? ROUTES.VALIDATOR_WORKBENCH
        : ROUTES.CLIENT_DASHBOARD;

  const dashboardLabel =
    user?.role === 'ADMIN'
      ? 'Admin Centre'
      : user?.role === 'VALIDATOR'
        ? 'Validator Workbench'
        : 'Client Dashboard';

  const navItems = [
    { label: 'Home', route: ROUTES.HOME },
    { label: 'How It Works', route: ROUTES.HOW_IT_WORKS },
    { label: 'Pricing', route: ROUTES.PRICING },
    { label: 'Open Roles', route: ROUTES.OPEN_ROLES },
    { label: 'About', route: ROUTES.ABOUT },
    { label: 'Contact', route: ROUTES.CONTACT }
  ];

  const handleNav = (route: string) => {
    setMobileOpen(false);
    setNotifOpen(false);
    onNavigate(route);
  };

  const socialDestinations = [
    { label: 'LinkedIn', url: settings.SOCIAL_LINKEDIN, icon: <Linkedin size={16} /> },
    { label: 'YouTube', url: settings.SOCIAL_YOUTUBE, icon: <Youtube size={16} /> },
    { label: 'GitHub', url: settings.SOCIAL_GITHUB, icon: <Github size={16} /> },
    { label: 'Social / X', url: settings.SOCIAL_X, icon: <Globe size={16} /> }
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="site-header">
        <div className="container header-inner">
          <a
            href={`#${ROUTES.HOME}`}
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              handleNav(ROUTES.HOME);
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              <CheckCircle2 size={19} />
            </span>
            <span>{settings.COMPANY_LEGAL_NAME || 'Hiring as a Result'}</span>
          </a>

          <nav className="nav-desktop" aria-label="Primary navigation">
            {navItems.map((item) => (
              <button
                key={item.route}
                type="button"
                className={`nav-link ${currentRoute === item.route ? 'active' : ''}`}
                onClick={() => handleNav(item.route)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <div className="notif-wrapper">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label="Notifications"
                    onClick={() => setNotifOpen((o) => !o)}
                    style={{ position: 'relative' }}
                  >
                    <Bell size={16} />
                    {unreadCount > 0 && (
                      <span
                        style={{
                          background: '#DC2626',
                          color: '#FFFFFF',
                          borderRadius: '999px',
                          fontSize: '11px',
                          padding: '1px 6px',
                          fontWeight: 700
                        }}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="notif-popover" role="region" aria-label="Notification Centre">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: 8,
                          paddingBottom: 8,
                          borderBottom: '1px solid var(--border)'
                        }}
                      >
                        <strong style={{ fontSize: '0.88rem' }}>Notifications</strong>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => markNotificationsRead()}
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      {notifications.length === 0 ? (
                        <p style={{ fontSize: '0.84rem', color: 'var(--muted)', margin: '12px 0' }}>
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => {
                          const isUnread =
                            n.isRead === false || String(n.isRead).toLowerCase() === 'false';
                          return (
                            <div
                              key={n.notificationId}
                              onClick={() => {
                                markNotificationsRead(n.notificationId);
                                if (n.linkRoute) handleNav(n.linkRoute);
                              }}
                              style={{
                                padding: '8px 10px',
                                borderRadius: 8,
                                background: isUnread ? 'var(--primary-soft)' : 'transparent',
                                cursor: 'pointer',
                                marginBottom: 6
                              }}
                            >
                              <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{n.title}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                                {n.message}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 2 }}>
                                {formatDateTime(n.createdAt)}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleNav(dashboardRoute)}
                >
                  <LayoutDashboard size={15} />
                  <span className="hide-xs">{dashboardLabel}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    await logout();
                    handleNav(ROUTES.HOME);
                  }}
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleNav(ROUTES.LOGIN)}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleNav(ROUTES.REGISTER)}
                >
                  Request Candidates
                </button>
              </>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle Menu"
              onClick={() => setMobileOpen((o) => !o)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              className={`nav-link ${currentRoute === item.route ? 'active' : ''}`}
              style={{ textAlign: 'left' }}
              onClick={() => handleNav(item.route)}
            >
              {item.label}
            </button>
          ))}
          {user && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleNav(dashboardRoute)}
            >
              {dashboardLabel}
            </button>
          )}
        </div>
      </header>

      {!backendConfigured && (
        <div className="container" style={{ marginTop: 16 }}>
          <div className="alert alert-warning">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Backend Connection Pending Setup:</strong> Set{' '}
              <code className="mono">VITE_GAS_API_URL</code> to your deployed Google Apps Script Web
              App URL to enable live registration, AI screening, and database persistence.
            </div>
          </div>
        </div>
      )}

      <main style={{ flex: 1 }}>{children}</main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="brand-link" style={{ color: '#FFFFFF', marginBottom: 12 }}>
                <span className="brand-mark">
                  <CheckCircle2 size={18} />
                </span>
                <span>{settings.COMPANY_LEGAL_NAME || 'Hiring as a Result'}</span>
              </div>
              <p style={{ color: '#94A3B8', fontSize: '0.88rem', maxWidth: 320 }}>
                Request 3 qualified candidates per role. AI sources, screens, and organizes applicants;
                experienced humans validate suitability before shortlist delivery.
              </p>
              <div className="social-row">
                {socialDestinations.map((soc) =>
                  soc.url ? (
                    <a
                      key={soc.label}
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-icon-link"
                      aria-label={soc.label}
                      title={soc.label}
                    >
                      {soc.icon}
                    </a>
                  ) : (
                    <button
                      key={soc.label}
                      type="button"
                      className="social-icon-link"
                      style={{ border: 'none', cursor: 'pointer' }}
                      aria-label={`${soc.label} (configurable in Admin Settings)`}
                      title={`${soc.label} — configure destination URL in Admin Settings`}
                      onClick={() => handleNav(ROUTES.CONTACT)}
                    >
                      {soc.icon}
                    </button>
                  )
                )}
              </div>
            </div>

            <div>
              <h4>Platform</h4>
              <span className="footer-link" onClick={() => handleNav(ROUTES.HOW_IT_WORKS)}>
                How It Works
              </span>
              <span className="footer-link" onClick={() => handleNav(ROUTES.PRICING)}>
                Pricing & Fee Calculator
              </span>
              <span className="footer-link" onClick={() => handleNav(ROUTES.OPEN_ROLES)}>
                Open Roles & Talent Portal
              </span>
              <span className="footer-link" onClick={() => handleNav(ROUTES.REGISTER)}>
                Request 3 Candidates
              </span>
            </div>

            <div>
              <h4>Company</h4>
              <span className="footer-link" onClick={() => handleNav(ROUTES.ABOUT)}>
                About Us
              </span>
              <span className="footer-link" onClick={() => handleNav(ROUTES.FAQS)}>
                FAQs
              </span>
              <span className="footer-link" onClick={() => handleNav(ROUTES.CONTACT)}>
                Contact & Support
              </span>
              <span className="footer-link" onClick={() => handleNav(ROUTES.LOGIN)}>
                Client / Validator Sign In
              </span>
            </div>

            <div>
              <h4>Legal & Trust</h4>
              <span className="footer-link" onClick={() => handleNav(ROUTES.TERMS)}>
                Terms & Conditions
              </span>
              <span className="footer-link" onClick={() => handleNav(ROUTES.PRIVACY)}>
                Privacy Policy
              </span>
              {settings.SUPPORT_EMAIL && (
                <a href={`mailto:${settings.SUPPORT_EMAIL}`} className="footer-link">
                  {settings.SUPPORT_EMAIL}
                </a>
              )}
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid rgba(255,255,255,0.1)',
              paddingTop: 20,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 12,
              fontSize: '0.82rem',
              color: '#94A3B8'
            }}
          >
            <span>
              &copy; {new Date().getFullYear()} {settings.COMPANY_LEGAL_NAME || 'Hiring as a Result'}.
              All rights reserved.
            </span>
            <span>Outcome-Based Shortlisting &bull; AI + Human Validation</span>
          </div>
        </div>
      </footer>

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item toast-${t.type}`}>
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#CBD5E1',
                cursor: 'pointer',
                padding: 2
              }}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'ai';
}> = ({ label, tone = 'neutral' }) => {
  return <span className={`badge badge-${tone}`}>{label}</span>;
};

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onCancel }) => {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p style={{ marginBottom: 20 }}>{message}</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? <span className="spinner" /> : confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="empty-state">
    <h3 style={{ marginBottom: 6 }}>{title}</h3>
    <p style={{ maxWidth: 460, margin: '0 auto 16px' }}>{description}</p>
    {action}
  </div>
);
