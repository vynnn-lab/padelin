import { AdminUser, Booking, Court, Customer, Facility, Promo } from './types';

export interface AppData {
  courts: Court[];
  customers: Customer[];
  promos: Promo[];
  facilities: Facility[];
  users: AdminUser[];
  bookings: Booking[];
}

let token = '';
export const setToken = (t: string) => {
  token = t;
};

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Permintaan gagal (${res.status})`);
  return json as T;
}
