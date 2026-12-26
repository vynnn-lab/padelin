// Import padelin_DB.sql ke MySQL/MariaDB. PERHATIAN: tabel lama akan dibuat ulang.
import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import { dbConfig, dbName, pool } from '../server/db';

if (dbName !== 'padelin') throw new Error('File SQL memakai database "padelin". Jangan ubah DB_NAME.');

const db = await mysql.createConnection({ ...dbConfig, multipleStatements: true });
let delimiter = ';';
let buffer = '';
const flush = async () => {
  if (buffer.replace(/--.*$/gm, '').trim()) await db.query(buffer);
  buffer = '';
};

console.log('Mengimpor database, mohon tunggu...');
for (const line of readFileSync('padelin_DB.sql', 'utf8').split(/\r?\n/)) {
  const change = line.match(/^DELIMITER\s+(\S+)/);
  if (change) {
    await flush();
    delimiter = change[1];
  } else if (delimiter !== ';' && line.trimEnd().endsWith(delimiter)) {
    buffer += line.trimEnd().slice(0, -delimiter.length);
    await flush();
  } else {
    buffer += line + '\n';
  }
}
await flush();
const [rows] = await db.query<mysql.RowDataPacket[]>('SELECT COUNT(*) AS n FROM padelin.booking');
console.log(`Selesai. ${rows[0].n} data booking masuk.`);
await db.end();
await pool.end();
