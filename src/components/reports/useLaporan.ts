import { useEffect, useState } from 'react';
import { api } from '../../api';

// Ambil hasil query laporan dari server; diambil ulang setiap filter diterapkan
export function useLaporan<T>(nomor: number, filter: Record<string, string>): T | null {
  const [data, setData] = useState<T | null>(null);
  const query = new URLSearchParams(filter).toString();

  useEffect(() => {
    let batal = false;
    api<T>('GET', `/laporan/${nomor}?${query}`)
      .then((hasil) => !batal && setData(hasil))
      .catch((err) => !batal && window.alert((err as Error).message));
    return () => {
      batal = true;
    };
  }, [nomor, query]);

  return data;
}
