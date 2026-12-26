# Padelin

Butuh: Node.js 20.19+ (disarankan 22 LTS) dan MySQL/MariaDB (mis. XAMPP).

1. Nyalakan MySQL (XAMPP Control Panel > MySQL > Start).
2. Buka folder ini di VS Code, lalu buka Terminal.
3. `npm install`
4. `npm run db:setup` (cukup sekali; kalau diulang, database kembali ke data awal)
5. `npm run dev`, lalu buka http://localhost:3000 (atau tekan F5 di VS Code)

Login: `admin` / `password123`

Kalau MySQL Anda pakai password atau port lain, ubah file `.env`
(kalau belum ada, salin dari `.env.example`).
