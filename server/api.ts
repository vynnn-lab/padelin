import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import express, { NextFunction, Request, Response } from 'express';
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from './db';
import { reports } from './reports';
import { calculateBookingTotals, isJadwalLewat } from '../src/utils/format';
import type { Promo } from '../src/types';

export const api = express.Router();
api.use(express.json({ limit: '10mb' }));

const sessions = new Map<string, number>(); // token -> id pengguna

class AppError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

// ID database (angka) <-> ID tampilan (mis. BKG-0001)
const code = (prefix: string, pad: number, id: number) => `${prefix}-${String(id).padStart(pad, '0')}`;
const lap = (id: number) => code('LAP', 2, id);
const plg = (id: number) => code('PLG', 3, id);
const prm = (id: number) => code('PRM', 2, id);
const fas = (id: number) => code('FAS', 2, id);
const usr = (id: number) => code('USR', 2, id);
const bkg = (id: number) => code('BKG', 4, id);
const num = (value: unknown) => Number(String(value).split('-').pop());

const rows = async (sql: string, params: unknown[] = []) =>
  (await pool.query<RowDataPacket[]>(sql, params))[0];

const toPromo = (p: RowDataPacket): Promo => ({
  id: prm(p.id), kode: p.kode, jenis: p.jenis, potongan: p.potongan,
  tanggalMulai: p.tgl_mulai, tanggalSelesai: p.tgl_selesai, status: p.status,
});
const toUser = (u: RowDataPacket) => ({
  id: usr(u.id), username: u.username, password: '', nama: u.nama, status: u.status,
});

api.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const [u] = await rows('SELECT * FROM pengguna WHERE username = ?', [username]);
  if (!u || !(await bcrypt.compare(String(password), u.password_hash))) {
    throw new AppError('Username atau password salah.', 401);
  }
  if (u.status !== 'aktif') throw new AppError('Akun pengguna ini sedang nonaktif.', 403);
  const token = randomBytes(24).toString('hex');
  sessions.set(token, u.id);
  res.json({ token, user: toUser(u) });
});

api.use(async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '') ?? '';
  const id = sessions.get(token);
  const [u] = id ? await rows('SELECT status FROM pengguna WHERE id = ?', [id]) : [];
  if (u?.status !== 'aktif') throw new AppError('Sesi berakhir, silakan muat ulang halaman dan login lagi.', 401);
  res.locals.userId = id;
  res.locals.token = token;
  next();
});

api.post('/logout', (_req, res) => {
  sessions.delete(res.locals.token);
  res.json({});
});

// Promo yang sudah lewat tanggal selesainya otomatis jadi nonaktif
const nonaktifkanPromoLewat = () =>
  pool.query("UPDATE promo SET status = 'nonaktif' WHERE status = 'aktif' AND tgl_selesai < CURDATE()");

api.get('/data', async (_req, res) => {
  await nonaktifkanPromoLewat();
  // Booking yang jam selesainya sudah lewat otomatis jadi selesai
  await pool.query(
    "UPDATE booking SET status = 'selesai' WHERE status = 'dipesan' AND TIMESTAMP(tanggal, jam_selesai) <= NOW()"
  );
  const [courts, customers, promos, facilities, users, bookings, addons] = await Promise.all([
    rows('SELECT * FROM lapangan ORDER BY id'),
    rows('SELECT * FROM pelanggan ORDER BY id'),
    rows('SELECT * FROM promo ORDER BY id'),
    rows('SELECT * FROM fasilitas ORDER BY id'),
    rows('SELECT * FROM pengguna ORDER BY id'),
    rows(`SELECT b.*, p.metode FROM booking b LEFT JOIN pembayaran p ON p.booking_id = b.id
          ORDER BY b.tanggal DESC, b.jam_mulai DESC`),
    rows('SELECT * FROM booking_fasilitas'),
  ]);

  const addonMap = new Map<number, unknown[]>();
  for (const a of addons) {
    if (!addonMap.has(a.booking_id)) addonMap.set(a.booking_id, []);
    addonMap.get(a.booking_id)!.push({ fasilitasId: fas(a.fasilitas_id), qty: a.qty, hargaSatuan: a.harga_saat_booking, potongStok: Boolean(a.potong_stok) });
  }

  res.json({
    courts: courts.map((c) => ({
      id: lap(c.id), nama: c.nama, kategori: c.kategori, hargaPerJam: c.harga_per_jam,
      status: c.status, gambar: c.gambar ?? undefined,
    })),
    customers: customers.map((c) => ({
      id: plg(c.id), nama: c.nama, telepon: c.telepon, tanggalDaftar: c.tgl_daftar, status: c.status,
    })),
    promos: promos.map(toPromo),
    facilities: facilities.map((f) => ({
      id: fas(f.id), nama: f.nama, harga: f.harga, satuan: f.satuan, stok: f.stok, status: f.status, jenis: f.jenis,
    })),
    users: users.map(toUser),
    bookings: bookings.map((b) => ({
      id: bkg(b.id),
      pelangganId: plg(b.pelanggan_id),
      lapanganId: lap(b.lapangan_id),
      promoId: b.promo_id ? prm(b.promo_id) : null,
      tanggal: b.tanggal,
      jamMulai: b.jam_mulai.slice(0, 5),
      jamSelesai: b.jam_selesai.slice(0, 5),
      metodeBayar: b.metode ?? 'tunai',
      status: b.status === 'tidak_hadir' ? 'no-show' : b.status,
      fasilitasTambahan: addonMap.get(b.id) ?? [],
      hargaPerJamSnapshot: b.harga_per_jam_snapshot,
      subtotalLapangan: b.subtotal_lapangan,
      subtotalFasilitas: b.subtotal_fasilitas,
      potonganPromo: b.potongan,
      totalHarga: b.total_harga,
    })),
  });
});

// Query SQL laporan ada di server/reports.ts
api.use('/laporan', reports);

/* ---------- CRUD data master ---------- */

// Gambar yang diunggah disimpan sebagai file, database hanya menyimpan alamatnya
function saveImage(value?: string) {
  if (!value) return null;
  const match = value.match(/^data:image\/(png|jpeg|gif|webp);base64,(.+)$/);
  if (!match) {
    if (value.length > 255 || value.startsWith('data:')) {
      throw new AppError('Gunakan gambar PNG/JPG/GIF/WEBP atau URL maksimal 255 karakter.');
    }
    return value;
  }
  const name = `${randomBytes(8).toString('hex')}.${match[1]}`;
  mkdirSync('public/uploads', { recursive: true });
  writeFileSync(`public/uploads/${name}`, Buffer.from(match[2], 'base64'));
  return `/uploads/${name}`;
}

type Body = Record<string, any>;
const tables: Record<string, { table: string; map: (b: Body) => Body | Promise<Body> }> = {
  lapangan: {
    table: 'lapangan',
    map: (b) => ({ nama: b.nama, kategori: b.kategori, harga_per_jam: b.hargaPerJam, status: b.status, gambar: saveImage(b.gambar) }),
  },
  pelanggan: {
    table: 'pelanggan',
    map: (b) => ({ nama: b.nama, telepon: b.telepon, tgl_daftar: b.tanggalDaftar, status: b.status }),
  },
  promo: {
    table: 'promo',
    map: (b) => ({ kode: b.kode, jenis: b.jenis, potongan: b.potongan, tgl_mulai: b.tanggalMulai, tgl_selesai: b.tanggalSelesai, status: b.status }),
  },
  fasilitas: {
    table: 'fasilitas',
    map: (b) => ({ nama: b.nama, harga: b.harga, satuan: b.satuan, stok: b.stok, status: b.status, jenis: b.jenis }),
  },
  pengguna: {
    table: 'pengguna',
    map: async (b) => ({
      username: b.username, nama: b.nama, status: b.status,
      ...(b.password ? { password_hash: await bcrypt.hash(b.password, 10) } : {}),
    }),
  },
};

for (const [path, { table, map }] of Object.entries(tables)) {
  api.post(`/${path}`, async (req, res) => {
    await pool.query(`INSERT INTO ${table} SET ?`, [await map(req.body)]);
    res.json({});
  });
  api.put(`/${path}/:id`, async (req, res) => {
    const id = num(req.params.id);
    if (table === 'pengguna' && id === res.locals.userId && req.body.status !== 'aktif') {
      throw new AppError('Akun yang sedang dipakai tidak bisa dinonaktifkan.');
    }
    await pool.query(`UPDATE ${table} SET ? WHERE id = ?`, [await map(req.body), id]);
    res.json({});
  });
}

/* ---------- Booking (booking + booking_fasilitas + pembayaran) ---------- */

async function transaction(work: (db: PoolConnection) => Promise<void>) {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    await work(db);
    await db.commit();
  } catch (err) {
    await db.rollback();
    throw err;
  } finally {
    db.release();
  }
}

// Total dihitung di server; harga lama dipertahankan saat booking diubah
async function saveBooking(body: Body, editId: number | null) {
  await nonaktifkanPromoLewat();
  await transaction(async (db) => {
    const get = async (sql: string, params: unknown[]) => (await db.query<RowDataPacket[]>(sql, params))[0];
    const lapanganId = num(body.lapanganId);
    const [old] = editId ? await get('SELECT * FROM booking WHERE id = ? FOR UPDATE', [editId]) : [];
    if (editId && !old) throw new AppError('Booking tidak ditemukan.', 404);
    if (old && old.status !== 'dipesan') {
      throw new AppError('Booking yang sudah selesai, batal, atau tidak hadir tidak bisa diubah.');
    }
    const [h1, m1] = body.jamMulai.split(':').map(Number);
    const [h2, m2] = body.jamSelesai.split(':').map(Number);
    if (h2 * 60 + m2 - (h1 * 60 + m1) < 60) throw new AppError('Durasi booking minimal 1 jam.');
    const jadwalBerubah =
      !old || old.tanggal !== body.tanggal ||
      old.jam_mulai.slice(0, 5) !== body.jamMulai || old.jam_selesai.slice(0, 5) !== body.jamSelesai;
    if (body.status === 'dipesan' && jadwalBerubah && isJadwalLewat(body.tanggal, body.jamSelesai)) {
      throw new AppError('Jadwal sudah lewat, tidak bisa disimpan sebagai Dipesan.');
    }
    if (m1 !== 0 || m2 !== 0) throw new AppError('Booking hanya bisa per jam.');
    // Data nonaktif tidak boleh dipilih untuk booking baru
    const checkActive = async (table: string, id: number, oldId?: number) => {
      const [row] = await get(`SELECT status FROM ${table} WHERE id = ?`, [id]);
      if (row?.status === 'nonaktif' && id !== oldId) throw new AppError(`Data ${table} tersebut sudah nonaktif.`);
    };
    await checkActive('pelanggan', num(body.pelangganId), old?.pelanggan_id);
    await checkActive('lapangan', lapanganId, old?.lapangan_id);
    if (body.promoId) await checkActive('promo', num(body.promoId), old?.promo_id);
    const [court] = await get('SELECT harga_per_jam FROM lapangan WHERE id = ?', [lapanganId]);
    if (!court) throw new AppError('Lapangan tidak ditemukan.');
    const harga = old?.lapangan_id === lapanganId ? old.harga_per_jam_snapshot : court.harga_per_jam;

    const oldAddons = editId ? await get('SELECT * FROM booking_fasilitas WHERE booking_id = ?', [editId]) : [];
    // Batal dan tidak hadir tidak memakai fasilitas
    const dipakai = body.status === 'dipesan' || body.status === 'selesai';
    // Kembalikan dulu stok FnB yang pernah dipotong oleh booking ini
    for (const a of oldAddons) {
      if (a.potong_stok) await db.query('UPDATE fasilitas SET stok = stok + ? WHERE id = ?', [a.qty, a.fasilitas_id]);
    }
    const addons = [];
    for (const item of body.fasilitasTambahan ?? []) {
      const fasId = num(item.fasilitasId);
      // FOR UPDATE: dua admin tidak bisa mengambil stok yang sama bersamaan
      const [facility] = await get('SELECT nama, harga, stok, status, jenis FROM fasilitas WHERE id = ? FOR UPDATE', [fasId]);
      if (!facility) throw new AppError('Fasilitas tidak ditemukan.');
      const kept = oldAddons.find((a) => a.fasilitas_id === fasId);
      if (facility.status === 'nonaktif' && !kept) throw new AppError(`${facility.nama} sudah nonaktif.`);
      const qty = Number(item.qty);
      if (dipakai && facility.jenis === 'fnb' && qty > facility.stok) {
        throw new AppError(`Stok ${facility.nama} hanya ${facility.stok}.`);
      }
      if (dipakai && facility.jenis === 'sewa') {
        // Barang sewa: hitung yang sedang dipakai booking lain, per jam
        const terpakai = await get(
          `SELECT b.jam_mulai, b.jam_selesai, bf.qty
             FROM booking b
             JOIN booking_fasilitas bf ON bf.booking_id = b.id
            WHERE bf.fasilitas_id = ? AND b.tanggal = ? AND b.status IN ('dipesan', 'selesai')
              AND b.id <> ? AND b.jam_mulai < ? AND b.jam_selesai > ?`,
          [fasId, body.tanggal, editId ?? 0, body.jamSelesai, body.jamMulai]
        );
        for (let h = h1; h < h2; h++) {
          const jam = `${String(h).padStart(2, '0')}:00:00`;
          const dipinjam = terpakai
            .filter((t) => t.jam_mulai <= jam && t.jam_selesai > jam)
            .reduce((sum, t) => sum + t.qty, 0);
          if (qty + dipinjam > facility.stok) {
            throw new AppError(
              `Stok ${facility.nama} pada jam ${jam.slice(0, 5)} tinggal ${Math.max(0, facility.stok - dipinjam)}.`
            );
          }
        }
      }
      const potongStok = dipakai && facility.jenis === 'fnb';
      addons.push({ fasilitasId: String(fasId), qty, potongStok, hargaSatuan: kept?.harga_saat_booking ?? facility.harga });
    }

    const [promo] = body.promoId ? await get('SELECT * FROM promo WHERE id = ?', [num(body.promoId)]) : [];
    const totals = calculateBookingTotals(harga, body.jamMulai, body.jamSelesai, addons, promo ? toPromo(promo) : null);

    const data = {
      pelanggan_id: num(body.pelangganId),
      lapangan_id: lapanganId,
      promo_id: promo?.id ?? null,
      tanggal: body.tanggal,
      jam_mulai: body.jamMulai,
      jam_selesai: body.jamSelesai,
      status: body.status === 'no-show' ? 'tidak_hadir' : body.status,
      harga_per_jam_snapshot: harga,
      subtotal_lapangan: totals.subtotalLapangan,
      subtotal_fasilitas: totals.subtotalFasilitas,
      potongan: totals.potonganPromo,
      total_harga: totals.totalHarga,
    };

    let id = editId;
    if (id) {
      await db.query('UPDATE booking SET ? WHERE id = ?', [data, id]);
      await db.query('DELETE FROM booking_fasilitas WHERE booking_id = ?', [id]);
    } else {
      const [result] = await db.query<ResultSetHeader>('INSERT INTO booking SET ?', [data]);
      id = result.insertId;
    }
    for (const a of addons) {
      await db.query(
        `INSERT INTO booking_fasilitas (booking_id, fasilitas_id, qty, harga_saat_booking, potong_stok)
         VALUES (?, ?, ?, ?, ?)`,
        [id, a.fasilitasId, a.qty, a.hargaSatuan, a.potongStok]
      );
      if (a.potongStok) await db.query('UPDATE fasilitas SET stok = stok - ? WHERE id = ?', [a.qty, a.fasilitasId]);
    }
    await db.query(
      `INSERT INTO pembayaran (booking_id, metode, jumlah, tgl_bayar) VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE metode = VALUES(metode), jumlah = VALUES(jumlah)`,
      [id, body.metodeBayar, totals.totalHarga]
    );
  });
}

api.post('/booking', async (req, res) => {
  await saveBooking(req.body, null);
  res.json({});
});
api.put('/booking/:id', async (req, res) => {
  await saveBooking(req.body, num(req.params.id));
  res.json({});
});
api.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const messages: Record<string, string> = {
    ER_DUP_ENTRY: 'Data yang sama sudah ada (nama, kode, telepon, atau username).',
    ER_ROW_IS_REFERENCED_2: 'Data tidak dapat dihapus karena sudah dipakai.',
  };
  if (!(err instanceof AppError)) console.error(err);
  const message =
    err instanceof AppError || err.sqlState === '45000' // 45000 = trigger jadwal bentrok
      ? err.message
      : messages[err.code] ?? 'Terjadi kesalahan pada server. Cek terminal VS Code.';
  res.status(err.status || 400).json({ error: message });
});
