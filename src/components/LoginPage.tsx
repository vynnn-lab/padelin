import { FormEvent, useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface LoginPageProps {
  onLogin: (username: string, password: string) => Promise<void>;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }
    setError('');
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center mb-8">
          <div className="w-11 h-11 rounded-lg bg-padel-700 flex items-center justify-center mb-3">
            <svg
              viewBox="0 0 28 28"
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="4" y="6" width="20" height="16" rx="1.5" />
              <line x1="14" y1="6" x2="14" y2="22" />
              <line x1="4" y1="14" x2="24" y2="14" strokeOpacity="0.55" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Padelin</h1>
          <p className="mt-1 text-sm text-slate-600">Sistem Admin Lapangan Padel</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-7">
          <h2 className="text-base font-semibold text-slate-900 mb-5">Masuk ke Admin</h2>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-username"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Masukkan username"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Masukkan password"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-padel-700 focus:ring-2 focus:ring-padel-700/15"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-10 mt-2 text-sm font-semibold text-white bg-padel-700 rounded-md hover:bg-padel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-padel-700 focus-visible:ring-offset-2 transition-colors"
            >
              Masuk
            </button>
          </form>

          <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 text-center">
            Akun contoh: <span className="font-mono text-slate-700">admin</span> /{' '}
            <span className="font-mono text-slate-700">password123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
