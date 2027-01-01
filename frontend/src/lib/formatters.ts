import { format, parseISO, isValid } from 'date-fns';

export function formatDate(dateString?: string | null, formatStr: string = 'MMM d, yyyy'): string {
  if (!dateString) return '—';
  try {
    const parsed = parseISO(dateString);
    if (!isValid(parsed)) return dateString;
    return format(parsed, formatStr);
  } catch {
    return dateString;
  }
}

export function formatDateRange(startDate?: string | null, endDate?: string | null): string {
  if (!startDate || !endDate) return '—';
  try {
    const start = parseISO(startDate);
    const end = parseISO(endDate);
    if (!isValid(start) || !isValid(end)) return `${startDate} - ${endDate}`;

    if (start.getFullYear() === end.getFullYear()) {
      return `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`;
    }
    return `${format(start, 'MMM d, yyyy')} – ${format(end, 'MMM d, yyyy')}`;
  } catch {
    return `${startDate} - ${endDate}`;
  }
}

export function formatTime(timeString?: string | null): string {
  if (!timeString) return '—';
  try {
    const [hours, minutes] = timeString.split(':');
    const h = parseInt(hours, 10);
    const m = parseInt(minutes, 10);
    if (isNaN(h) || isNaN(m)) return timeString;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
  } catch {
    return timeString;
  }
}

export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined) return '₹0.00';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function buildUpiLink(params: {
  upiId: string;
  name: string;
  amount: number;
  note?: string;
}): string {
  const query = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.name.trim(),
    am: params.amount.toFixed(2),
    cu: 'INR',
    tn: (params.note || 'TripSync settlement').slice(0, 80),
  });
  return `upi://pay?${query.toString()}`;
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let unitIndex = 0;
  let size = bytes;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}
