import React, { useState } from 'react';
import { Download, ExternalLink, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { APP_STAGE_LABELS } from '../config/constants';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { EnrichedApplication, UserRole } from '../types';
import { formatDate, triggerBase64Download } from '../utils/formatters';
import { Modal, StatusBadge } from './Layout';

interface CandidateDossierModalProps {
  open: boolean;
  application: EnrichedApplication | null;
  viewerRole: UserRole;
  onClose: () => void;
  footerActions?: React.ReactNode;
}

export const CandidateDossierModal: React.FC<CandidateDossierModalProps> = ({
  open,
  application,
  viewerRole,
  onClose,
  footerActions
}) => {
  const { showToast } = useAuth();
  const [downloadingCv, setDownloadingCv] = useState(false);

  if (!application) return null;

  const { candidate, aiAnalysis, validation } = application;
  const stageMeta = APP_STAGE_LABELS[application.stage] || { label: application.stage, tone: 'neutral' as const };
  const skills = (candidate.skillsCsv || '')
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const safeLinkedin =
    candidate.linkedinUrl && /^https?:\/\//i.test(candidate.linkedinUrl) ? candidate.linkedinUrl : '';

  const handleDownloadCv = async () => {
    setDownloadingCv(true);
    try {
      const file = await api.downloadFile('CV', application.applicationId);
      triggerBase64Download(file.fileName, file.mimeType, file.base64Data);
      showToast('success', `Downloaded ${file.fileName}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to download CV.');
    } finally {
      setDownloadingCv(false);
    }
  };

  return (
    <Modal open={open} title={`Candidate Dossier — ${candidate.fullName}`} onClose={onClose}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--ink)' }}>
            {candidate.currentTitle || 'Candidate'} &bull; {candidate.yearsExperience || 0} yrs exp
          </div>
          <div style={{ fontSize: '0.88rem', color: 'var(--muted)', marginTop: 2 }}>
            {candidate.location || 'Location not specified'} &bull; {candidate.email}
            {candidate.phone ? ` • ${candidate.phone}` : ''}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            <StatusBadge label={stageMeta.label} tone={stageMeta.tone} />
            {application.humanScore !== '' && (
              <StatusBadge label={`Human Score: ${application.humanScore}/100`} tone="success" />
            )}
            {application.aiScore !== '' && (
              <StatusBadge label={`AI Advisory: ${application.aiScore}/100`} tone="ai" />
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-start' }}>
          {safeLinkedin && (
            <a
              href={safeLinkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink size={14} /> LinkedIn
            </a>
          )}
          {candidate.hasCvFile && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleDownloadCv}
              disabled={downloadingCv}
            >
              {downloadingCv ? <span className="spinner" /> : <Download size={14} />}
              Download CV
            </button>
          )}
        </div>
      </div>

      {skills.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div className="form-label">Verified / Listed Skills</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {skills.map((sk) => (
              <span key={sk} className="badge badge-neutral">
                {sk}
              </span>
            ))}
          </div>
        </div>
      )}

      {validation && (
        <div
          className="card"
          style={{
            background: 'var(--emerald-soft)',
            borderColor: '#A7F3D0',
            marginBottom: 18
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <UserCheck size={18} color="#059669" />
            <strong style={{ color: '#065F46' }}>Human Suitability Validation</strong>
            <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: '#047857' }}>
              Validated {formatDate(validation.createdAt)}
            </span>
          </div>
          <p style={{ color: '#064E3B', fontSize: '0.92rem', marginBottom: 12 }}>
            {validation.summaryPitch || application.humanNotes || 'Validated by human recruiter.'}
          </p>
          <div className="grid grid-3" style={{ gap: 10 }}>
            <div style={{ background: '#FFFFFF', padding: '8px 12px', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Technical / Domain Fit</div>
              <strong className="mono">{validation.techFitScore} / 5</strong>
            </div>
            <div style={{ background: '#FFFFFF', padding: '8px 12px', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Communication</div>
              <strong className="mono">{validation.commScore} / 5</strong>
            </div>
            <div style={{ background: '#FFFFFF', padding: '8px 12px', borderRadius: 8 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Culture & Readiness</div>
              <strong className="mono">{validation.cultureScore} / 5</strong>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 10, fontSize: '0.83rem', color: '#065F46' }}>
            <span>
              <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Comp Aligned: <strong>{String(validation.compAligned) === 'true' ? 'Yes' : 'Verify'}</strong>
            </span>
            <span>
              <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Work Auth Verified: <strong>{String(validation.workAuthVerified) === 'true' ? 'Yes' : 'Verify'}</strong>
            </span>
          </div>
        </div>
      )}

      {aiAnalysis && (
        <div className="card" style={{ background: 'var(--violet-soft)', borderColor: '#DDD6FE', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Sparkles size={17} color="#6D28D9" />
            <strong style={{ color: '#4C1D95' }}>AI Screening Breakdown (Advisory)</strong>
            <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: '#6D28D9' }} className="mono">
              {aiAnalysis.mode}
            </span>
          </div>
          <p style={{ fontSize: '0.89rem', color: '#3B0764', marginBottom: 10 }}>{aiAnalysis.summary}</p>

          <div className="grid grid-2" style={{ gap: 12 }}>
            <div>
              <strong style={{ fontSize: '0.82rem', color: '#4C1D95' }}>Strengths</strong>
              <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: '0.84rem' }}>
                {(aiAnalysis.strengths || []).map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong style={{ fontSize: '0.82rem', color: '#4C1D95' }}>Areas to Probe / Gaps</strong>
              <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: '0.84rem' }}>
                {(aiAnalysis.gaps || []).map((g, idx) => (
                  <li key={idx}>{g}</li>
                ))}
              </ul>
            </div>
          </div>

          {viewerRole !== 'CLIENT' && aiAnalysis.validationQuestions && aiAnalysis.validationQuestions.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #DDD6FE' }}>
              <strong style={{ fontSize: '0.82rem', color: '#4C1D95' }}>
                Suggested Human Validation Questions
              </strong>
              <ol style={{ margin: '6px 0 0 18px', padding: 0, fontSize: '0.84rem' }}>
                {aiAnalysis.validationQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      {footerActions && (
        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 8 }}>
          {footerActions}
        </div>
      )}
    </Modal>
  );
};
