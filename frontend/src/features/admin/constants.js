// Tampilkan tombol moderasi listing (Nonaktifkan / Aktifkan Kembali) seperti di Figma.
// Blueprint MVP: Data Listing admin read-only -> set false bila backend belum punya endpoint-nya.
export const LISTING_MODERATION_ENABLED = true;

export const ROLE_LABEL = { seller: 'Penjual', buyer: 'Pembeli', admin: 'Admin' };

export const ACCOUNT_STATUS = {
  pending_approval: { label: 'Menunggu Persetujuan', bg: 'bg-[#fed0c1]', text: 'text-[#79574c]', dot: 'bg-[#79564b]' },
  active: { label: 'Aktif', bg: 'bg-[#c6ecc7]', text: 'text-[#01210a]', dot: 'bg-[#214127]' },
  disabled: { label: 'Nonaktif', bg: 'bg-[#eae1d5]', text: 'text-[#504442]', dot: 'bg-[#827471]' },
  rejected: { label: 'Ditolak', bg: 'bg-[#ffdad6]', text: 'text-[#93000a]', dot: 'bg-[#ba1a1a]' },
};

export const LISTING_STATUS = {
  active: { label: 'Aktif', bg: 'bg-[#c6ecc7]', text: 'text-[#01210a]', dot: 'bg-[#214127]' },
  inactive: { label: 'Tidak Aktif', bg: 'bg-[#eae1d5]', text: 'text-[#504442]', dot: 'bg-[#827471]' },
  archived: { label: 'Diarsipkan', bg: 'bg-[#eae1d5]', text: 'text-[#504442]', dot: 'bg-[#827471]' },
};

export const PURITY_LABEL = { pure: 'Murni', mixed: 'Campuran' };
export const MOISTURE_LABEL = { wet: 'Basah', dry: 'Kering' };
