const TZ = 'Asia/Jakarta';

export function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }).format(d);
}

export function formatKg(value) {
  if (value === null || value === undefined || value === '') return '-';
  const n = Number(value);
  if (Number.isNaN(n)) return '-';
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n)} kg`;
}

export function formatVolume(listing) {
  const unit = listing.accumulation_cycle === 'daily' ? '/ hari' : '/ batch';
  return `${formatKg(listing.nominal_quantity_kg)} ${unit}`;
}

export function formatPrice(pricePerKg) {
  const n = Number(pricePerKg ?? 0);
  if (!n) return 'Gratis';
  return `Rp ${new Intl.NumberFormat('id-ID').format(n)} / kg`;
}

const DAY = { 1: 'Sen', 2: 'Sel', 3: 'Rab', 4: 'Kam', 5: 'Jum', 6: 'Sab', 7: 'Min' };

export function formatPickupDays(days) {
  if (!Array.isArray(days) || days.length === 0) return 'Fleksibel';
  const set = [...new Set(days)].sort((a, b) => a - b);
  if (set.length === 7) return 'Setiap Hari';
  if (set.length === 2 && set[0] === 6 && set[1] === 7) return 'Akhir Pekan';
  return set.map((d) => DAY[d]).join(', ');
}

export function formatPickupTime(from, to) {
  if (!from || !to) return null;
  return `${String(from).slice(0, 5)} - ${String(to).slice(0, 5)} WIB`;
}

export function percent(part, total) {
  if (!total) return '0%';
  return `${((part / total) * 100).toFixed(1)}%`;
}

export function errorMessage(err, fallback = 'Terjadi kesalahan. Coba lagi.') {
  const res = err?.response;
  if (!res) return 'Tidak dapat terhubung ke server.';
  if (res.status === 403) return 'Kamu tidak punya akses untuk aksi ini.';
  if (res.status === 404) return 'Data tidak ditemukan.';
  const first = res.data?.errors ? Object.values(res.data.errors).flat()[0] : null;
  return first || res.data?.message || fallback;
}
