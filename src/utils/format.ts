import { Booking, BookingAddon, BookingStatus, Promo } from '../types';

export function formatRupiah(value: number): string {
  const rounded = Math.round(value);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatRupiahShort(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    const num = (value / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `Rp ${num} jt`;
  }
  if (abs >= 1_000) {
    const num = Math.round(value / 1_000);
    return `Rp ${num} rb`;
  }
  return formatRupiah(value);
}

export function formatDateID(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
}

export function formatTime(time: string): string {
  if (!time) return '-';
  const [h = '00', m = '00'] = time.split(':');
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// true kalau jam selesai booking sudah terlewati
export function isJadwalLewat(tanggal: string, jamSelesai: string): boolean {
  return new Date(`${tanggal}T${jamSelesai.slice(0, 5)}`).getTime() <= Date.now();
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(isoDate: string, days: number): string {
  const dt = parseISODate(isoDate);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function daysBetweenISO(olderISO: string, newerISO: string): number {
  const a = parseISODate(olderISO).getTime();
  const b = parseISODate(newerISO).getTime();
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

export function isWeekendISO(isoDate: string): boolean {
  const day = parseISODate(isoDate).getDay();
  return day === 0 || day === 6;
}

export function countWeekdaysAndWeekends(startISO: string, endISO: string): {
  weekdays: number;
  weekends: number;
} {
  if (!startISO || !endISO || startISO > endISO) {
    return { weekdays: 0, weekends: 0 };
  }
  let weekdays = 0;
  let weekends = 0;
  const cursor = parseISODate(startISO);
  const end = parseISODate(endISO);
  while (cursor <= end) {
    const d = cursor.getDay();
    if (d === 0 || d === 6) weekends += 1;
    else weekdays += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return { weekdays, weekends };
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function calculateDurationHours(jamMulai: string, jamSelesai: string): number {
  const diff = timeToMinutes(jamSelesai) - timeToMinutes(jamMulai);
  return diff > 0 ? diff / 60 : 0;
}

export function calculateBookingTotals(
  hargaPerJam: number,
  jamMulai: string,
  jamSelesai: string,
  addons: BookingAddon[],
  promo: Promo | null | undefined
): {
  durasiJam: number;
  subtotalLapangan: number;
  subtotalFasilitas: number;
  potonganPromo: number;
  totalHarga: number;
} {
  const durasiJam = calculateDurationHours(jamMulai, jamSelesai);
  const subtotalLapangan = Math.round(hargaPerJam * durasiJam);
  const subtotalFasilitas = addons.reduce(
    (sum, item) => sum + Math.round(item.hargaSatuan * item.qty),
    0
  );
  const gross = subtotalLapangan + subtotalFasilitas;
  let potonganPromo = 0;
  if (promo && gross > 0) {
    if (promo.jenis === 'persen') {
      potonganPromo = Math.round(gross * (promo.potongan / 100));
    } else {
      potonganPromo = Math.min(Math.round(promo.potongan), gross);
    }
  }
  const totalHarga = Math.max(0, gross - potonganPromo);
  return {
    durasiJam,
    subtotalLapangan,
    subtotalFasilitas,
    potonganPromo,
    totalHarga,
  };
}

export function getBookingTotal(booking: {
  subtotalLapangan: number;
  subtotalFasilitas: number;
  potonganPromo: number;
}): number {
  return Math.max(
    0,
    booking.subtotalLapangan + booking.subtotalFasilitas - booking.potonganPromo
  );
}

export function sumCompletedRevenue(bookings: Booking[]): number {
  return bookings.reduce(
    (sum, b) => (b.status === 'selesai' ? sum + getBookingTotal(b) : sum),
    0
  );
}

export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatNumberID(value: number, decimals = 0): string {
  return value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function statusLabelBooking(status: BookingStatus): string {
  switch (status) {
    case 'dipesan':
      return 'Dipesan';
    case 'selesai':
      return 'Selesai';
    case 'batal':
      return 'Batal';
    case 'no-show':
      return 'Tidak Hadir';
  }
}

export function statusTextClassBooking(status: BookingStatus): string {
  switch (status) {
    case 'dipesan':
      return 'text-sky-700 font-medium';
    case 'selesai':
      return 'text-emerald-700 font-medium';
    case 'batal':
      return 'text-rose-700 font-medium';
    case 'no-show':
      return 'text-amber-700 font-medium';
  }
}

export function getDefaultSixMonthRange(): { startDate: string; endDate: string } {
  const today = new Date();
  const endDate = toISODate(today);
  const start = new Date(today.getFullYear(), today.getMonth() - 5, 1);
  return { startDate: toISODate(start), endDate };
}
