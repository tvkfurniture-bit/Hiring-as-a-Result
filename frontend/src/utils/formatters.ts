import { InvoiceTriggerType, ServicePackage } from '../types';

export function formatCurrency(amount: number | string, currency = 'USD'): string {
  const num = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 2
    }).format(num);
  } catch {
    return `${currency || 'USD'} ${num.toFixed(2)}`;
  }
}

export function formatDate(isoStr: string | undefined | null): string {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return String(isoStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(isoStr: string | undefined | null): string {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return String(isoStr);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Deterministic client-side preview matching backend Config.gs calculateDeterministicFee().
 */
export function calculateFeePreview(
  pkg: ServicePackage,
  triggerType: InvoiceTriggerType,
  agreedHireSalary: number,
  availableCredit: number
): { baseAmount: number; creditApplied: number; totalAmount: number } {
  let baseAmount = 0;
  const shortlistFee = Number(pkg.shortlistFee) || 0;
  const hireFixedFee = Number(pkg.hireFixedFee) || 0;
  const hireSalaryPct = Number(pkg.hireSalaryPct) || 0;
  const salary = Math.max(0, Number(agreedHireSalary) || 0);

  if (triggerType === 'SHORTLIST_DELIVERY') {
    baseAmount = shortlistFee;
  } else if (triggerType === 'HIRE_COMPLETION') {
    if (hireSalaryPct > 0) {
      baseAmount = (salary * hireSalaryPct) / 100;
    } else {
      baseAmount = hireFixedFee;
    }
  }

  baseAmount = Math.round(baseAmount * 100) / 100;
  const credit = Math.max(0, Number(availableCredit) || 0);
  const creditApplied = Math.round(Math.min(baseAmount, credit) * 100) / 100;
  const totalAmount = Math.round(Math.max(0, baseAmount - creditApplied) * 100) / 100;

  return { baseAmount, creditApplied, totalAmount };
}

export function parseJsonSafe<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function buildShareUrls(title: string, targetUrl: string) {
  const encodedUrl = encodeURIComponent(targetUrl);
  const encodedText = encodeURIComponent(title);
  return {
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    x: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title} — ${targetUrl}`)}`,
    email: `mailto:?subject=${encodedText}&body=${encodeURIComponent(`Check this out: ${targetUrl}`)}`
  };
}

export function triggerBase64Download(fileName: string, mimeType: string, base64Data: string): void {
  const byteChars = atob(base64Data);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([new Uint8Array(byteNumbers)], { type: mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName || 'document';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
