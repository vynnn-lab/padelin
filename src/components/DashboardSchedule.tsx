import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Booking, Court, Customer } from '../types';
import { addDaysISO, formatDateID, getTodayISO, isJadwalLewat } from '../utils/format';

export interface SlotBooking {
  lapanganId: string;
  tanggal: string;
  jamMulai: string;
}

interface Props {
  courts: Court[];
  customers: Customer[];
  bookings: Booking[];
  onSelectSlot: (slot: SlotBooking) => void;
  onManage: () => void;
  onSelectBooking: (id: string) => void;
}

const jam = (h: number) => `${String(h).padStart(2, '0')}:00`;
const label = (waktu: string) => waktu.replace(':', '.');
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7); // 07.00 - 23.00

export function DashboardSchedule({ courts, customers, bookings, onSelectSlot, onManage, onSelectBooking }: Props) {
  const [tanggal, setTanggal] = useState(getTodayISO());
  const names = new Map(customers.map((c) => [c.id, c.nama]));
  // Batal dan tidak hadir tidak menempati slot
  const harian = bookings.filter(
    (b) => b.tanggal === tanggal && (b.status === 'dipesan' || b.status === 'selesai')
  );
  const navClass = 'h-9 w-9 inline-flex items-center justify-center border border-slate-300 rounded-md hover:bg-slate-50';

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Jadwal Lapangan ({formatDateID(tanggal)})</h2>
          <p className="mt-0.5 text-xs text-slate-500">Klik kotak kosong untuk membuat booking.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Hari sebelumnya" className={navClass}
            onClick={() => setTanggal(addDaysISO(tanggal, -1))}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="date"
            aria-label="Tanggal jadwal"
            value={tanggal}
            onChange={(e) => e.target.value && setTanggal(e.target.value)}
            className="h-9 px-3 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
          />
          <button type="button" aria-label="Hari berikutnya" className={navClass}
            onClick={() => setTanggal(addDaysISO(tanggal, 1))}>
            <ChevronRight className="w-4 h-4" />
          </button>
          <button type="button" onClick={onManage}
            className="inline-flex items-center gap-1 text-xs font-semibold text-padel-700 hover:text-padel-900 whitespace-nowrap">
            Kelola Booking
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm table-fixed min-w-[640px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3 text-left w-36">Jam</th>
              {courts.map((c) => (
                <th key={c.id} className="px-2 py-3 text-left">{c.nama}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HOURS.map((h) => (
              <tr key={h} className="border-b border-slate-100 h-10">
                <td className="px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">{label(jam(h))} – {label(jam(h + 1))}</td>
                {courts.map((c) => {
                  const b = harian.find(
                    (x) => x.lapanganId === c.id && x.jamMulai <= jam(h) && x.jamSelesai > jam(h)
                  );
                  if (b) {
                    // Booking lebih dari 1 jam digabung jadi satu kotak
                    if (h > HOURS[0] && b.jamMulai < jam(h)) return null;
                    const durasi = Number(b.jamSelesai.slice(0, 2)) - h;
                    return (
                      <td key={c.id} rowSpan={durasi} className="p-1 align-top h-px">
                        <button
                          type="button"
                          onClick={() => onSelectBooking(b.id)}
                          title="Lihat detail booking"
                          className={`block w-full h-full min-h-8 text-left rounded-md px-2 py-1.5 text-xs border cursor-pointer hover:shadow-md ${
                          b.status === 'selesai'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-sky-50 border-sky-200 text-sky-800'
                        }`}>
                          <p className="font-semibold truncate">{names.get(b.pelangganId) ?? '-'}</p>
                          <p className="font-mono tabular-nums truncate">{label(b.jamMulai)} – {label(b.jamSelesai)}</p>
                        </button>
                      </td>
                    );
                  }
                  const bisaDipesan = c.status === 'aktif' && !isJadwalLewat(tanggal, jam(h + 1));
                  return (
                    <td key={c.id} className="p-1">
                      {bisaDipesan && (
                        <button
                          type="button"
                          aria-label={`Booking ${c.nama} jam ${jam(h)}`}
                          onClick={() => onSelectSlot({ lapanganId: c.id, tanggal, jamMulai: jam(h) })}
                          className="w-full h-8 rounded-md border border-dashed border-slate-200 text-slate-300 hover:border-padel-700 hover:text-padel-700"
                        >
                          +
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
