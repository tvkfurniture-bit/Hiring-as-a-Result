import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Copy,
  CreditCard,
  Download,
  Gift,
  PlusCircle,
  Settings,
  UserCheck
} from 'lucide-react';
import { CandidateDossierModal } from '../components/CandidateDossierModal';
import { EmptyState, Modal, StatusBadge } from '../components/Layout';
import { INVOICE_STATUS_LABELS, JOB_STATUS_LABELS, ROUTES } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api, readFileAsUploadPayload } from '../services/api';
import {
  EnrichedApplication,
  FileUploadPayload,
  Invoice,
  JobDetailResponse,
  JobListItem,
  ReferralDashboardData,
  SupportTicket
} from '../types';
import {
  buildShareUrls,
  formatCurrency,
  formatDate,
  formatDateTime,
  triggerBase64Download
} from '../utils/formatters';

export type ClientTab = 'overview' | 'new-role' | 'shortlist' | 'billing' | 'referrals' | 'profile';

interface ClientDashboardProps {
  initialTab?: ClientTab;
}

export const ClientDashboard: React.FC<ClientDashboardProps> = ({ initialTab = 'overview' }) => {
  const { user, company, packages, settings, showToast, refreshUser } = useAuth();
  const currency = settings.CURRENCY || 'USD';

  const [tab, setTab] = useState<ClientTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<JobListItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [referralData, setReferralData] = useState<ReferralDashboardData>({ referrals: [] });
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  // Role Detail / Shortlist Room
  const [selectedJobDetail, setSelectedJobDetail] = useState<JobDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [dossierApp, setDossierApp] = useState<EnrichedApplication | null>(null);

  // Interview Scheduling Modal
  const [interviewApp, setInterviewApp] = useState<EnrichedApplication | null>(null);
  const [intStart, setIntStart] = useState('');
  const [intDuration, setIntDuration] = useState(45);
  const [intLink, setIntLink] = useState('');
  const [intBusy, setIntBusy] = useState(false);

  // Hire / Decline Decision Modals
  const [hireApp, setHireApp] = useState<EnrichedApplication | null>(null);
  const [agreedSalary, setAgreedSalary] = useState<number>(100000);
  const [declineApp, setDeclineApp] = useState<EnrichedApplication | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [decisionBusy, setDecisionBusy] = useState(false);

  // New Role Wizard State
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [seniority, setSeniority] = useState('Senior');
  const [locationType, setLocationType] = useState('Remote');
  const [location, setLocation] = useState('');
  const [salaryMin, setSalaryMin] = useState<number>(80000);
  const [salaryMax, setSalaryMax] = useState<number>(120000);
  const [packageId, setPackageId] = useState('');
  const [mustHaveSkills, setMustHaveSkills] = useState('');
  const [niceToHaveSkills, setNiceToHaveSkills] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [jdFile, setJdFile] = useState<FileUploadPayload | null>(null);
  const [creatingJob, setCreatingJob] = useState(false);

  // Profile State
  const [profName, setProfName] = useState(user?.fullName || '');
  const [profCompName, setProfCompName] = useState(company?.companyName || '');
  const [profBillingEmail, setProfBillingEmail] = useState(company?.billingEmail || '');
  const [profWebsite, setProfWebsite] = useState(company?.website || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (packages.length > 0 && !packageId) {
      setPackageId(packages[0].packageId);
    }
  }, [packages, packageId]);

  useEffect(() => {
    setProfName(user?.fullName || '');
    setProfCompName(company?.companyName || '');
    setProfBillingEmail(company?.billingEmail || '');
    setProfWebsite(company?.website || '');
  }, [user, company]);

  const loadClientData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobList, invList, refRes, tktList] = await Promise.all([
        api.listJobs(),
        api.listBilling(),
        api.getReferralDashboard(),
        api.listSupportTickets()
      ]);
      setJobs(jobList);
      setInvoices(invList);
      setReferralData(refRes);
      setTickets(tktList);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadClientData();
  }, [loadClientData]);

  const openShortlistRoom = async (jobId: string) => {
    setTab('shortlist');
    setLoadingDetail(true);
    try {
      const detail = await api.getJobDetail(jobId);
      setSelectedJobDetail(detail);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to load role shortlist.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleJdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setJdFile(null);
      return;
    }
    try {
      const payload = await readFileAsUploadPayload(file);
      setJdFile(payload);
      showToast('info', `Attached JD: ${payload.fileName}`);
    } catch (err) {
      e.target.value = '';
      setJdFile(null);
      showToast('error', err instanceof Error ? err.message : 'Invalid JD file.');
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingJob(true);
    try {
      const res = await api.createJob({
        title,
        department,
        seniority,
        locationType,
        location,
        salaryMin,
        salaryMax,
        currency,
        packageId,
        mustHaveSkills,
        niceToHaveSkills,
        description,
        targetDate,
        isPublic,
        jdFile
      });
      showToast(
        'success',
        `Role submitted! AI rubric ready (${res.poolMatchCount} talent-pool pre-matches flagged).`
      );
      setTitle('');
      setMustHaveSkills('');
      setNiceToHaveSkills('');
      setDescription('');
      setJdFile(null);
      await loadClientData();
      setTab('overview');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to create role request.');
    } finally {
      setCreatingJob(false);
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewApp) return;
    setIntBusy(true);
    try {
      await api.scheduleInterview({
        applicationId: interviewApp.applicationId,
        interviewType: 'CLIENT_INTERVIEW',
        scheduledStart: new Date(intStart).toISOString(),
        durationMins: intDuration,
        meetingLink: intLink
      });
      showToast('success', `Calendar interview invited for ${interviewApp.candidate.fullName}`);
      setInterviewApp(null);
      setIntStart('');
      setIntLink('');
      if (selectedJobDetail) await openShortlistRoom(selectedJobDetail.job.jobId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Scheduling failed.');
    } finally {
      setIntBusy(false);
    }
  };

  const handleConfirmHire = async () => {
    if (!hireApp) return;
    setDecisionBusy(true);
    try {
      await api.clientDecideCandidate({
        applicationId: hireApp.applicationId,
        decision: 'HIRED',
        agreedHireSalary: agreedSalary,
        feedback: `Hire confirmed at annual base salary ${currency} ${agreedSalary}`
      });
      showToast('success', 'Hire reported! Admin will confirm and issue any final hire invoice.');
      setHireApp(null);
      await loadClientData();
      if (selectedJobDetail) await openShortlistRoom(selectedJobDetail.job.jobId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to record hire.');
    } finally {
      setDecisionBusy(false);
    }
  };

  const handleConfirmDecline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!declineApp) return;
    setDecisionBusy(true);
    try {
      await api.clientDecideCandidate({
        applicationId: declineApp.applicationId,
        decision: 'DECLINED',
        feedback: declineReason
      });
      showToast('info', 'Feedback logged and validator team notified.');
      setDeclineApp(null);
      setDeclineReason('');
      if (selectedJobDetail) await openShortlistRoom(selectedJobDetail.job.jobId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to decline candidate.');
    } finally {
      setDecisionBusy(false);
    }
  };

  const handleDownloadInvoice = async (inv: Invoice) => {
    try {
      const file = await api.downloadFile('INVOICE', inv.invoiceId);
      triggerBase64Download(file.fileName, file.mimeType, file.base64Data);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Invoice PDF unavailable.');
    }
  };

  const handleMarkPaymentSent = async (invoiceId: string) => {
    try {
      await api.markPaymentSubmitted(invoiceId);
      showToast('success', 'Marked as payment submitted. Admin will verify receipt shortly.');
      await loadClientData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update invoice.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile({
        fullName: profName,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
        company: {
          companyName: profCompName,
          billingEmail: profBillingEmail,
          website: profWebsite
        }
      });
      setCurrentPassword('');
      setNewPassword('');
      await refreshUser();
      showToast('success', 'Profile updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCopyReferral = async () => {
    if (!referralUrl) return;
    try {
      await navigator.clipboard.writeText(referralUrl);
      showToast('success', 'Referral link copied!');
    } catch {
      showToast('info', referralUrl);
    }
  };

  const referralUrl =
    typeof window !== 'undefined' && (referralData.referralCode || company?.referralCode)
      ? `${window.location.origin}${window.location.pathname}#${ROUTES.REGISTER}?ref=${
          referralData.referralCode || company?.referralCode
        }`
      : '';

  const deliveredCount = jobs.filter((j) =>
    ['DELIVERED', 'INTERVIEWING', 'HIRED'].includes(j.status)
  ).length;
  const openBalance = invoices
    .filter((i) => !['PAID', 'VOID'].includes(i.status))
    .reduce((sum, i) => sum + (Number(i.totalAmount) || 0), 0);

  return (
    <div className="container">
      <div className="dash-shell">
        <aside className="dash-sidebar" aria-label="Client Dashboard Navigation">
          <div style={{ padding: '6px 10px 12px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.92rem', display: 'block' }}>{company?.companyName || 'Client Portal'}</strong>
            <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{user?.fullName}</span>
          </div>

          {[
            { id: 'overview', label: 'Overview & Roles', icon: <Briefcase size={16} /> },
            { id: 'new-role', label: 'Request 3 Candidates', icon: <PlusCircle size={16} /> },
            { id: 'shortlist', label: 'Shortlist Room', icon: <UserCheck size={16} /> },
            { id: 'billing', label: 'Invoices & Billing', icon: <CreditCard size={16} /> },
            { id: 'referrals', label: 'Referrals & Credits', icon: <Gift size={16} /> },
            { id: 'profile', label: 'Profile & Support', icon: <Settings size={16} /> }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dash-nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id as ClientTab)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>

        <div>
          {tab === 'overview' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                <div>
                  <h1 style={{ fontSize: '1.6rem', marginBottom: 2 }}>Client Command Centre</h1>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>
                    Track role requests, review your 3-candidate shortlists, and manage billing.
                  </p>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setTab('new-role')}>
                  <PlusCircle size={16} /> Request 3 Candidates
                </button>
              </div>

              <div className="grid grid-4" style={{ marginBottom: 24 }}>
                <div className="kpi-card">
                  <div className="kpi-label">Active / Total Roles</div>
                  <div className="kpi-value">{jobs.length}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Shortlists Delivered</div>
                  <div className="kpi-value" style={{ color: 'var(--emerald)' }}>{deliveredCount}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Open Invoice Balance</div>
                  <div className="kpi-value mono" style={{ fontSize: '1.35rem' }}>
                    {formatCurrency(openBalance, currency)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Referral Credit</div>
                  <div className="kpi-value mono" style={{ fontSize: '1.35rem', color: 'var(--primary)' }}>
                    {formatCurrency(referralData.creditBalance ?? company?.creditBalance ?? 0, currency)}
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="card" style={{ textAlign: 'center', padding: 40 }}>
                  <span className="spinner" />
                </div>
              ) : jobs.length === 0 ? (
                <EmptyState
                  title="No Role Requests Yet"
                  description="Submit your first open position to generate an AI screening rubric and receive 3 human-validated candidates."
                  action={
                    <button type="button" className="btn btn-primary" onClick={() => setTab('new-role')}>
                      <PlusCircle size={16} /> Submit First Role Request
                    </button>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Role Title</th>
                        <th>Package</th>
                        <th>Status</th>
                        <th>Shortlisted</th>
                        <th>Created</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobs.map((j) => {
                        const st = JOB_STATUS_LABELS[j.status] || { label: j.status, tone: 'neutral' as const };
                        return (
                          <tr key={j.jobId}>
                            <td>
                              <strong>{j.title}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                                {j.seniority} &bull; {j.locationType}
                              </div>
                            </td>
                            <td>{j.packageName}</td>
                            <td><StatusBadge label={st.label} tone={st.tone} /></td>
                            <td className="mono">{j.counts.shortlisted || 0} / 3</td>
                            <td>{formatDate(j.createdAt)}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openShortlistRoom(j.jobId)}
                              >
                                Open Room
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'new-role' && (
            <div className="card">
              <h2 style={{ marginBottom: 4 }}>Request 3 Qualified Candidates</h2>
              <p style={{ fontSize: '0.9rem', marginBottom: 20 }}>
                AI automatically converts your role details into a structured screening rubric and
                checks our consented Talent Pool for immediate matches.
              </p>

              <form onSubmit={handleCreateJob}>
                <div className="grid grid-2" style={{ gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-title">Job Title *</label>
                    <input
                      id="job-title"
                      required
                      className="form-input"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Senior Full-Stack Engineer"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-pkg">Commercial Package *</label>
                    <select
                      id="job-pkg"
                      required
                      className="form-select"
                      value={packageId}
                      onChange={(e) => setPackageId(e.target.value)}
                    >
                      {packages.map((p) => (
                        <option key={p.packageId} value={p.packageId}>
                          {p.name} ({p.shortlistFee > 0 ? formatCurrency(p.shortlistFee, currency) + ' shortlist' : ''}
                          {p.shortlistFee > 0 && p.hireSalaryPct > 0 ? ' + ' : ''}
                          {p.hireSalaryPct > 0 ? `${p.hireSalaryPct}% on hire` : ''})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-dept">Department</label>
                    <input id="job-dept" className="form-input" value={department} onChange={(e) => setDepartment(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-sen">Seniority</label>
                    <select id="job-sen" className="form-select" value={seniority} onChange={(e) => setSeniority(e.target.value)}>
                      <option value="Junior">Junior</option>
                      <option value="Mid-Level">Mid-Level</option>
                      <option value="Senior">Senior</option>
                      <option value="Lead / Principal">Lead / Principal</option>
                      <option value="Executive">Executive</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-ltype">Work Arrangement</label>
                    <select id="job-ltype" className="form-select" value={locationType} onChange={(e) => setLocationType(e.target.value)}>
                      <option value="Remote">Remote</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Onsite">Onsite</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-loc">Location / Timezone</label>
                    <input id="job-loc" className="form-input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. US / Europe overlap" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-smin">Annual Salary Min ({currency})</label>
                    <input id="job-smin" type="number" min={0} className="form-input" value={salaryMin} onChange={(e) => setSalaryMin(Number(e.target.value) || 0)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-smax">Annual Salary Max ({currency})</label>
                    <input id="job-smax" type="number" min={0} className="form-input" value={salaryMax} onChange={(e) => setSalaryMax(Number(e.target.value) || 0)} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="job-must">Must-Have Skills (comma-separated) *</label>
                  <input
                    id="job-must"
                    required
                    className="form-input"
                    value={mustHaveSkills}
                    onChange={(e) => setMustHaveSkills(e.target.value)}
                    placeholder="e.g. TypeScript, React, PostgreSQL, REST APIs"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="job-nice">Nice-to-Have Skills</label>
                  <input
                    id="job-nice"
                    className="form-input"
                    value={niceToHaveSkills}
                    onChange={(e) => setNiceToHaveSkills(e.target.value)}
                    placeholder="e.g. Google Apps Script, FinTech domain"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="job-desc">Role Scope &amp; Responsibilities *</label>
                  <textarea
                    id="job-desc"
                    required
                    className="form-textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe key deliverables in the first 90 days, team structure, and non-negotiable criteria..."
                  />
                </div>

                <div className="grid grid-2" style={{ gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-jd">Optional JD Document (PDF/DOCX/TXT, max 4 MB)</label>
                    <input id="job-jd" type="file" accept=".pdf,.txt,.doc,.docx" className="form-input" onChange={handleJdUpload} />
                    {jdFile && <span className="form-hint">Attached: {jdFile.fileName}</span>}
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="job-tdate">Target Start Date (Optional)</label>
                    <input id="job-tdate" type="date" className="form-input" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
                  </div>
                </div>

                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input id="job-pub" type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
                  <label htmlFor="job-pub" style={{ fontSize: '0.88rem' }}>
                    Request public listing on Open Roles portal once Admin reviews &amp; activates the role.
                  </label>
                </div>

                <button type="submit" className="btn btn-primary btn-lg" disabled={creatingJob}>
                  {creatingJob ? <span className="spinner" /> : 'Submit Role Request'}
                </button>
              </form>
            </div>
          )}

          {tab === 'shortlist' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                <h2 style={{ margin: 0 }}>Shortlist Review Room</h2>
                {jobs.length > 0 && (
                  <select
                    className="form-select"
                    style={{ maxWidth: 320 }}
                    value={selectedJobDetail?.job.jobId || ''}
                    onChange={(e) => e.target.value && openShortlistRoom(e.target.value)}
                  >
                    <option value="">Select a Role Request...</option>
                    {jobs.map((j) => (
                      <option key={j.jobId} value={j.jobId}>
                        {j.title} ({j.status})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {loadingDetail ? (
                <div className="card" style={{ textAlign: 'center', padding: 40 }}>
                  <span className="spinner" />
                </div>
              ) : !selectedJobDetail ? (
                <EmptyState
                  title="Select a Role to Inspect Its Shortlist"
                  description="Choose any role from your Overview table or the dropdown above."
                />
              ) : (
                <div>
                  <div className="card" style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                      <div>
                        <h3 style={{ marginBottom: 4 }}>{selectedJobDetail.job.title}</h3>
                        <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>
                          {selectedJobDetail.job.seniority} &bull; {selectedJobDetail.job.locationType} ({selectedJobDetail.job.location}) &bull;{' '}
                          Plan: {selectedJobDetail.pkg?.name}
                        </div>
                      </div>
                      <StatusBadge
                        label={JOB_STATUS_LABELS[selectedJobDetail.job.status]?.label || selectedJobDetail.job.status}
                        tone={JOB_STATUS_LABELS[selectedJobDetail.job.status]?.tone || 'neutral'}
                      />
                    </div>
                    {selectedJobDetail.shortlist && (
                      <div style={{ marginTop: 12, fontSize: '0.84rem', color: 'var(--emerald)' }}>
                        Shortlist Published {formatDate(selectedJobDetail.shortlist.publishedAt)} &bull; Replacement Guarantee until{' '}
                        {formatDate(selectedJobDetail.shortlist.guaranteeExpiresAt)}
                      </div>
                    )}
                  </div>

                  {selectedJobDetail.applications.length === 0 ? (
                    <div className="alert alert-info">
                      <div>
                        <strong>AI Sourcing &amp; Human Validation in Progress.</strong> To protect you from
                        unvetted resume noise, candidates become visible here once our validators approve and
                        publish your 3-candidate shortlist.
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-3" style={{ marginBottom: 24 }}>
                      {selectedJobDetail.applications.map((app, idx) => (
                        <div key={app.applicationId} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <span className="badge badge-info">Finalist #{idx + 1}</span>
                              {app.humanScore !== '' && (
                                <span className="badge badge-success mono">Validated {app.humanScore}/100</span>
                              )}
                            </div>
                            <h3 style={{ fontSize: '1.1rem' }}>{app.candidate.fullName}</h3>
                            <div style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: 10 }}>
                              {app.candidate.currentTitle} &bull; {app.candidate.yearsExperience} yrs
                            </div>
                            <p style={{ fontSize: '0.87rem' }}>
                              {app.validation?.summaryPitch || 'Validated finalist ready for client interview.'}
                            </p>
                            <div style={{ fontSize: '0.8rem', marginBottom: 14 }}>
                              Client Decision: <strong>{app.clientDecision}</strong>
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDossierApp(app)}>
                              Inspect Full Dossier &amp; CV
                            </button>
                            {app.stage === 'SHORTLISTED' && (
                              <>
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => setInterviewApp(app)}>
                                  <Calendar size={14} /> Schedule Interview
                                </button>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button type="button" className="btn btn-emerald btn-sm" style={{ flex: 1 }} onClick={() => setHireApp(app)}>
                                    Mark Hired
                                  </button>
                                  <button type="button" className="btn btn-danger btn-sm" style={{ flex: 1 }} onClick={() => setDeclineApp(app)}>
                                    Decline
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedJobDetail.interviews.length > 0 && (
                    <div className="card">
                      <h3>Scheduled Client Interviews</h3>
                      <div className="table-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Date &amp; Time</th>
                              <th>Duration</th>
                              <th>Meeting Link</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedJobDetail.interviews.map((iv) => (
                              <tr key={iv.interviewId}>
                                <td>{formatDateTime(iv.scheduledStart)}</td>
                                <td>{iv.durationMins} mins</td>
                                <td>{iv.meetingLink || 'Sent via Google Calendar invite'}</td>
                                <td><StatusBadge label={iv.status} tone="info" /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'billing' && (
            <div>
              <h2 style={{ marginBottom: 6 }}>Invoices &amp; Settlement Ledger</h2>
              <p style={{ fontSize: '0.9rem', marginBottom: 16 }}>
                Invoices are generated deterministically per delivered shortlist or confirmed hire.
              </p>

              {settings.PAYMENT_INSTRUCTIONS && (
                <div className="alert alert-info" style={{ marginBottom: 18 }}>
                  <div>
                    <strong>Settlement Instructions:</strong>
                    <div style={{ marginTop: 4 }}>{settings.PAYMENT_INSTRUCTIONS}</div>
                  </div>
                </div>
              )}

              {invoices.length === 0 ? (
                <EmptyState
                  title="No Invoices Issued Yet"
                  description="Invoices appear here automatically once a billable shortlist or hire milestone completes."
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Invoice #</th>
                        <th>Role &amp; Milestone</th>
                        <th>Base</th>
                        <th>Credit</th>
                        <th>Total Due</th>
                        <th>Due Date</th>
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
                              {inv.jobTitle}
                              <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                                {inv.triggerType.replace('_', ' ')}
                              </div>
                            </td>
                            <td className="mono">{formatCurrency(inv.baseAmount, inv.currency)}</td>
                            <td className="mono">-{formatCurrency(inv.creditApplied, inv.currency)}</td>
                            <td className="mono"><strong>{formatCurrency(inv.totalAmount, inv.currency)}</strong></td>
                            <td>{formatDate(inv.dueDate)}</td>
                            <td><StatusBadge label={st.label} tone={st.tone} /></td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                {inv.driveFileId && (
                                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDownloadInvoice(inv)}>
                                    <Download size={13} /> PDF
                                  </button>
                                )}
                                {(inv.status === 'ISSUED' || inv.status === 'OVERDUE') && (
                                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleMarkPaymentSent(inv.invoiceId)}>
                                    I Sent Payment
                                  </button>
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
            </div>
          )}

          {tab === 'referrals' && (
            <div>
              <h2>Referral Program &amp; Fee Credits</h2>
              <div className="card" style={{ marginBottom: 20 }}>
                <p style={{ fontSize: '0.94rem' }}>
                  Invite another hiring company using your link. Once they pay their first invoice,
                  both companies earn{' '}
                  <strong>{formatCurrency(referralData.rewardAmount || 250, currency)}</strong> in fee
                  credit automatically.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 14 }}>
                  <input readOnly className="form-input mono" style={{ flex: 1, minWidth: 240 }} value={referralUrl} />
                  <button type="button" className="btn btn-primary" onClick={handleCopyReferral}>
                    <Copy size={15} /> Copy Link
                  </button>
                </div>
                {referralUrl && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(() => {
                      const s = buildShareUrls('Hire 3 validated candidates with Hiring as a Result', referralUrl);
                      return (
                        <>
                          <a href={s.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">Share on LinkedIn</a>
                          <a href={s.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">Share on WhatsApp</a>
                          <a href={s.email} className="btn btn-secondary btn-sm">Email Partner</a>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Referral ID</th>
                      <th>Reward</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Credited</th>
                    </tr>
                  </thead>
                  <tbody>
                    {referralData.referrals.length === 0 ? (
                      <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)' }}>No referrals tracked yet.</td></tr>
                    ) : (
                      referralData.referrals.map((r) => (
                        <tr key={r.referralId}>
                          <td className="mono">{r.referralId}</td>
                          <td className="mono">{formatCurrency(r.rewardAmount, currency)}</td>
                          <td><StatusBadge label={r.status} tone={r.status === 'CREDITED' ? 'success' : 'warning'} /></td>
                          <td>{formatDate(r.createdAt)}</td>
                          <td>{formatDate(r.creditedAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="grid grid-2" style={{ gap: 20, alignItems: 'start' }}>
              <div className="card">
                <h3>Company &amp; Account Settings</h3>
                <form onSubmit={handleSaveProfile}>
                  <div className="form-group">
                    <label className="form-label">Your Full Name</label>
                    <input className="form-input" value={profName} onChange={(e) => setProfName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company Name</label>
                    <input className="form-input" value={profCompName} onChange={(e) => setProfCompName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Billing Email</label>
                    <input type="email" className="form-input" value={profBillingEmail} onChange={(e) => setProfBillingEmail(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Website</label>
                    <input className="form-input" value={profWebsite} onChange={(e) => setProfWebsite(e.target.value)} />
                  </div>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '18px 0' }} />
                  <div className="form-group">
                    <label className="form-label">Current Password (only to change password)</label>
                    <input type="password" className="form-input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Password</label>
                    <input type="password" className="form-input" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                    {savingProfile ? <span className="spinner" /> : 'Save Profile Changes'}
                  </button>
                </form>
              </div>

              <div className="card">
                <h3>Your Support Tickets</h3>
                {tickets.length === 0 ? (
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No support tickets submitted.</p>
                ) : (
                  <div className="grid" style={{ gap: 10 }}>
                    {tickets.map((t) => (
                      <div key={t.ticketId} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <strong style={{ fontSize: '0.9rem' }}>{t.subject}</strong>
                          <StatusBadge label={t.status} tone={t.status === 'RESOLVED' ? 'success' : 'warning'} />
                        </div>
                        <p style={{ fontSize: '0.84rem', marginBottom: 4 }}>{t.message}</p>
                        {t.adminReply && (
                          <div style={{ fontSize: '0.82rem', background: 'var(--bg)', padding: 8, borderRadius: 6 }}>
                            <strong>Reply:</strong> {t.adminReply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Candidate Dossier Modal */}
      <CandidateDossierModal
        open={Boolean(dossierApp)}
        application={dossierApp}
        viewerRole="CLIENT"
        onClose={() => setDossierApp(null)}
      />

      {/* Interview Scheduling Modal */}
      <Modal
        open={Boolean(interviewApp)}
        title={`Schedule Interview — ${interviewApp?.candidate.fullName || ''}`}
        onClose={() => setInterviewApp(null)}
      >
        <form onSubmit={handleScheduleInterview}>
          <div className="form-group">
            <label className="form-label">Interview Start Date &amp; Time *</label>
            <input
              type="datetime-local"
              required
              className="form-input"
              value={intStart}
              onChange={(e) => setIntStart(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Duration (Minutes)</label>
            <select className="form-select" value={intDuration} onChange={(e) => setIntDuration(Number(e.target.value))}>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Video Meeting Link (Zoom / Google Meet / Teams)</label>
            <input
              type="url"
              className="form-input"
              value={intLink}
              onChange={(e) => setIntLink(e.target.value)}
              placeholder="https://meet.google.com/..."
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setInterviewApp(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={intBusy}>
              {intBusy ? <span className="spinner" /> : 'Send Google Calendar Invite'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Mark Hired Modal */}
      <Modal open={Boolean(hireApp)} title={`Confirm Hire — ${hireApp?.candidate.fullName || ''}`} onClose={() => setHireApp(null)}>
        <p style={{ fontSize: '0.9rem' }}>
          Confirming this hire notifies our Operations team to finalize placement records and issue
          any applicable hire completion invoice.
        </p>
        <div className="form-group">
          <label className="form-label">Agreed Annual Base Salary ({currency})</label>
          <input
            type="number"
            min={0}
            className="form-input"
            value={agreedSalary}
            onChange={(e) => setAgreedSalary(Math.max(0, Number(e.target.value) || 0))}
          />
          <span className="form-hint">
            Required if your selected package includes a percentage-based hire completion fee.
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => setHireApp(null)} disabled={decisionBusy}>Cancel</button>
          <button type="button" className="btn btn-emerald" onClick={handleConfirmHire} disabled={decisionBusy}>
            {decisionBusy ? <span className="spinner" /> : 'Confirm Candidate Hired'}
          </button>
        </div>
      </Modal>

      {/* Decline Modal */}
      <Modal
        open={Boolean(declineApp)}
        title={`Decline Candidate — ${declineApp?.candidate.fullName || ''}`}
        onClose={() => setDeclineApp(null)}
      >
        <form onSubmit={handleConfirmDecline}>
          <div className="form-group">
            <label className="form-label">Feedback / Reason *</label>
            <textarea
              required
              className="form-textarea"
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Explain why this candidate does not fit (helps trigger replacement guarantee if eligible)..."
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setDeclineApp(null)}>Cancel</button>
            <button type="submit" className="btn btn-danger" disabled={decisionBusy}>
              {decisionBusy ? <span className="spinner" /> : 'Submit Decline'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
