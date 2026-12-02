import React, { useMemo, useState } from 'react';
import { Briefcase, Copy, MapPin, Search, Share2, Upload, UserPlus } from 'lucide-react';
import { EmptyState, Modal } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api, readFileAsUploadPayload } from '../services/api';
import { FileUploadPayload, PublicJob } from '../types';
import { buildShareUrls, formatCurrency, formatDate } from '../utils/formatters';

export const OpenRolesPage: React.FC = () => {
  const { openJobs, bootLoading, showToast } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [locFilter, setLocFilter] = useState('ALL');

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<PublicJob | null>(null);
  const [isTalentPool, setIsTalentPool] = useState(false);

  // Application Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [currentTitle, setCurrentTitle] = useState('');
  const [yearsExperience, setYearsExperience] = useState<number>(3);
  const [skillsCsv, setSkillsCsv] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [cvText, setCvText] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [cvFile, setCvFile] = useState<FileUploadPayload | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return openJobs.filter((j) => {
      const matchesLoc = locFilter === 'ALL' || (j.locationType || '').toLowerCase() === locFilter.toLowerCase();
      const matchesQ =
        !q ||
        j.title.toLowerCase().includes(q) ||
        j.mustHaveSkills.toLowerCase().includes(q) ||
        j.department.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q);
      return matchesLoc && matchesQ;
    });
  }, [openJobs, searchQuery, locFilter]);

  const openApplyForRole = (job: PublicJob | null, poolMode: boolean) => {
    setSelectedJob(job);
    setIsTalentPool(poolMode);
    setApplyModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setCvFile(null);
      return;
    }
    try {
      const payload = await readFileAsUploadPayload(file);
      setCvFile(payload);
      showToast('info', `Attached ${payload.fileName}`);
    } catch (err) {
      e.target.value = '';
      setCvFile(null);
      showToast('error', err instanceof Error ? err.message : 'Invalid file.');
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentGiven) {
      showToast('error', 'Please confirm data processing consent before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitPublicApplication({
        jobId: isTalentPool ? 'TALENT_POOL' : selectedJob?.jobId,
        fullName,
        email,
        phone,
        location,
        currentTitle,
        yearsExperience,
        skillsCsv,
        linkedinUrl,
        cvText,
        coverNote,
        cvFile,
        consentGiven
      });
      showToast('success', res.message);
      setApplyModalOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setLocation('');
      setCurrentTitle('');
      setSkillsCsv('');
      setLinkedinUrl('');
      setCvText('');
      setCoverNote('');
      setCvFile(null);
      setConsentGiven(false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Application failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRoleUrl = async (jobTitle: string) => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast('success', `Copied link for ${jobTitle}`);
    } catch {
      showToast('info', url);
    }
  };

  return (
    <div className="section">
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 16,
            marginBottom: 28
          }}
        >
          <div>
            <span className="badge badge-info" style={{ marginBottom: 8 }}>
              Candidate Sourcing Portal
            </span>
            <h1 style={{ marginBottom: 6 }}>Open Roles &amp; Vetted Talent Network</h1>
            <p style={{ marginBottom: 0, maxWidth: 640 }}>
              Apply directly to active company searches or join our Talent Pool to be automatically
              resurfaced by AI whenever a matching 3-candidate role opens.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-emerald"
            onClick={() => openApplyForRole(null, true)}
          >
            <UserPlus size={16} /> Join Talent Network
          </button>
        </div>

        {/* Search & Filters */}
        <div className="card" style={{ marginBottom: 24, padding: 16 }}>
          <div className="grid grid-3" style={{ gap: 12, alignItems: 'center' }}>
            <div className="col-span-2" style={{ position: 'relative' }}>
              <Search
                size={16}
                color="#64748B"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: 36 }}
                placeholder="Search by job title, skill (e.g. TypeScript, Product), or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="form-select"
              value={locFilter}
              onChange={(e) => setLocFilter(e.target.value)}
              aria-label="Filter by work arrangement"
            >
              <option value="ALL">All Work Arrangements</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">Onsite</option>
            </select>
          </div>
        </div>

        {/* Open Role Listings */}
        {bootLoading ? (
          <div style={{ textAlign: 'center', padding: 48 }}>
            <span className="spinner" />
            <p style={{ marginTop: 10 }}>Loading open positions...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <EmptyState
            title="No Matching Public Openings Right Now"
            description="Submit your CV to our Vetted Talent Network so AI can match and resurface your profile for upcoming client searches."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openApplyForRole(null, true)}
              >
                <UserPlus size={16} /> Submit Profile to Talent Pool
              </button>
            }
          />
        ) : (
          <div className="grid grid-2">
            {filteredJobs.map((job) => {
              const skills = (job.mustHaveSkills || '')
                .split(/[,;]+/)
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 6);
              const share = buildShareUrls(
                `Hiring: ${job.title} (${job.locationType})`,
                typeof window !== 'undefined' ? window.location.href : ''
              );

              return (
                <div
                  key={job.jobId}
                  className="card"
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
                      <span className="badge badge-info">{job.seniority || 'Role'}</span>
                      <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        Posted {formatDate(job.createdAt)}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.2rem' }}>{job.title}</h3>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 12,
                        fontSize: '0.85rem',
                        color: 'var(--muted)',
                        marginBottom: 12
                      }}
                    >
                      <span>
                        <Briefcase size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {job.companyName} &bull; {job.department}
                      </span>
                      <span>
                        <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {job.locationType} ({job.location})
                      </span>
                    </div>

                    {(Number(job.salaryMin) > 0 || Number(job.salaryMax) > 0) && (
                      <div className="mono" style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--emerald)', marginBottom: 10 }}>
                        {formatCurrency(job.salaryMin, job.currency)} &ndash; {formatCurrency(job.salaryMax, job.currency)}
                      </div>
                    )}

                    <p style={{ fontSize: '0.9rem' }}>
                      {job.description.length > 180 ? `${job.description.slice(0, 180)}...` : job.description}
                    </p>

                    {skills.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                        {skills.map((sk) => (
                          <span key={sk} className="badge badge-neutral">
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      paddingTop: 14,
                      borderTop: '1px solid var(--border)'
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6 }}>
                      <a
                        href={share.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        title="Share on LinkedIn"
                      >
                        <Share2 size={13} /> LinkedIn
                      </a>
                      <a
                        href={share.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                        title="Share on WhatsApp"
                      >
                        WhatsApp
                      </a>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCopyRoleUrl(job.title)}
                        title="Copy link"
                      >
                        <Copy size={13} />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openApplyForRole(job, false)}
                    >
                      Apply for Role
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Application Modal */}
      <Modal
        open={applyModalOpen}
        title={isTalentPool ? 'Join Vetted Talent Network' : `Apply — ${selectedJob?.title || ''}`}
        onClose={() => setApplyModalOpen(false)}
      >
        <form onSubmit={handleSubmitApplication}>
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="app-name">Full Name *</label>
              <input
                id="app-name"
                required
                className="form-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="app-email">Email *</label>
              <input
                id="app-email"
                type="email"
                required
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="app-title">Current / Recent Title</label>
              <input
                id="app-title"
                className="form-input"
                value={currentTitle}
                onChange={(e) => setCurrentTitle(e.target.value)}
                placeholder="e.g. Senior Full-Stack Engineer"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="app-exp">Years of Experience</label>
              <input
                id="app-exp"
                type="number"
                min={0}
                max={60}
                className="form-input"
                value={yearsExperience}
                onChange={(e) => setYearsExperience(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="app-loc">Location / Timezone</label>
              <input
                id="app-loc"
                className="form-input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Austin, TX (CST)"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="app-phone">Phone (Optional)</label>
              <input
                id="app-phone"
                className="form-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="app-skills">Key Skills (comma-separated)</label>
            <input
              id="app-skills"
              className="form-input"
              value={skillsCsv}
              onChange={(e) => setSkillsCsv(e.target.value)}
              placeholder="e.g. React, TypeScript, Node.js, SQL, Product Strategy"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="app-linkedin">LinkedIn / Portfolio URL</label>
            <input
              id="app-linkedin"
              type="url"
              className="form-input"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="app-cv-file">
              <Upload size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              Upload CV / Resume (PDF, TXT, DOC, DOCX — Max 4 MB)
            </label>
            <input
              id="app-cv-file"
              type="file"
              accept=".pdf,.txt,.doc,.docx"
              className="form-input"
              onChange={handleFileChange}
            />
            {cvFile && <span className="form-hint">Attached: {cvFile.fileName}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="app-cv-text">
              Paste Resume Summary / Highlights (Improves AI Screening Accuracy for PDF/DOCX)
            </label>
            <textarea
              id="app-cv-text"
              className="form-textarea"
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
              placeholder="Paste key experience, projects, and achievements..."
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="app-note">Brief Note for Human Validator (Optional)</label>
            <input
              id="app-note"
              className="form-input"
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              placeholder="Availability, notice period, or compensation expectations"
            />
          </div>

          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <input
              id="app-consent"
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              style={{ marginTop: 4 }}
              required
            />
            <label htmlFor="app-consent" style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              I consent to Hiring as a Result storing and screening my CV via AI and human validators
              for this role and matching future opportunities, in accordance with the Privacy Policy.
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setApplyModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <span className="spinner" /> : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
