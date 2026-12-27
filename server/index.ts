import express from 'express';
import { createServer } from 'vite';
import { api } from './api';
import { dbName, pool } from './db';
import { migrate } from './migrate';

try {
  await pool.query('SELECT 1 FROM booking LIMIT 1');
  await migrate();
} catch (err) {
  console.error(`\nGagal terhubung ke database "${dbName}": ${(err as Error).message || (err as any).code}`);
  console.error('Pastikan MySQL menyala, cek file .env, lalu jalankan: npm run db:setup\n');
  process.exit(1);
}

const app = express();
app.use('/api', api);
const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
app.use(vite.middlewares);

const port = Number(process.env.PORT || 3000);
app.listen(port, '127.0.0.1', () => console.log(`\nPadelin jalan di http://padelin.local:${port}\n`));
