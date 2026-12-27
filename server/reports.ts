// Query SQL untuk 10 laporan
import express, { Request } from 'express';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from './db';
import { countWeekdaysAndWeekends } from '../src/utils/format';

export const reports = express.Router();

const rows = async (sql: string, params: unknown[] = []) =>
  (await pool.query<RowDataPacket[]>(sql, params))[0];

const text = (req: Request, key: string) => String(req.query[key] ?? '');
const idNum = (value: string) => Number(value.split('-').pop()); // PRM-01 -> 1
const minimum = (value: string) => Math.max(0, Number(value) || 0);

// Filter tanggal: kalau dikosongkan, tidak ikut menyaring
const PERIODE = `(? = '' OR b.tanggal >= ?) AND (? = '' OR b.tanggal <= ?)`;
const periode = (req: Request) => {
  const start = text(req, 'startDate');
  const end = text(req, 'endDate');
  return [start, start, end, end];
};

/* LAPORAN 1: Lapangan Paling Banyak Disewa */
reports.get('/1', async (req, res) => {
  const kategori = text(req, 'kategori');
  const status = text(req, 'status').replace('no-show', 'tidak_hadir');
  res.json(await rows(
    `SELECT l.id, l.nama AS lapangan, l.kategori,
            COUNT(*) AS jumlahBooking,
            FLOOR(SUM(TIME_TO_SEC(b.jam_selesai) - TIME_TO_SEC(b.jam_mulai)) / 3600E0 * 10 + 0.5) / 10 AS totalJam
       FROM booking b
       JOIN lapangan l ON l.id = b.lapangan_id
      WHERE ${PERIODE}
        AND (? = 'semua' OR l.kategori = ?)
        AND (? = 'semua' OR b.status = ?)
      GROUP BY l.id, l.nama, l.kategori
      ORDER BY jumlahBooking DESC, totalJam DESC, l.id`,
    [...periode(req), kategori, kategori, status, status]
  ));
});

/* LAPORAN 2: Pelanggan dengan Booking Terbanyak */
reports.get('/2', async (req, res) => {
  res.json(await rows(
    `SELECT p.id, p.nama AS pelanggan,
            COUNT(*) AS jumlahBooking,
            CAST(SUM(b.total_harga) AS SIGNED) AS totalBelanja
       FROM booking b
       JOIN pelanggan p ON p.id = b.pelanggan_id
      WHERE b.status = 'selesai' AND ${PERIODE}
      GROUP BY p.id, p.nama
     HAVING COUNT(*) >= ?
      ORDER BY jumlahBooking DESC, totalBelanja DESC,
               MAX(TIMESTAMP(b.tanggal, b.jam_mulai)) DESC, p.id`,
    [...periode(req), minimum(text(req, 'minBooking'))]
  ));
});

/* LAPORAN 3: Pendapatan per Bulan */
reports.get('/3', async (req, res) => {
  const metode = text(req, 'metodeBayar');
  res.json(await rows(
    `SELECT MONTH(b.tanggal) - 1 AS monthIdx,
            CAST(SUM(b.subtotal_lapangan) AS SIGNED) AS sewaLapangan,
            CAST(SUM(b.subtotal_fasilitas) AS SIGNED) AS fasilitasTambahan,
            CAST(SUM(b.potongan) AS SIGNED) AS potonganPromo,
            CAST(SUM(b.total_harga) AS SIGNED) AS totalPendapatan
       FROM booking b
       LEFT JOIN pembayaran pb ON pb.booking_id = b.id
      WHERE b.status = 'selesai'
        AND YEAR(b.tanggal) = ?
        AND MONTH(b.tanggal) BETWEEN ? AND ?
        AND (? = 'semua' OR COALESCE(pb.metode, 'tunai') = ?)
      GROUP BY MONTH(b.tanggal)
      ORDER BY MONTH(b.tanggal)`,
    [text(req, 'tahun'), text(req, 'bulanAwal'), text(req, 'bulanAkhir'), metode, metode]
  ));
});

/* LAPORAN 4: Fasilitas Tambahan Paling Sering Disewa */
reports.get('/4', async (req, res) => {
  const fasilitas = text(req, 'fasilitasId');
  const kategori = text(req, 'kategori');
  res.json(await rows(
    `SELECT f.id, f.nama AS fasilitas,
            CAST(SUM(bf.qty) AS SIGNED) AS totalQty,
            COUNT(DISTINCT b.id) AS jumlahBooking,
            CAST(SUM(bf.qty * bf.harga_saat_booking) AS SIGNED) AS pendapatan
       FROM booking_fasilitas bf
       JOIN booking b ON b.id = bf.booking_id
       JOIN fasilitas f ON f.id = bf.fasilitas_id
       JOIN lapangan l ON l.id = b.lapangan_id
      WHERE b.status = 'selesai' AND ${PERIODE}
        AND (? = 'semua' OR l.kategori = ?)
        AND (? = 'semua' OR f.id = ?)
      GROUP BY f.id, f.nama
      ORDER BY totalQty DESC, MAX(TIMESTAMP(b.tanggal, b.jam_mulai)) DESC, f.id`,
    [...periode(req), kategori, kategori, fasilitas, idNum(fasilitas) || 0]
  ));
});

/* LAPORAN 5: Jam Tersibuk */
reports.get('/5', async (req, res) => {
  const kategori = text(req, 'kategori');
  res.json(await rows(
    `SELECT CONCAT(LPAD(HOUR(b.jam_mulai), 2, '0'), ':00') AS jamMulai,
            COUNT(*) AS jumlahBooking
       FROM booking b
       JOIN lapangan l ON l.id = b.lapangan_id
      WHERE b.status IN ('selesai', 'dipesan') AND ${PERIODE}
        AND (? = 'semua' OR l.kategori = ?)
      GROUP BY jamMulai
      ORDER BY jamMulai`,
    [...periode(req), kategori, kategori]
  ));
});

/* LAPORAN 6: Tingkat Pembatalan dan Ketidakhadiran per Lapangan */
reports.get('/6', async (req, res) => {
  const kategori = text(req, 'kategori');
  res.json(await rows(
    `SELECT l.id, l.nama AS lapangan,
            COUNT(*) AS totalBooking,
            CAST(SUM(b.status = 'batal') AS SIGNED) AS batal,
            CAST(SUM(b.status = 'tidak_hadir') AS SIGNED) AS noShow,
            FLOOR(SUM(b.status = 'batal') / (COUNT(*) * 1E0) * 1000 + 0.5) / 10 AS persenBatal,
            FLOOR(SUM(b.status = 'tidak_hadir') / (COUNT(*) * 1E0) * 1000 + 0.5) / 10 AS persenNoShow
       FROM booking b
       JOIN lapangan l ON l.id = b.lapangan_id
      WHERE b.status <> 'dipesan' AND ${PERIODE}
        AND (? = 'semua' OR l.kategori = ?)
      GROUP BY l.id, l.nama
      ORDER BY FLOOR(SUM(b.status = 'batal') / (COUNT(*) * 1E0) * 1000 + 0.5) / 10
             + FLOOR(SUM(b.status = 'tidak_hadir') / (COUNT(*) * 1E0) * 1000 + 0.5) / 10 DESC, l.id`,
    [...periode(req), kategori, kategori]
  ));
});

/* LAPORAN 7: Pelanggan Tidak Aktif */
reports.get('/7', async (req, res) => {
  const today = text(req, 'today');
  res.json(await rows(
    `SELECT p.id, p.nama AS pelanggan, p.telepon,
            MAX(b.tanggal) AS bookingTerakhir,
            GREATEST(0, DATEDIFF(?, COALESCE(MAX(b.tanggal), p.tgl_daftar))) AS hariSejak
       FROM pelanggan p
       LEFT JOIN booking b ON b.pelanggan_id = p.id AND b.status NOT IN ('batal', 'tidak_hadir')
      GROUP BY p.id, p.nama, p.telepon, p.tgl_daftar
     HAVING hariSejak >= ?
      ORDER BY hariSejak DESC, p.id`,
    [today, minimum(text(req, 'hariTidakAktif'))]
  ));
});

/* LAPORAN 8: Pelanggan dengan Total Belanja di Atas Rata-rata */
reports.get('/8', async (req, res) => {
  const belanja = `
    SELECT p.id, p.nama AS pelanggan,
           COUNT(*) AS jumlahBooking,
           CAST(SUM(b.total_harga) AS SIGNED) AS totalBelanja,
           MAX(TIMESTAMP(b.tanggal, b.jam_mulai)) AS terakhir
      FROM booking b
      JOIN pelanggan p ON p.id = b.pelanggan_id
     WHERE b.status = 'selesai' AND ${PERIODE}
     GROUP BY p.id, p.nama`;
  const [avg] = await rows(
    `SELECT COALESCE(FLOOR(AVG(totalBelanja * 1E0) + 0.5), 0) AS avgSpend
       FROM (${belanja}) AS t`,
    periode(req)
  );
  const above = await rows(
    `WITH belanja AS (${belanja}),
          rata AS (SELECT SUM(totalBelanja) / (COUNT(*) * 1E0) AS nilai FROM belanja)
     SELECT id, pelanggan, jumlahBooking, totalBelanja,
            FLOOR(nilai + 0.5) AS rataRata,
            FLOOR(totalBelanja - nilai + 0.5) AS selisih
       FROM belanja CROSS JOIN rata
      WHERE totalBelanja > nilai
      ORDER BY totalBelanja DESC, terakhir DESC, id`,
    periode(req)
  );
  res.json({ rows: above, avgSpend: avg.avgSpend });
});

/* LAPORAN 9: Efektivitas Promo (promo yang tidak dipakai tetap tampil) */
reports.get('/9', async (req, res) => {
  const promo = text(req, 'promoId');
  res.json(await rows(
    `SELECT pr.id, pr.kode AS kodePromo,
            COUNT(b.id) AS jumlahPemakaian,
            CAST(COALESCE(SUM(b.potongan), 0) AS SIGNED) AS totalPotongan,
            CAST(COALESCE(SUM(b.total_harga), 0) AS SIGNED) AS omzet
       FROM promo pr
       LEFT JOIN booking b ON b.promo_id = pr.id AND b.status = 'selesai' AND ${PERIODE}
      WHERE (? = 'semua' OR pr.id = ?)
      GROUP BY pr.id, pr.kode
      ORDER BY jumlahPemakaian DESC, omzet DESC, pr.id`,
    [...periode(req), promo, idNum(promo) || 0]
  ));
});

/* LAPORAN 10: Hari Kerja vs Akhir Pekan (DAYOFWEEK: 1 = Minggu, 7 = Sabtu) */
reports.get('/10', async (req, res) => {
  const kategori = text(req, 'kategori');
  const { weekdays, weekends } = countWeekdaysAndWeekends(text(req, 'startDate'), text(req, 'endDate'));
  res.json(await rows(
    `SELECT l.id, l.nama AS lapangan, l.kategori,
            CAST(SUM(DAYOFWEEK(b.tanggal) IN (1, 7)) AS SIGNED) AS bookingAkhirPekan,
            CAST(SUM(DAYOFWEEK(b.tanggal) NOT IN (1, 7)) AS SIGNED) AS bookingHariKerja,
            COALESCE(FLOOR(SUM(DAYOFWEEK(b.tanggal) IN (1, 7)) / NULLIF(?, 0) * 100E0 + 0.5) / 100, 0) AS rataAkhirPekan,
            COALESCE(FLOOR(SUM(DAYOFWEEK(b.tanggal) NOT IN (1, 7)) / NULLIF(?, 0) * 100E0 + 0.5) / 100, 0) AS rataHariKerja,
            CAST(SUM(IF(DAYOFWEEK(b.tanggal) IN (1, 7), b.total_harga, 0)) AS SIGNED) AS pendapatanAkhirPekan,
            CAST(SUM(IF(DAYOFWEEK(b.tanggal) NOT IN (1, 7), b.total_harga, 0)) AS SIGNED) AS pendapatanHariKerja
       FROM booking b
       JOIN lapangan l ON l.id = b.lapangan_id
      WHERE b.status = 'selesai' AND ${PERIODE}
        AND (? = 'semua' OR l.kategori = ?)
      GROUP BY l.id, l.nama, l.kategori
      ORDER BY l.id`,
    [weekends, weekdays, ...periode(req), kategori, kategori]
  ));
});
