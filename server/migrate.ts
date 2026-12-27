// Menambah kolom baru ke database yang sudah ada, tanpa menghapus data
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from './db';

async function tambahKolom(tabel: string, kolom: string, definisi: string, sesudahDibuat?: string) {
  const [ada] = await pool.query<RowDataPacket[]>(
    `SELECT 1 FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [tabel, kolom]
  );
  if (ada.length) return;
  await pool.query(`ALTER TABLE ${tabel} ADD COLUMN ${kolom} ${definisi}`);
  if (sesudahDibuat) await pool.query(sesudahDibuat);
}

export async function migrate() {
  // 'sewa' = barang kembali setelah dipakai, 'fnb' = habis pakai
  await tambahKolom('fasilitas', 'jenis', "ENUM('sewa','fnb') NOT NULL DEFAULT 'sewa'",
    "UPDATE fasilitas SET jenis = 'fnb' WHERE satuan = 'botol'");
  // Menandai baris yang stoknya sudah dipotong, supaya bisa dikembalikan dengan tepat
  await tambahKolom('booking_fasilitas', 'potong_stok', 'TINYINT(1) NOT NULL DEFAULT 0');
}
