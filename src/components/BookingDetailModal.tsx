import { Booking, Court, Customer, Facility, Promo } from '../types';
import { formatDateID, formatRupiah, formatTime, statusLabelBooking } from '../utils/format';
import { Modal } from './ui/Modal';

interface Props {
  booking: Booking | undefined;
  courts: Court[];
  customers: Customer[];
  promos: Promo[];
  facilities: Facility[];
  onClose: () => void;
  onEdit: (id: string) => void;
}

export function BookingDetailModal({ booking, courts, customers, promos, facilities, onClose, onEdit }: Props) {
  if (!booking) return null;
  const customer = customers.find((c) => c.id === booking.pelangganId);
  const rows: Array<[string, string]> = [
    ['Pelanggan', customer?.nama ?? '-'],
    ['Telepon', customer?.telepon ?? '-'],
    ['Lapangan', courts.find((c) => c.id === booking.lapanganId)?.nama ?? '-'],
    ['Tanggal', formatDateID(booking.tanggal)],
    ['Jam', `${formatTime(booking.jamMulai)} - ${formatTime(booking.jamSelesai)}`],
    ['Status', statusLabelBooking(booking.status)],
    ['Metode Bayar', booking.metodeBayar],
    ['Promo', promos.find((p) => p.id === booking.promoId)?.kode ?? '-'],
    [
      'Fasilitas & FnB',
      booking.fasilitasTambahan
        .map((a) => `${facilities.find((f) => f.id === a.fasilitasId)?.nama ?? '-'} × ${a.qty}`)
        .join(', ') || '-',
    ],
    ['Total Harga', formatRupiah(booking.totalHarga)],
  ];

  return (
    <Modal open title={`Detail Booking (${booking.id})`} onClose={onClose}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
        {rows.map(([nama, nilai]) => (
          <div key={nama} className="contents">
            <dt className="text-slate-500">{nama}</dt>
            <dd className="text-slate-900">{nilai}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
        >
          Tutup
        </button>
        {booking.status === 'dipesan' && (
          <button
            type="button"
            onClick={() => onEdit(booking.id)}
            className="px-4 py-2 text-sm font-medium text-white bg-padel-700 rounded-md hover:bg-padel-800"
          >
            Ubah
          </button>
        )}
      </div>
    </Modal>
  );
}
