import { FormEvent, useMemo, useState } from 'react';
import { ActiveStatus, AdminUser } from '../../types';
import { Pagination } from '../ui/Pagination';
import { Modal } from '../ui/Modal';
import { CrudHeader } from './CrudHeader';

interface PenggunaPageProps {
  users: AdminUser[];
  currentUserId: string;
  onSave: (user: AdminUser, isEdit: boolean) => void;
}

const PAGE_SIZE = 10;

export function PenggunaPage({
  users,
  currentUserId,
  onSave,
}: PenggunaPageProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [nama, setNama] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<ActiveStatus>('aktif');
  const [formError, setFormError] = useState('');


  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.nama.toLowerCase().includes(q) ||
        u.status.toLowerCase().includes(q)
    );
  }, [users, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  // Yang nonaktif ditaruh paling bawah
  const sorted = [...filtered].sort(
    (a, b) => Number(a.status === 'nonaktif') - Number(b.status === 'nonaktif')
  );
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openAdd = () => {
    setEditingId(null);
    setUsername('');
    setNama('');
    setPassword('');
    setStatus('aktif');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (user: AdminUser) => {
    setEditingId(user.id);
    setUsername(user.username);
    setNama(user.nama);
    setPassword('');
    setStatus(user.status);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedUsername = username.trim().toLowerCase();
    if (!cleanedUsername) {
      setFormError('Username wajib diisi.');
      return;
    }
    const duplicate = users.some(
      (u) => u.username.toLowerCase() === cleanedUsername && u.id !== editingId
    );
    if (duplicate) {
      setFormError('Username sudah digunakan.');
      return;
    }
    if (!nama.trim()) {
      setFormError('Nama pengguna wajib diisi.');
      return;
    }
    if (!editingId && password.length < 4) {
      setFormError('Password minimal 4 karakter.');
      return;
    }

    const existing = editingId ? users.find((u) => u.id === editingId) : null;
    const nextId =
      editingId ??
      `USR-${String(
        users.reduce((max, u) => Math.max(max, parseInt(u.id.split('-')[1] || '0', 10)), 0) + 1
      ).padStart(2, '0')}`;

    onSave(
      {
        id: nextId,
        username: cleanedUsername,
        nama: nama.trim(),
        password, // kosong saat ubah = password lama tetap
        status,
      },
      Boolean(editingId)
    );
    setModalOpen(false);
  };

  return (
    <div>
      <CrudHeader
        title="Kelola Pengguna"
        searchQuery={search}
        searchPlaceholder="Cari username atau nama..."
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        onAdd={openAdd}
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Username</th>
                <th className="px-4 py-3 whitespace-nowrap">Nama</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 whitespace-nowrap text-right w-36">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                    Tidak ada data pengguna yang sesuai.
                  </td>
                </tr>
              ) : (
                pageRows.map((user, idx) => (
                  <tr
                    key={user.id}
                    className={`${idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} hover:bg-padel-50/40 transition-colors`}
                  >
                    <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {user.username}
                    </td>
                    <td className="px-4 py-3 text-slate-900 whitespace-nowrap">
                      {user.nama}
                      {user.id === currentUserId && (
                        <span className="ml-2 text-xs text-slate-500">(sedang login)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          user.status === 'aktif'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-500 font-medium'
                        }
                      >
                        {user.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => openEdit(user)}
                        className="text-xs font-semibold text-padel-700 hover:text-padel-900 hover:underline"
                      >
                        Ubah
                      </button>
                      {user.id !== currentUserId && (
                      <button
                        type="button"
                        onClick={() =>
                          onSave({ ...user, status: user.status === 'aktif' ? 'nonaktif' : 'aktif' }, true)
                        }
                        className={`text-xs font-semibold hover:underline ${user.status === 'aktif' ? 'text-rose-600' : 'text-emerald-700'}`}
                      >
                        {user.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Ubah Pengguna Admin' : 'Tambah Pengguna Admin'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="usr-username" className="block text-sm font-medium text-slate-700 mb-1">
              Username
            </label>
            <input
              id="usr-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: andi.admin"
              className="w-full h-9 px-3 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div>
            <label htmlFor="usr-nama" className="block text-sm font-medium text-slate-700 mb-1">
              Nama Lengkap
            </label>
            <input
              id="usr-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Andi Saputra"
              className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div>
            <label htmlFor="usr-password" className="block text-sm font-medium text-slate-700 mb-1">
              Password {editingId ? '(kosongkan jika tidak diubah)' : ''}
            </label>
            <input
              id="usr-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editingId ? '••••••••' : 'Minimal 4 karakter'}
              className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            />
          </div>

          <div>
            <label htmlFor="usr-status" className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              id="usr-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ActiveStatus)}
              className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
            >
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>

          {formError && <p className="text-sm text-rose-600">{formError}</p>}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-padel-700 rounded-md hover:bg-padel-800"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
