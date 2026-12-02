import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Copy,
  Download,
  FilePlus2,
  RefreshCw,
  Send,
  Sparkles,
  UserCheck,
  Users
} from 'lucide-react';
import { CandidateDossierModal } from '../components/CandidateDossierModal';
import { ConfirmDialog, EmptyState, Modal, StatusBadge } from '../components/Layout';
import { APP_STAGE_LABELS, JOB_STATUS_LABELS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api, readFileAsUploadPayload } from '../services/api';
import {
  EnrichedApplication,
  FileUploadPayload,
  JobDetailResponse,
  JobListItem,
  ValidationRecommendation
} from '../types';
import { parseJsonSafe, triggerBase64Download } from '../utils/formatters';

interface RubricWrapper {
  mode?: string;
  rubric?: {
    criteria?: Array<{ name: string; weight: number; description: string }>;
    redFlags?: string[];
  };
}

interface SourcingWrapper {
  mode?: string;
  sourcingKit?: {
    linkedinXray?: string;
    githubSearch?: string;
    generalBoolean?: string;
    outreachTemplate?: string;
  };
}

export const ValidatorWorkbench: React.FC = () => {
  const { user, showToast } = useAuth();
  const [jobs, setJobs] = useState<JobListItem[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [detail, setDetail] = useState<JobDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Dossier & Shortlist Selection
  const [dossierApp, setDossierApp] = useState<EnrichedApplication | null>(null);
  const [selectedForShortlist, setSelectedForShortlist] = useState<string[]>([]);
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Candidate Ingestion Modal
  const [ingestOpen, setIngestOpen] = useState(false);
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candTitle, setCandTitle] = useState('');
  const [candExp, setCandExp] = useState(4);
  const [candLoc, setCandLoc] = useState('');
  const [candSkills, setCandSkills] = useState('');
  const [candLinkedin, setCandLinkedin] = useState('');
  const [candCvText, setCandCvText] = useState('');
  const [candNotes, setCandNotes] = useState('');
  const [candFile, setCandFile] = useState<FileUploadPayload | null>(null);
  const [ingesting, setIngesting] = useState(false);

  // Human Validation Scorecard Modal
  const [scoreApp, setScoreApp] = useState<EnrichedApplication | null>(null);
  const [techFitScore, setTechFitScore] = useState(4);
  const [commScore, setCommScore] = useState(4);
  const [cultureScore, setCultureScore] = useState(4);
  const [compAligned, setCompAligned] = useState(true);
  const [workAuthVerified, setWorkAuthVerified] = useState(true);
  const [recommendation, setRecommendation] = useState<ValidationRecommendation>('APPROVE_SHORTLIST');
  const [summaryPitch, setSummaryPitch] = useState('');
  const [notes, setNotes] = useState('');
  const [savingScore, setSavingScore] = useState(false);

  // Validation Interview Modal
  const [valIntApp, setValIntApp] = useState<EnrichedApplication | null>(null);
  const [valIntStart, setValIntStart] = useState('');
  const [valIntLink, setValIntLink] = useState('');
  const [valIntBusy, setValIntBusy] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const list = await api.listJobs();
      setJobs(list);
      if (list.length > 0 && !selectedJobId) {
        setSelectedJobId(list[0].jobId);
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to load assigned roles.');
    } finally {
      setLoadingJobs(false);
    }
  }, [selectedJobId, showToast]);

  const loadJobDetail = useCallback(
    async (jobId: string) => {
      if (!jobId) return;
      setLoadingDetail(true);
      try {
        const res = await api.getJobDetail(jobId);
        setDetail(res);
        setSelectedForShortlist([]);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Unable to load role details.');
      } finally {
        setLoadingDetail(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    if (selectedJobId) {
      loadJobDetail(selectedJobId);
    }
  }, [selectedJobId, loadJobDetail]);

  const copyText = async (label: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      showToast('info', `Copied ${label}`);
    } catch {
      showToast('info', value);
    }
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setCandFile(null);
      return;
    }
    try {
      const payload = await readFileAsUploadPayload(file);
      setCandFile(payload);
    } catch (err) {
      e.target.value = '';
      setCandFile(null);
      showToast('error', err instanceof Error ? err.message : 'Invalid file.');
    }
  };

  const handleIngestCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setIngesting(true);
    try {
      await api.ingestCandidate({
        jobId: detail.job.jobId,
        fullName: candName,
        email: candEmail,
        currentTitle: candTitle,
        yearsExperience: candExp,
        location: candLoc,
        skillsCsv: candSkills,
        linkedinUrl: candLinkedin,
        cvText: candCvText,
        sourcerNotes: candNotes,
        cvFile: candFile,
        source: 'SOURCED'
      });
      showToast('success', `${candName} ingested & AI-screened.`);
      setIngestOpen(false);
      setCandName('');
      setCandEmail('');
      setCandTitle('');
      setCandSkills('');
      setCandCvText('');
      setCandNotes('');
      setCandFile(null);
      await loadJobDetail(detail.job.jobId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Candidate ingestion failed.');
    } finally {
      setIngesting(false);
    }
  };

  const handleImportPoolCandidate = async (candidateId: string, fullName: string) => {
    if (!detail) return;
    try {
      await api.ingestCandidate({
        jobId: detail.job.jobId,
        existingCandidateId: candidateId
      });
      showToast('success', `Imported ${fullName} from Talent Pool and ran AI screening.`);
      await loadJobDetail(detail.job.jobId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to import pool candidate.');
    }
  };

  const handleSubmitScorecard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoreApp || !detail) return;
    setSavingScore(true);
    try {
      await api.submitValidationScorecard({
        applicationId: scoreApp.applicationId,
        techFitScore,
        commScore,
        cultureScore,
        compAligned,
        workAuthVerified,
        recommendation,
        summaryPitch,
        notes
      });
      showToast('success', `Validation scorecard saved for ${scoreApp.candidate.fullName}`);
      setScoreApp(null);
      setSummaryPitch('');
      setNotes('');
      await loadJobDetail(detail.job.jobId);
      await loadJobs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save scorecard.');
    } finally {
      setSavingScore(false);
    }
  };

  const handleScheduleValidationCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valIntApp || !detail) return;
    setValIntBusy(true);
    try {
      await api.scheduleInterview({
        applicationId: valIntApp.applicationId,
        interviewType: 'HUMAN_VALIDATION',
        scheduledStart: new Date(valIntStart).toISOString(),
        durationMins: 30,
        meetingLink: valIntLink
      });
      showToast('success', `Validation call scheduled with ${valIntApp.candidate.fullName}`);
      setValIntApp(null);
      setValIntStart('');
      setValIntLink('');
      await loadJobDetail(detail.job.jobId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to schedule call.');
    } finally {
      setValIntBusy(false);
    }
  };

  const toggleShortlistCandidate = (applicationId: string) => {
    setSelectedForShortlist((prev) => {
      if (prev.includes(applicationId)) {
        return prev.filter((id) => id !== applicationId);
      }
      if (prev.length >= 3) {
        showToast('info', 'A shortlist contains exactly 3 candidates. Deselect one first.');
        return prev;
      }
      return [...prev, applicationId];
    });
  };

  const handlePublishShortlist = async () => {
    if (!detail) return;
    setPublishing(true);
    try {
      const res = await api.publishShortlist(detail.job.jobId, selectedForShortlist);
      showToast(
        'success',
        `3-Candidate Shortlist published!${res.invoice ? ` Invoice ${res.invoice.invoiceNumber} issued.` : ''}`
      );
      setConfirmPublishOpen(false);
      await loadJobDetail(detail.job.jobId);
      await loadJobs();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Shortlist publication failed.');
    } finally {
      setPublishing(false);
    }
  };

  const rubricParsed = parseJsonSafe<RubricWrapper>(detail?.job.aiRubricJson, {});
  const sourcingParsed = parseJsonSafe<SourcingWrapper>(detail?.job.aiSourcingKitJson, {});
  const validatedAppsCount =
    detail?.applications.filter((a) => a.stage === 'VALIDATED' || a.stage === 'SHORTLISTED').length || 0;

  return (
    <div className="container section-tight">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14, marginBottom: 22 }}>
        <div>
          <span className="badge badge-success" style={{ marginBottom: 6 }}>
            Human Validation &amp; AI Sourcing Studio
          </span>
          <h1 style={{ fontSize: '1.65rem', marginBottom: 2 }}>Validator Workbench</h1>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            Signed in as <strong>{user?.fullName}</strong> ({user?.role})
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="form-select"
            style={{ minWidth: 260 }}
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            aria-label="Select assigned role"
          >
            <option value="">Select Role Request...</option>
            {jobs.map((j) => (
              <option key={j.jobId} value={j.jobId}>
                {j.title} — {j.companyName} ({j.status})
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadJobs}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {loadingJobs ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <span className="spinner" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No Roles Assigned Yet"
          description="Roles assigned to you by an Administrator will appear here for AI sourcing and human validation."
        />
      ) : loadingDetail || !detail ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <span className="spinner" />
        </div>
      ) : (
        <div>
          {/* Role Summary & Actions */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <h2 style={{ marginBottom: 4 }}>{detail.job.title}</h2>
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                  {detail.company?.companyName} &bull; {detail.job.seniority} &bull; {detail.job.locationType} ({detail.job.location})
                </div>
                <div style={{ fontSize: '0.84rem', marginTop: 6 }}>
                  <strong>Must-Have:</strong> {detail.job.mustHaveSkills}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                <StatusBadge
                  label={JOB_STATUS_LABELS[detail.job.status]?.label || detail.job.status}
                  tone={JOB_STATUS_LABELS[detail.job.status]?.tone || 'neutral'}
                />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {detail.job.jdDriveFileId && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={async () => {
                        try {
                          const f = await api.downloadFile('JD', detail.job.jobId);
                          triggerBase64Download(f.fileName, f.mimeType, f.base64Data);
                        } catch (err) {
                          showToast('error', err instanceof Error ? err.message : 'Unable to download JD.');
                        }
                      }}
                    >
                      <Download size={13} /> Client JD
                    </button>
                  )}
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setIngestOpen(true)}>
                    <FilePlus2 size={14} /> Ingest Sourced Candidate
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* AI Rubric & Full Sourcing Kit + Talent Pool Resurfacing */}
          <div className="grid grid-2" style={{ marginBottom: 20 }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={17} color="#6D28D9" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>AI Rubric &amp; Boolean Sourcing Kit</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    try {
                      await api.regenerateAiKit(detail.job.jobId);
                      showToast('success', 'Regenerated AI rubric & sourcing kit.');
                      await loadJobDetail(detail.job.jobId);
                    } catch (err) {
                      showToast('error', err instanceof Error ? err.message : 'Regeneration failed.');
                    }
                  }}
                >
                  Regenerate
                </button>
              </div>

              <div style={{ fontSize: '0.74rem', color: 'var(--violet)', marginBottom: 8 }} className="mono">
                Mode: {rubricParsed.mode || 'STANDARD'}
              </div>

              {(rubricParsed.rubric?.criteria || []).map((c) => (
                <div key={c.name} style={{ fontSize: '0.84rem', marginBottom: 6 }}>
                  <strong>{c.name} ({c.weight}%):</strong> {c.description}
                </div>
              ))}

              {sourcingParsed.sourcingKit && (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', display: 'grid', gap: 10 }}>
                  {[
                    { label: 'LinkedIn X-Ray Query', val: sourcingParsed.sourcingKit.linkedinXray },
                    { label: 'GitHub Search Query', val: sourcingParsed.sourcingKit.githubSearch },
                    { label: 'General Boolean String', val: sourcingParsed.sourcingKit.generalBoolean }
                  ]
                    .filter((item) => Boolean(item.val))
                    .map((item) => (
                      <div key={item.label}>
                        <div className="form-label" style={{ fontSize: '0.76rem', marginBottom: 4 }}>{item.label}</div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input readOnly className="form-input mono" style={{ fontSize: '0.77rem' }} value={item.val || ''} />
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => copyText(item.label, item.val || '')}
                          >
                            <Copy size={13} />
                          </button>
                        </div>
                      </div>
                    ))}

                  {sourcingParsed.sourcingKit.outreachTemplate && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span className="form-label" style={{ fontSize: '0.76rem', margin: 0 }}>Outreach Template</span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => copyText('Outreach Template', sourcingParsed.sourcingKit?.outreachTemplate || '')}
                        >
                          <Copy size={12} /> Copy
                        </button>
                      </div>
                      <textarea
                        readOnly
                        className="form-textarea"
                        style={{ minHeight: 74, fontSize: '0.8rem' }}
                        value={sourcingParsed.sourcingKit.outreachTemplate}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <Users size={17} color="#1D4ED8" />
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                  AI-Resurfaced Talent Pool Matches ({detail.poolSuggestions.length})
                </h3>
              </div>
              {detail.poolSuggestions.length === 0 ? (
                <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                  No unapplied consenting Talent Pool matches above threshold yet. Use the Boolean kit
                  or Ingest Sourced Candidate to add candidates.
                </p>
              ) : (
                <div className="grid" style={{ gap: 8 }}>
                  {detail.poolSuggestions.map((ps) => (
                    <div
                      key={ps.candidateId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 10px',
                        border: '1px solid var(--border)',
                        borderRadius: 8
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.88rem' }}>{ps.fullName}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                          {ps.currentTitle} ({ps.yearsExperience}y) &bull; Quick Match {ps.quickScore}%
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleImportPoolCandidate(ps.candidateId, ps.fullName)}
                      >
                        Import &amp; Screen
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Shortlist Publish Gate Bar */}
          <div
            className="card"
            style={{
              marginBottom: 20,
              background: selectedForShortlist.length === 3 ? 'var(--emerald-soft)' : 'var(--surface)',
              borderColor: selectedForShortlist.length === 3 ? '#10B981' : 'var(--border)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12
            }}
          >
            <div>
              <strong>3-Candidate Shortlist Assembly Gate</strong>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                Validated candidates in pipeline: <strong className="mono">{validatedAppsCount}</strong> &bull;
                Selected for shortlist: <strong className="mono">{selectedForShortlist.length} / 3</strong>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-emerald"
              disabled={selectedForShortlist.length !== 3 || Boolean(detail.shortlist)}
              onClick={() => setConfirmPublishOpen(true)}
            >
              <Send size={15} />
              {detail.shortlist ? 'Shortlist Already Published' : 'Publish 3-Candidate Shortlist'}
            </button>
          </div>

          {/* Candidate Pipeline Table */}
          {detail.applications.length === 0 ? (
            <EmptyState
              title="No Candidates in Pipeline Yet"
              description="Ingest sourced candidates, import Talent Pool matches, or enable public role listing to receive applicants."
              action={
                <button type="button" className="btn btn-primary" onClick={() => setIngestOpen(true)}>
                  <FilePlus2 size={16} /> Ingest First Candidate
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Top 3</th>
                    <th>Candidate</th>
                    <th>Stage</th>
                    <th>AI Advisory</th>
                    <th>Human Score</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.applications.map((app) => {
                    const st = APP_STAGE_LABELS[app.stage] || { label: app.stage, tone: 'neutral' as const };
                    const canSelect = app.stage === 'VALIDATED';
                    const isChecked = selectedForShortlist.includes(app.applicationId);

                    return (
                      <tr key={app.applicationId}>
                        <td>
                          <input
                            type="checkbox"
                            disabled={!canSelect || Boolean(detail.shortlist)}
                            checked={isChecked || app.stage === 'SHORTLISTED' || app.stage === 'HIRED'}
                            onChange={() => toggleShortlistCandidate(app.applicationId)}
                            title={canSelect ? 'Select for Top-3 Shortlist' : 'Must pass Human Validation first'}
                          />
                        </td>
                        <td>
                          <strong>{app.candidate.fullName}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {app.candidate.currentTitle} &bull; {app.candidate.yearsExperience} yrs &bull; {app.candidate.source}
                          </div>
                        </td>
                        <td><StatusBadge label={st.label} tone={st.tone} /></td>
                        <td className="mono">{app.aiScore !== '' ? `${app.aiScore}/100` : '—'}</td>
                        <td className="mono">
                          {app.humanScore !== '' ? <strong>{app.humanScore}/100</strong> : 'Pending'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDossierApp(app)}>
                              Dossier
                            </button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setValIntApp(app)}>
                              <Calendar size={13} /> Call
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setScoreApp(app);
                                setSummaryPitch(app.validation?.summaryPitch || '');
                                setNotes(app.humanNotes || '');
                              }}
                            >
                              <UserCheck size={13} /> Validate
                            </button>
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

      {/* Dossier Modal with Re-Run AI Action */}
      <CandidateDossierModal
        open={Boolean(dossierApp)}
        application={dossierApp}
        viewerRole={user?.role || 'VALIDATOR'}
        onClose={() => setDossierApp(null)}
        footerActions={
          dossierApp && detail ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={async () => {
                  try {
                    await api.runAiScreen(dossierApp.applicationId);
                    showToast('success', 'AI Screening refreshed.');
                    setDossierApp(null);
                    await loadJobDetail(detail.job.jobId);
                  } catch (err) {
                    showToast('error', err instanceof Error ? err.message : 'AI screen failed.');
                  }
                }}
              >
                <Sparkles size={14} /> Re-Run AI Screening
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const target = dossierApp;
                  setDossierApp(null);
                  setScoreApp(target);
                }}
              >
                <CheckSquare size={14} /> Open Human Validation Scorecard
              </button>
            </div>
          ) : null
        }
      />

      {/* Ingest Sourced Candidate Modal */}
      <Modal open={ingestOpen} title="Ingest & AI-Screen Sourced Candidate" onClose={() => setIngestOpen(false)}>
        <form onSubmit={handleIngestCandidate}>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input required className="form-input" value={candName} onChange={(e) => setCandName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input type="email" required className="form-input" value={candEmail} onChange={(e) => setCandEmail(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Current Title</label>
              <input className="form-input" value={candTitle} onChange={(e) => setCandTitle(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Years Experience</label>
              <input type="number" min={0} className="form-input" value={candExp} onChange={(e) => setCandExp(Number(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label className="form-label">Location</label>
              <input className="form-input" value={candLoc} onChange={(e) => setCandLoc(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">LinkedIn URL</label>
              <input className="form-input" value={candLinkedin} onChange={(e) => setCandLinkedin(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Skills (comma-separated)</label>
            <input className="form-input" value={candSkills} onChange={(e) => setCandSkills(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Upload CV (PDF/TXT/DOCX, max 4 MB)</label>
            <input type="file" accept=".pdf,.txt,.doc,.docx" className="form-input" onChange={handleCvUpload} />
          </div>
          <div className="form-group">
            <label className="form-label">Paste CV Text / Profile Summary</label>
            <textarea className="form-textarea" value={candCvText} onChange={(e) => setCandCvText(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Sourcer Notes</label>
            <input className="form-input" value={candNotes} onChange={(e) => setCandNotes(e.target.value)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIngestOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={ingesting}>
              {ingesting ? <span className="spinner" /> : 'Ingest & Run AI Screen'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Human Validation Scorecard Modal */}
      <Modal
        open={Boolean(scoreApp)}
        title={`Human Validation Scorecard — ${scoreApp?.candidate.fullName || ''}`}
        onClose={() => setScoreApp(null)}
      >
        <form onSubmit={handleSubmitScorecard}>
          <div className="grid grid-3" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Technical / Domain Fit (1–5)</label>
              <input type="number" min={1} max={5} className="form-input" value={techFitScore} onChange={(e) => setTechFitScore(Number(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Communication (1–5)</label>
              <input type="number" min={1} max={5} className="form-input" value={commScore} onChange={(e) => setCommScore(Number(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Culture &amp; Motivation (1–5)</label>
              <input type="number" min={1} max={5} className="form-input" value={cultureScore} onChange={(e) => setCultureScore(Number(e.target.value))} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20, marginBottom: 14, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
              <input type="checkbox" checked={compAligned} onChange={(e) => setCompAligned(e.target.checked)} />
              Compensation Expectations Aligned
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
              <input type="checkbox" checked={workAuthVerified} onChange={(e) => setWorkAuthVerified(e.target.checked)} />
              Work Authorization Verified
            </label>
          </div>

          <div className="form-group">
            <label className="form-label">Human Validation Decision *</label>
            <select
              className="form-select"
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value as ValidationRecommendation)}
            >
              <option value="APPROVE_SHORTLIST">APPROVE FOR TOP-3 SHORTLIST</option>
              <option value="HOLD">HOLD (Needs Follow-up)</option>
              <option value="REJECT">REJECT (Does Not Meet Bar)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Validator Notes (Internal)</label>
            <textarea className="form-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Key takeaways from validation conversation..." />
          </div>

          <div className="form-group">
            <label className="form-label">Client-Facing Executive Pitch (Leave blank to auto-draft from notes)</label>
            <textarea className="form-textarea" value={summaryPitch} onChange={(e) => setSummaryPitch(e.target.value)} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setScoreApp(null)}>Cancel</button>
            <button type="submit" className="btn btn-emerald" disabled={savingScore}>
              {savingScore ? <span className="spinner" /> : 'Save Human Validation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Validation Interview Modal */}
      <Modal
        open={Boolean(valIntApp)}
        title={`Schedule Validation Call — ${valIntApp?.candidate.fullName || ''}`}
        onClose={() => setValIntApp(null)}
      >
        <form onSubmit={handleScheduleValidationCall}>
          <div className="form-group">
            <label className="form-label">Call Start Date &amp; Time *</label>
            <input type="datetime-local" required className="form-input" value={valIntStart} onChange={(e) => setValIntStart(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Meeting Link (Optional)</label>
            <input type="url" className="form-input" value={valIntLink} onChange={(e) => setValIntLink(e.target.value)} placeholder="https://meet.google.com/..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setValIntApp(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={valIntBusy}>
              {valIntBusy ? <span className="spinner" /> : 'Send Calendar Invite'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Publish Shortlist Confirmation */}
      <ConfirmDialog
        open={confirmPublishOpen}
        title="Publish 3-Candidate Shortlist?"
        message="This locks the 3 selected validated candidates, reveals their dossiers to the hiring client via email and dashboard, and issues any applicable Shortlist Delivery invoice."
        confirmLabel="Publish Shortlist Now"
        busy={publishing}
        onCancel={() => setConfirmPublishOpen(false)}
        onConfirm={handlePublishShortlist}
      />
    </div>
  );
};
