import { ReactNode, useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white border border-slate-200 rounded-lg shadow-xl max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <h2 id="modal-title" className="text-base font-semibold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmDeleteDialogProps {
  open: boolean;
  itemName: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteDialog({
  open,
  itemName,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  return (
    <Modal open={open} title="Konfirmasi Hapus" onClose={onCancel} maxWidthClass="max-w-md">
      <p className="text-sm text-slate-600 leading-relaxed">
        Apakah Anda yakin ingin menghapus data{' '}
        <span className="font-semibold text-slate-900">{itemName}</span>? Tindakan ini
        tidak dapat dibatalkan selama sesi berjalan.
      </p>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-md hover:bg-rose-700 transition-colors whitespace-nowrap"
        >
          Hapus
        </button>
      </div>
    </Modal>
  );
}

interface NoticeDialogProps {
  open: boolean;
  title?: string;
  message: string;
  onClose: () => void;
}

export function NoticeDialog({
  open,
  title = 'Tidak Dapat Menghapus',
  message,
  onClose,
}: NoticeDialogProps) {
  return (
    <Modal open={open} title={title} onClose={onClose} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-sm text-slate-700 leading-relaxed">{message}</p>
      </div>
      <div className="mt-6 flex items-center justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-white bg-padel-700 rounded-md hover:bg-padel-800 transition-colors whitespace-nowrap"
        >
          Mengerti
        </button>
      </div>
    </Modal>
  );
}

// Tombol Aktifkan/Nonaktifkan; menonaktifkan harus dikonfirmasi dulu
export function ToggleStatusButton({ active, itemName, onToggle }: {
  active: boolean;
  itemName: string;
  onToggle: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <span>
      <button
        type="button"
        onClick={() => (active ? setConfirming(true) : onToggle())}
        className={`text-xs font-semibold hover:underline ${active ? 'text-rose-600' : 'text-emerald-700'}`}
      >
        {active ? 'Nonaktifkan' : 'Aktifkan'}
      </button>
      <Modal open={confirming} title="Konfirmasi Nonaktifkan" onClose={() => setConfirming(false)} maxWidthClass="max-w-md">
        <p className="text-sm text-slate-600 text-left whitespace-normal">
          Nonaktifkan <span className="font-semibold text-slate-900">{itemName}</span>?
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={() => setConfirming(false)}
            className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50">
            Batal
          </button>
          <button type="button" onClick={() => { setConfirming(false); onToggle(); }}
            className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-md hover:bg-rose-700">
            Nonaktifkan
          </button>
        </div>
      </Modal>
    </span>
  );
}
