import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  CheckCircle,
  CreditCard,
  Database,
  Download,
  RefreshCw,
  Settings,
  ShieldAlert,
  UserPlus,
  Users
} from 'lucide-react';
import { ConfirmDialog, Modal, StatusBadge } from '../components/Layout';
import { INVOICE_STATUS_LABELS, JOB_STATUS_LABELS, ROUTES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  AdminDashboardData,
  Invoice,
  JobListItem,
  PublicSettings,
  ServicePackage,
  SupportTicket,
  UserRole
} from '../types';
import { formatCurrency, formatDate, formatDateTime, triggerBase64Download } from '../utils/formatters';

type AdminTab = 'overview' | 'roles' | 'billing' | 'users' | 'settings' | 'automation';

interface AdminDashboardProps {
  onNavigate: (route: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { showToast, refreshPublicData } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [jobs, setJobs] = useState<JobListItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  // Settings & Package Form
  const [settingsForm, setSettingsForm] = useState<Partial<PublicSettings>>({});
  const [savingSettings, setSavingSettings] = useState(false);

  // Create Staff User Modal
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('VALIDATOR');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);

  // Hire Invoice Modal
  const [hireInvJob, setHireInvJob] = useState<JobListItem | null>(null);
  const [hireSalary, setHireSalary] = useState(100000);
  const [issuingInv, setIssuingInv] = useState(false);

  // Confirm Paid / Void Invoice
  const [confirmInvAction, setConfirmInvAction] = useState<{ inv: Invoice; mode: 'PAID' | 'VOID' } | null>(null);
  const [invBusy, setInvBusy] = useState(false);

  // Support Ticket Reply Modal
  const [replyTicket, setReplyTicket] = useState<SupportTicket | null>(null);
  const [replyStatus, setReplyStatus] = useState('RESOLVED');
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [adm, jobList, invList] = await Promise.all([
        api.getAdminDashboard(),
        api.listJobs(),
        api.listBilling()
      ]);
      setData(adm);
      setSettingsForm(adm.settings || {});
      setJobs(jobList);
      setInvoices(invList);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to load Admin Command Centre.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const currency = data?.settings.CURRENCY || 'USD';
  const staffValidators = (data?.users || []).filter(
    (u) => (u.role === 'VALIDATOR' || u.role === 'ADMIN') && u.status === 'ACTIVE'
  );

  const handleAssignValidator = async (jobId: string, assignedValidatorId: string) => {
    try {
      await api.assignValidator({ jobId, assignedValidatorId });
      showToast('success', 'Validator assignment updated.');
      await loadAll();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Assignment failed.');
    }
  };

  const handleTogglePublicJob = async (job: JobListItem) => {
    const current = job.isPublic === true || String(job.isPublic).toLowerCase() === 'true';
    try {
      await api.assignValidator({ jobId: job.jobId, isPublic: !current });
      showToast('success', `Role public visibility set to ${!current ? 'Visible' : 'Private'}.`);
      await loadAll();
      await refreshPublicData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDownloadInvoice = async (inv: Invoice) => {
    try {
      const f = await api.downloadFile('INVOICE', inv.invoiceId);
      triggerBase64Download(f.fileName, f.mimeType, f.base64Data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to download invoice PDF.');
    }
  };

  const handleIssueHireInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hireInvJob) return;
    setIssuingInv(true);
    try {
      const res = await api.issueHireInvoice(hireInvJob.jobId, hireSalary);
      showToast('success', `Issued Hire Invoice ${res.invoice.invoiceNumber}`);
      setHireInvJob(null);
      await loadAll();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to issue hire invoice.');
    } finally {
      setIssuingInv(false);
    }
  };

  const handleConfirmInvoiceAction = async () => {
    if (!confirmInvAction) return;
    setInvBusy(true);
    try {
      if (confirmInvAction.mode === 'PAID') {
        await api.verifyInvoicePaid(confirmInvAction.inv.invoiceId);
        showToast('success', `Invoice ${confirmInvAction.inv.invoiceNumber} verified PAID.`);
      } else {
        await api.voidInvoice(confirmInvAction.inv.invoiceId);
        showToast('info', `Invoice ${confirmInvAction.inv.invoiceNumber} voided.`);
      }
      setConfirmInvAction(null);
      await loadAll();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Invoice update failed.');
    } finally {
      setInvBusy(false);
    }
  };

  const handleCreateStaffUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      await api.manageUser({
        mode: 'CREATE',
        fullName: newUserName,
        email: newUserEmail,
        role: newUserRole,
        password: newUserPassword
      });
      showToast('success', `${newUserRole} account created for ${newUserEmail}`);
      setCreateUserOpen(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      await loadAll();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'User creation failed.');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    try {
      await api.manageUser({
        userId,
        status: currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
      });
      showToast('success', 'User status updated.');
      await loadAll();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.updateSettings(settingsForm);
      showToast('success', 'System settings saved.');
      await loadAll();
      await refreshPublicData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSavePackage = async (pkg: ServicePackage) => {
    try {
      await api.updatePackage(pkg);
      showToast('success', `Saved package ${pkg.name}`);
      await refreshPublicData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Package update failed.');
    }
  };

  const handleReplyTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyTicket) return;
    setReplyBusy(true);
    try {
      await api.replySupportTicket({
        ticketId: replyTicket.ticketId,
        status: replyStatus,
        adminReply: replyText
      });
      showToast('success', `Ticket ${replyTicket.ticketId} updated.`);
      setReplyTicket(null);
      await loadAll();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update ticket.');
    } finally {
      setReplyBusy(false);
    }
  };

  return (
    <div className="container">
      <div className="dash-shell">
        <aside className="dash-sidebar" aria-label="Admin Navigation">
          <div style={{ padding: '6px 10px 12px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.94rem', display: 'block' }}>Admin Command Centre</strong>
            <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Operations &amp; Governance</span>
          </div>

          {[
            { id: 'overview', label: 'KPI & Growth', icon: <BarChart3 size={16} /> },
            { id: 'roles', label: 'Role Operations', icon: <Briefcase size={16} /> },
            { id: 'billing', label: 'Billing & Verify', icon: <CreditCard size={16} /> },
            { id: 'users', label: 'Users & Support', icon: <Users size={16} /> },
            { id: 'settings', label: 'Packages & Settings', icon: <Settings size={16} /> },
            { id: 'automation', label: 'Automation & Logs', icon: <Activity size={16} /> }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dash-nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id as AdminTab)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ width: '100%' }}
            onClick={() => onNavigate(ROUTES.VALIDATOR_WORKBENCH)}
          >
            Open Validator Workbench
          </button>
        </aside>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
            <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Business Operations &amp; Analytics</h1>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadAll} disabled={loading}>
              <RefreshCw size={14} /> Refresh Data
            </button>
          </div>

          {loading || !data ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              <span className="spinner" />
            </div>
          ) : (
            <>
              {tab === 'overview' && (
                <div>
                  <div className="grid grid-4" style={{ marginBottom: 20 }}>
                    <div className="kpi-card">
                      <div className="kpi-label">Client Companies</div>
                      <div className="kpi-value">{data.kpis.totalCompanies}</div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Role Requests</div>
                      <div className="kpi-value">{data.kpis.totalRoles}</div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Shortlists Delivered</div>
                      <div className="kpi-value" style={{ color: 'var(--primary)' }}>{data.kpis.deliveredShortlists}</div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Confirmed Hires</div>
                      <div className="kpi-value" style={{ color: 'var(--emerald)' }}>{data.kpis.totalHires}</div>
                    </div>
                  </div>

                  <div className="grid grid-4" style={{ marginBottom: 20 }}>
                    <div className="kpi-card">
                      <div className="kpi-label">Paid Revenue</div>
                      <div className="kpi-value mono" style={{ fontSize: '1.35rem', color: 'var(--emerald)' }}>
                        {formatCurrency(data.kpis.paidRevenue, currency)}
                      </div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Pending Revenue</div>
                      <div className="kpi-value mono" style={{ fontSize: '1.35rem', color: 'var(--amber)' }}>
                        {formatCurrency(data.kpis.pendingRevenue, currency)}
                      </div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">AI → Validated Pass Rate</div>
                      <div className="kpi-value mono">{data.kpis.aiToValidatedRatePct}%</div>
                    </div>
                    <div className="kpi-card">
                      <div className="kpi-label">Avg Turnaround</div>
                      <div className="kpi-value mono">{data.kpis.avgTurnaroundHours}h</div>
                    </div>
                  </div>

                  <div className="grid grid-2">
                    <div className="card">
                      <h3>60–90 Day Growth Experiment Telemetry</h3>
                      <p style={{ fontSize: '0.88rem' }}>
                        Live conversion metrics measured from actual database records (zero fabricated projections):
                      </p>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.9rem' }}>
                        <li>Total Candidate Applications: <strong>{data.kpis.totalApplications}</strong></li>
                        <li>Shortlist-to-Hire Conversion Rate: <strong>{data.kpis.shortlistToHireRatePct}%</strong></li>
                        <li>Credited Client Referrals: <strong>{data.kpis.creditedReferrals}</strong></li>
                      </ul>
                    </div>

                    <div className="card">
                      <h3>Google Free-Tier Environment Health</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Gemini AI Status</span>
                          <StatusBadge
                            label={data.kpis.geminiConfigured ? 'Gemini Key Active' : 'Deterministic Fallback Mode'}
                            tone={data.kpis.geminiConfigured ? 'success' : 'warning'}
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Daily MailApp Quota Remaining</span>
                          <strong className="mono">{data.kpis.mailQuotaRemaining} emails</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Recorded System Errors</span>
                          <strong className="mono">{data.errorLogs.length}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'roles' && (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Role &amp; Company</th>
                        <th>Status</th>
                        <th>Pipeline</th>
                        <th>Public Portal</th>
                        <th>Assigned Validator</th>
                        <th>Billing Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobs.map((j) => {
                        const st = JOB_STATUS_LABELS[j.status] || { label: j.status, tone: 'neutral' as const };
                        const isPub = j.isPublic === true || String(j.isPublic).toLowerCase() === 'true';
                        return (
                          <tr key={j.jobId}>
                            <td>
                              <strong>{j.title}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                                {j.companyName} &bull; {j.packageName}
                              </div>
                            </td>
                            <td><StatusBadge label={st.label} tone={st.tone} /></td>
                            <td className="mono" style={{ fontSize: '0.8rem' }}>
                              Total: {j.counts.total || 0}<br />
                              Val: {j.counts.validated || 0} &bull; Short: {j.counts.shortlisted || 0}
                            </td>
                            <td>
                              <button
                                type="button"
                                className={`btn btn-sm ${isPub ? 'btn-emerald' : 'btn-secondary'}`}
                                onClick={() => handleTogglePublicJob(j)}
                              >
                                {isPub ? 'Public' : 'Private'}
                              </button>
                            </td>
                            <td>
                              <select
                                className="form-select"
                                style={{ minWidth: 160, padding: '6px 8px', fontSize: '0.84rem' }}
                                value={j.assignedValidatorId || ''}
                                onChange={(e) => handleAssignValidator(j.jobId, e.target.value)}
                              >
                                <option value="">Unassigned</option>
                                {staffValidators.map((v) => (
                                  <option key={v.userId} value={v.userId}>
                                    {v.fullName} ({v.role})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              {j.status === 'HIRED' && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => setHireInvJob(j)}
                                >
                                  Issue Hire Invoice
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'billing' && (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Invoice #</th>
                        <th>Company &amp; Role</th>
                        <th>Milestone</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map((inv) => {
                        const st = INVOICE_STATUS_LABELS[inv.status] || { label: inv.status, tone: 'neutral' as const };
                        return (
                          <tr key={inv.invoiceId}>
                            <td className="mono"><strong>{inv.invoiceNumber}</strong></td>
                            <td>
                              <strong>{inv.companyName}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{inv.jobTitle}</div>
                            </td>
                            <td style={{ fontSize: '0.8rem' }}>{inv.triggerType}</td>
                            <td className="mono"><strong>{formatCurrency(inv.totalAmount, inv.currency)}</strong></td>
                            <td><StatusBadge label={st.label} tone={st.tone} /></td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {inv.driveFileId && (
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleDownloadInvoice(inv)}
                                  >
                                    <Download size={13} /> PDF
                                  </button>
                                )}
                                {inv.status !== 'PAID' && inv.status !== 'VOID' && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-emerald btn-sm"
                                      onClick={() => setConfirmInvAction({ inv, mode: 'PAID' })}
                                    >
                                      <CheckCircle size={13} /> Verify Paid
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-danger btn-sm"
                                      onClick={() => setConfirmInvAction({ inv, mode: 'VOID' })}
                                    >
                                      Void
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'users' && (
                <div className="grid" style={{ gap: 22 }}>
                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <h3 style={{ margin: 0 }}>Users &amp; Validators ({data.users.length})</h3>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateUserOpen(true)}>
                        <UserPlus size={14} /> Add Validator / Admin
                      </button>
                    </div>
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Last Login</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.users.map((u) => (
                            <tr key={u.userId}>
                              <td><strong>{u.fullName}</strong></td>
                              <td>{u.email}</td>
                              <td><StatusBadge label={u.role} tone={u.role === 'ADMIN' ? 'ai' : u.role === 'VALIDATOR' ? 'success' : 'info'} /></td>
                              <td><StatusBadge label={u.status} tone={u.status === 'ACTIVE' ? 'success' : 'danger'} /></td>
                              <td>{formatDate(u.lastLoginAt)}</td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => handleToggleUserStatus(u.userId, u.status)}
                                >
                                  {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="card">
                    <h3>Support Tickets ({data.tickets.length})</h3>
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Ticket</th>
                            <th>From</th>
                            <th>Subject</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.tickets.map((t) => (
                            <tr key={t.ticketId}>
                              <td className="mono">{t.ticketId}</td>
                              <td>{t.name} ({t.email})</td>
                              <td>{t.subject}</td>
                              <td><StatusBadge label={t.status} tone={t.status === 'RESOLVED' ? 'success' : 'warning'} /></td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => {
                                    setReplyTicket(t);
                                    setReplyStatus(t.status);
                                    setReplyText(t.adminReply || '');
                                  }}
                                >
                                  Reply / Update
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'settings' && (
                <div className="grid" style={{ gap: 22 }}>
                  <div className="card">
                    <h3>Service Packages (Deterministic Fee Rules)</h3>
                    <div className="grid grid-3" style={{ gap: 14 }}>
                      {data.packages.map((pkg, idx) => (
                        <div key={pkg.packageId} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
                          <strong>{pkg.name}</strong>
                          <div className="form-group" style={{ marginTop: 10 }}>
                            <label className="form-label">Shortlist Fee ({currency})</label>
                            <input
                              type="number"
                              className="form-input"
                              value={pkg.shortlistFee}
                              onChange={(e) => {
                                const copy = [...data.packages];
                                copy[idx] = { ...pkg, shortlistFee: Number(e.target.value) || 0 };
                                setData({ ...data, packages: copy });
                              }}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Hire Salary %</label>
                            <input
                              type="number"
                              className="form-input"
                              value={pkg.hireSalaryPct}
                              onChange={(e) => {
                                const copy = [...data.packages];
                                copy[idx] = { ...pkg, hireSalaryPct: Number(e.target.value) || 0 };
                                setData({ ...data, packages: copy });
                              }}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Guarantee Days</label>
                            <input
                              type="number"
                              className="form-input"
                              value={pkg.guaranteeDays}
                              onChange={(e) => {
                                const copy = [...data.packages];
                                copy[idx] = { ...pkg, guaranteeDays: Number(e.target.value) || 0 };
                                setData({ ...data, packages: copy });
                              }}
                            />
                          </div>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSavePackage(pkg)}>
                            Save Package
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card">
                    <h3>Global Platform, Payment &amp; Social Link Settings</h3>
                    <form onSubmit={handleSaveSettings}>
                      <div className="grid grid-2" style={{ gap: 12 }}>
                        <div className="form-group">
                          <label className="form-label">Legal Brand Name</label>
                          <input className="form-input" value={settingsForm.COMPANY_LEGAL_NAME || ''} onChange={(e) => setSettingsForm({ ...settingsForm, COMPANY_LEGAL_NAME: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Support Email</label>
                          <input className="form-input" value={settingsForm.SUPPORT_EMAIL || ''} onChange={(e) => setSettingsForm({ ...settingsForm, SUPPORT_EMAIL: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Currency Code</label>
                          <input className="form-input" value={settingsForm.CURRENCY || 'USD'} onChange={(e) => setSettingsForm({ ...settingsForm, CURRENCY: e.target.value.toUpperCase() })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Referral Reward Amount</label>
                          <input className="form-input" value={settingsForm.REFERRAL_REWARD_AMOUNT || '250'} onChange={(e) => setSettingsForm({ ...settingsForm, REFERRAL_REWARD_AMOUNT: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">LinkedIn Destination URL</label>
                          <input className="form-input" value={settingsForm.SOCIAL_LINKEDIN || ''} onChange={(e) => setSettingsForm({ ...settingsForm, SOCIAL_LINKEDIN: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">X / Twitter Destination URL</label>
                          <input className="form-input" value={settingsForm.SOCIAL_X || ''} onChange={(e) => setSettingsForm({ ...settingsForm, SOCIAL_X: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">YouTube Destination URL</label>
                          <input className="form-input" value={settingsForm.SOCIAL_YOUTUBE || ''} onChange={(e) => setSettingsForm({ ...settingsForm, SOCIAL_YOUTUBE: e.target.value })} />
                        </div>
                        <div className="form-group">
                          <label className="form-label">GitHub Destination URL</label>
                          <input className="form-input" value={settingsForm.SOCIAL_GITHUB || ''} onChange={(e) => setSettingsForm({ ...settingsForm, SOCIAL_GITHUB: e.target.value })} />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Invoice Payment Instructions (Bank / ACH / Wire)</label>
                        <textarea className="form-textarea" value={settingsForm.PAYMENT_INSTRUCTIONS || ''} onChange={(e) => setSettingsForm({ ...settingsForm, PAYMENT_INSTRUCTIONS: e.target.value })} />
                      </div>
                      <button type="submit" className="btn btn-primary" disabled={savingSettings}>
                        {savingSettings ? <span className="spinner" /> : 'Save All Settings'}
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {tab === 'automation' && (
                <div className="grid" style={{ gap: 20 }}>
                  <div className="card">
                    <h3>Automation &amp; Backup Controls</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={async () => {
                          try {
                            const r = await api.runSweep();
                            showToast('success', `Sweep completed: ${JSON.stringify(r)}`);
                            await loadAll();
                          } catch (err) {
                            showToast('error', err instanceof Error ? err.message : 'Sweep failed.');
                          }
                        }}
                      >
                        <Activity size={15} /> Run SLA &amp; Overdue Sweep
                      </button>
                      <button
                        type="button"
                        className="btn btn-emerald"
                        onClick={async () => {
                          try {
                            const r = await api.runBackup();
                            showToast('success', `Backup saved to Drive: ${r.fileName}`);
                            await loadAll();
                          } catch (err) {
                            showToast('error', err instanceof Error ? err.message : 'Backup failed.');
                          }
                        }}
                      >
                        <Database size={15} /> Export Drive Backup Now
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={async () => {
                          try {
                            await api.installTriggers();
                            showToast('success', 'Time-driven triggers installed/refreshed.');
                            await loadAll();
                          } catch (err) {
                            showToast('error', err instanceof Error ? err.message : 'Trigger setup failed.');
                          }
                        }}
                      >
                        Install Automated Triggers
                      </button>
                    </div>
                  </div>

                  <div className="card">
                    <h3>Recent Audit Logs</h3>
                    <div className="table-wrap" style={{ maxHeight: 340 }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Timestamp</th>
                            <th>Actor</th>
                            <th>Action</th>
                            <th>Entity</th>
                            <th>Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.auditLogs.map((a) => (
                            <tr key={a.auditId}>
                              <td style={{ fontSize: '0.78rem' }}>{formatDateTime(a.timestamp)}</td>
                              <td style={{ fontSize: '0.8rem' }}>{a.actorRole} ({a.actorUserId})</td>
                              <td className="mono" style={{ fontSize: '0.8rem' }}>{a.action}</td>
                              <td className="mono" style={{ fontSize: '0.78rem' }}>{a.entityType}:{a.entityId}</td>
                              <td className="mono" style={{ fontSize: '0.75rem', maxWidth: 260, overflowWrap: 'anywhere' }}>{a.detailsJson}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                      <ShieldAlert size={18} color="#DC2626" />
                      <h3 style={{ margin: 0 }}>Error Diagnostics ({data.errorLogs.length})</h3>
                    </div>
                    <div className="table-wrap" style={{ maxHeight: 260 }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Time</th>
                            <th>Context</th>
                            <th>Message</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.errorLogs.length === 0 ? (
                            <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--muted)' }}>No errors logged.</td></tr>
                          ) : (
                            data.errorLogs.map((er) => (
                              <tr key={er.errorId}>
                                <td style={{ fontSize: '0.78rem' }}>{formatDateTime(er.timestamp)}</td>
                                <td className="mono" style={{ fontSize: '0.8rem' }}>{er.context}</td>
                                <td style={{ fontSize: '0.82rem' }}>{er.message}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create Validator/Admin Modal */}
      <Modal open={createUserOpen} title="Provision Staff User" onClose={() => setCreateUserOpen(false)}>
        <form onSubmit={handleCreateStaffUser}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input required className="form-input" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input type="email" required className="form-input" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Role *</label>
            <select className="form-select" value={newUserRole} onChange={(e) => setNewUserRole(e.target.value as UserRole)}>
              <option value="VALIDATOR">VALIDATOR (Human Recruiter)</option>
              <option value="ADMIN">ADMIN (Full Operations)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Temporary Password (min 8 chars) *</label>
            <input type="password" required minLength={8} className="form-input" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateUserOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={creatingUser}>
              {creatingUser ? <span className="spinner" /> : 'Create Staff Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Issue Hire Invoice Modal */}
      <Modal
        open={Boolean(hireInvJob)}
        title={`Issue Hire Completion Invoice — ${hireInvJob?.title || ''}`}
        onClose={() => setHireInvJob(null)}
      >
        <form onSubmit={handleIssueHireInvoice}>
          <div className="form-group">
            <label className="form-label">Verified Annual Base Salary ({currency})</label>
            <input
              type="number"
              min={0}
              required
              className="form-input"
              value={hireSalary}
              onChange={(e) => setHireSalary(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setHireInvJob(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={issuingInv}>
              {issuingInv ? <span className="spinner" /> : 'Generate PDF & Issue Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Support Reply Modal */}
      <Modal open={Boolean(replyTicket)} title={`Ticket ${replyTicket?.ticketId || ''}`} onClose={() => setReplyTicket(null)}>
        <form onSubmit={handleReplyTicket}>
          <p style={{ fontSize: '0.88rem', background: 'var(--bg)', padding: 10, borderRadius: 8 }}>
            {replyTicket?.message}
          </p>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-select" value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)}>
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Admin Reply (emailed to requester)</label>
            <textarea className="form-textarea" value={replyText} onChange={(e) => setReplyText(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setReplyTicket(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={replyBusy}>
              {replyBusy ? <span className="spinner" /> : 'Update & Email Reply'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Invoice Payment / Void */}
      <ConfirmDialog
        open={Boolean(confirmInvAction)}
        title={confirmInvAction?.mode === 'PAID' ? 'Verify Invoice Payment?' : 'Void Invoice?'}
        message={
          confirmInvAction?.mode === 'PAID'
            ? `Confirm receipt of funds for ${confirmInvAction?.inv.invoiceNumber}. This marks the invoice PAID and credits any qualifying referral reward.`
            : `Void invoice ${confirmInvAction?.inv.invoiceNumber}? This cannot be undone.`
        }
        confirmLabel={confirmInvAction?.mode === 'PAID' ? 'Confirm Paid' : 'Void Invoice'}
        danger={confirmInvAction?.mode === 'VOID'}
        busy={invBusy}
        onCancel={() => setConfirmInvAction(null)}
        onConfirm={handleConfirmInvoiceAction}
      />
    </div>
  );
};
