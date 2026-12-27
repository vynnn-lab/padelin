export type CourtCategory = 'indoor' | 'outdoor';
export type ActiveStatus = 'aktif' | 'nonaktif';
export type PromoType = 'nominal' | 'persen';
export type PaymentMethod = 'tunai' | 'transfer' | 'QRIS' | 'e-wallet';
export type BookingStatus = 'dipesan' | 'selesai' | 'batal' | 'no-show';

export interface Court {
  id: string;
  nama: string;
  kategori: CourtCategory;
  hargaPerJam: number;
  status: ActiveStatus;
  gambar?: string;
}

export interface Customer {
  id: string;
  nama: string;
  telepon: string;
  tanggalDaftar: string; // YYYY-MM-DD
  status: ActiveStatus;
}

export interface Promo {
  id: string;
  kode: string;
  jenis: PromoType;
  potongan: number;
  tanggalMulai: string; // YYYY-MM-DD
  tanggalSelesai: string; // YYYY-MM-DD
  status: ActiveStatus;
}

export interface Facility {
  id: string;
  nama: string;
  harga: number;
  satuan: string;
  stok: number;
  jenis: 'sewa' | 'fnb';
  status: ActiveStatus;
}

export interface AdminUser {
  id: string;
  username: string;
  password: string;
  nama: string;
  status: ActiveStatus;
}

export interface BookingAddon {
  potongStok?: boolean; // stok sudah dipotong (FnB)
  fasilitasId: string;
  qty: number;
  hargaSatuan: number;
}

export interface Booking {
  id: string;
  pelangganId: string;
  lapanganId: string;
  tanggal: string; // YYYY-MM-DD
  jamMulai: string; // HH:mm
  jamSelesai: string; // HH:mm
  promoId: string | null;
  metodeBayar: PaymentMethod;
  status: BookingStatus;
  fasilitasTambahan: BookingAddon[];
  hargaPerJamSnapshot: number;
  subtotalLapangan: number;
  subtotalFasilitas: number;
  potonganPromo: number;
  totalHarga: number;
}

export type PageId =
  | 'dashboard'
  | 'lapangan'
  | 'pelanggan'
  | 'promo'
  | 'fasilitas'
  | 'booking'
  | 'pengguna'
  | 'lap-1'
  | 'lap-2'
  | 'lap-3'
  | 'lap-4'
  | 'lap-5'
  | 'lap-6'
  | 'lap-7'
  | 'lap-8'
  | 'lap-9'
  | 'lap-10';
