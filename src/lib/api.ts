const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');

export const categories = ['Akademik', 'Fasilitas', 'Kemahasiswaan', 'Lainnya'] as const;

export type Kategori = {
  id: string;
  nama: string;
  created_at: string;
};

export const statuses = ['baru', 'diproses', 'ditindaklanjuti', 'ditolak', 'disembunyikan'] as const;
export type Status = (typeof statuses)[number];

export type Aspiration = {
  id: string;
  nama: string | null;
  npm: string | null;
  kategori: string;
  judul: string;
  isi: string;
  status: Status;
  tindak_lanjuti: string | null;
  created_at: string;
  updated_at: string;
};

export type PublicAspiration = Omit<Aspiration, 'nama' | 'npm' | 'updated_at'>;

export type AdminUser = {
  id: string;
  email: string;
  nama: string | null;
};

export const statusLabels: Record<Status, string> = {
  baru: 'Baru',
  diproses: 'Diproses',
  ditindaklanjuti: 'Ditindaklanjuti',
  ditolak: 'Ditolak',
  disembunyikan: 'Disembunyikan',
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      if (!res.ok) {
        throw new ApiError(`Server error (${res.status}). Pastikan backend PHP aktif.`, res.status);
      }
    }
  }

  if (!res.ok) {
    const message =
      typeof json.error === 'string' && json.error
        ? json.error
        : `Permintaan gagal (${res.status}).`;
    throw new ApiError(message, res.status);
  }

  return json as T;
}

export async function getCategories(): Promise<Kategori[]> {
  const res = await apiRequest<{ data: Kategori[] }>('/api/kategori.php', { method: 'GET' });
  return res.data || [];
}

export async function getPublicAspirations(): Promise<PublicAspiration[]> {
  const res = await apiRequest<{ data: PublicAspiration[] }>('/api/aspirasi.php', { method: 'GET' });
  return res.data || [];
}

export async function submitAspiration(payload: {
  nama: string;
  npm: string;
  kategori: string;
  judul: string;
  isi: string;
}): Promise<{ id: string }> {
  const res = await apiRequest<{ data: { id: string } }>('/api/aspirasi.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function getAdminSession(): Promise<AdminUser | null> {
  const res = await apiRequest<{ authenticated: boolean; admin: AdminUser | null }>('/api/auth.php', {
    method: 'GET',
  });
  return res.authenticated ? res.admin : null;
}

export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  const res = await apiRequest<{ authenticated: boolean; admin: AdminUser }>('/api/auth.php', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (!res.authenticated || !res.admin) {
    throw new ApiError('Akun Anda tidak memiliki hak akses administrator.', 403);
  }
  return res.admin;
}

export async function logoutAdmin(): Promise<void> {
  await apiRequest('/api/auth.php?action=logout', { method: 'POST' });
}

export async function getAdminAspirations(): Promise<Aspiration[]> {
  const res = await apiRequest<{ data: Aspiration[] }>('/api/aspirasi.php?scope=admin', {
    method: 'GET',
  });
  return res.data || [];
}

export async function updateAspiration(
  id: string,
  payload: { status: Status; tindak_lanjuti: string | null }
): Promise<void> {
  await apiRequest('/api/aspirasi.php?action=update', {
    method: 'POST',
    body: JSON.stringify({ id, ...payload }),
  });
}

export async function createCategory(nama: string): Promise<void> {
  await apiRequest('/api/kategori.php', {
    method: 'POST',
    body: JSON.stringify({ nama }),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest(`/api/kategori.php?action=delete&id=${encodeURIComponent(id)}`, {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
}
