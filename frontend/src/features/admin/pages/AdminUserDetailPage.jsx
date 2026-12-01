import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { approveSeller, getAdminUser, getSellerVerificationDocumentUrl, rejectSeller, updateUserStatus } from '../../../api/admin';
import { CheckIcon } from '../components/icons';
import { Button, ConfirmModal, ErrorBlock, LoadingBlock, RoleAvatar, RoleBadge, StatusBadge, useToast } from '../components/ui';
import { errorMessage, formatDate } from '../format';
import { useAsync } from '../hooks/useAsync';

const CHECKS = [
  { key: 'identity', title: 'Identitas penanggung jawab', hint: 'Cocokkan nama penanggung jawab dengan informasi pada pengajuan.' },
  { key: 'contact', title: 'Kontak operasional', hint: 'Pastikan email dan nomor telepon dapat dihubungi.' },
  { key: 'business', title: 'Informasi usaha', hint: 'Periksa nama dan alamat usaha yang dicantumkan.' },
  { key: 'location', title: 'Titik koordinat lokasi usaha', hint: 'Periksa titik lokasi pada peta dan kesesuaiannya dengan alamat usaha.' },
  { key: 'signed_document', title: 'Surat pernyataan bertanda tangan', hint: 'Pastikan dokumen dapat dibuka, terbaca, dan sudah ditandatangani.' },
];

function Field({ label, value, className = '' }) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <dt className="text-[12px] font-semibold leading-4 tracking-[0.24px] text-[#79564b]">{label}</dt>
      <dd className="text-[15px] leading-[22px] text-[#1f1b14]">{value || '-'}</dd>
    </div>
  );
}
const Divider = () => <hr className="border-[#f0e7db]" />;
const Panel = ({ children, className = '' }) => (
  <section className={`rounded-[12px] bg-white p-8 shadow-[0_1px_1px_rgba(0,0,0,0.05)] ${className}`}>{children}</section>
);

const ACCESS_COPY = {
  pending_approval: ['Menunggu verifikasi administrator', 'Permohonan akun ini belum disetujui. Tinjau identitas dan data usaha penjual sebelum memberikan keputusan.'],
  active: ['Akun aktif', 'Akun ini dapat menggunakan seluruh fitur sesuai perannya.'],
  disabled: ['Akun dinonaktifkan', 'Akun ini tidak dapat melakukan aksi apa pun sampai diaktifkan kembali.'],
  rejected: ['Permohonan ditolak', 'Permohonan akun ini telah ditolak oleh administrator.'],
};

export default function AdminUserDetailPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => getAdminUser(id), [id]);
  const toast = useToast();
  const [checked, setChecked] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [toggleTo, setToggleTo] = useState(null);

  if (!data && loading) return <LoadingBlock />;
  if (!data && error) return <ErrorBlock message={errorMessage(error)} onRetry={reload} />;

  const u = data?.data ?? data ?? {};
  const profile = u.seller_profile ?? {};
  const isSeller = u.role === 'seller';
  const pending = isSeller && u.account_status === 'pending_approval';
  const allChecked = CHECKS.every((c) => checked[c.key]) && Boolean(u.verification_document);
  const noteValid = note.trim().length >= 5;
  const [accessTitle, accessText] = ACCESS_COPY[u.account_status] ?? ACCESS_COPY.active;
  const displayName = isSeller ? (profile.business_name || u.name) : u.name;
  const place = isSeller ? profile.business_address : u.address;

  async function approve() {
    setBusy(true);
    try { await approveSeller(u.id, Object.fromEntries(CHECKS.map((item) => [item.key, Boolean(checked[item.key])])), note.trim()); toast.success(`${u.name} disetujui.`); reload(); }
    catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(false); }
  }
  async function reject() {
    setBusy(true);
    try { await rejectSeller(u.id, note.trim()); toast.success(`Permohonan ${u.name} ditolak.`); reload(); }
    catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(false); }
  }
  async function toggle() {
    try { await updateUserStatus(u.id, toggleTo); toast.success('Status akun diperbarui.'); setToggleTo(null); reload(); }
    catch (e) { toast.error(errorMessage(e)); }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <nav aria-label="Breadcrumb" className="text-[13px] leading-[18px] text-[#504442]">
          <Link to="/admin/users" className="hover:underline">Data Pengguna</Link>
          <span className="px-1">/</span>
          <span aria-current="page" className="font-semibold text-[#361f1a]">Detail Pengguna</span>
        </nav>
        <h1 className="text-[32px] font-semibold leading-10 tracking-[-0.8px] text-[#361f1a]">Detail Pengguna</h1>
        <p className="text-[15px] leading-[22px] text-[#504442]">
          {pending ? 'Tinjau informasi penjual sebelum memberikan persetujuan akun.' : 'Informasi akun dan status akses pengguna.'}
        </p>
      </header>

      <Panel className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <RoleAvatar role={u.role} size={64} />
          <div className="flex flex-col gap-1">
            <h2 className="text-[24px] font-semibold leading-8 tracking-[-0.24px] text-[#361f1a]">{displayName}</h2>
            <p className="text-[14px] leading-5 text-[#504442]">{[isSeller ? u.name : null, place].filter(Boolean).join(' • ') || u.email}</p>
            <div className="flex items-center gap-3 pt-1">
              <RoleBadge role={u.role} />
              <span className="text-[13px] text-[#504442]">Terdaftar {formatDate(u.created_at)}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span className="text-[12px] font-semibold uppercase leading-4 tracking-[0.6px] text-[#504442]">Status akun</span>
          <StatusBadge status={u.account_status} />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-6">
          <Panel className="flex flex-col gap-5">
            <div>
              <h2 className="text-[20px] font-semibold leading-7 tracking-[-0.3px] text-[#361f1a]">Informasi Pengguna</h2>
              <p className="text-[13px] leading-[18px] text-[#504442]">{isSeller ? 'Data akun yang diajukan oleh penjual.' : 'Data akun pembeli.'}</p>
            </div>
            <Divider />
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label={isSeller ? 'Nama penanggung jawab' : 'Nama pengguna'} value={u.name} />
              <Field label="Nomor telepon" value={u.phone} />
              <Field label={isSeller ? 'Email operasional' : 'Email'} value={u.email} className="sm:col-span-2" />
            </dl>
            {isSeller && (<>
              <Divider />
              <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Nama usaha" value={profile.business_name} />
                <Field label="Alamat usaha" value={profile.business_address} className="sm:col-span-2" />
                <Field label="Latitude" value={profile.business_latitude} />
                <Field label="Longitude" value={profile.business_longitude} />
                {profile.business_latitude != null && profile.business_longitude != null && (
                  <div className="sm:col-span-2">
                    <a href={`https://www.google.com/maps?q=${encodeURIComponent(`${profile.business_latitude},${profile.business_longitude}`)}`} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-[#50362F] underline">Lihat titik lokasi usaha di Google Maps</a>
                  </div>
                )}
              </dl>
            </>)}
            <Divider />
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Peran akun" value={<RoleBadge role={u.role} />} />
              <Field label="Tanggal pendaftaran" value={formatDate(u.created_at)} />
            </dl>
          </Panel>

          {isSeller && (
            <Panel className="flex flex-col gap-4">
              <div>
                <h2 className="text-[20px] font-semibold leading-7 tracking-[-0.3px] text-[#361f1a]">Dokumen Verifikasi Usaha</h2>
                <p className="text-[13px] leading-[18px] text-[#504442]">Surat pernyataan yang diunggah penjual saat pendaftaran.</p>
              </div>
              <Divider />
              {u.verification_document ? (
                <>
                  <div className="flex flex-col gap-1">
                    <p className="text-[14px] font-semibold text-[#361f1a]">{u.verification_document.original_filename}</p>
                    <p className="text-[12px] text-[#504442]">{u.verification_document.mime_type} · {Math.max(1, Math.round((u.verification_document.file_size_bytes || 0) / 1024))} KB</p>
                    <p className="text-[12px] text-[#504442]">Diunggah {formatDate(u.verification_document.submitted_at)}</p>
                    <p className="text-[12px] text-[#504442]">Status dokumen: {u.verification_document.status}</p>
                  </div>
                  <a href={getSellerVerificationDocumentUrl(u.id)} target="_blank" rel="noopener" className="inline-flex w-fit items-center rounded-[10px] border border-[#d4c3bf] px-4 py-2.5 text-[13px] font-semibold text-[#50362F] hover:bg-[#fcf2e6]">Lihat Surat Pernyataan</a>
                  {u.verification_document.review_notes && (
                    <p className="rounded-lg bg-[#fcf2e6] p-3 text-[13px] text-[#504442]">Catatan dokumen: {u.verification_document.review_notes}</p>
                  )}
                </>
              ) : (
                <p className="text-[13px] text-[#93000a]">Belum ada surat pernyataan yang diunggah. Pengajuan tidak dapat disetujui.</p>
              )}
            </Panel>
          )}

          <Panel className="flex flex-col gap-2">
            <h2 className="text-[16px] font-semibold leading-6 text-[#361f1a]">Status &amp; Akses Akun</h2>
            <div className="rounded-[12px] bg-[#fcf2e6] p-4">
              <p className="text-[14px] font-semibold leading-5 text-[#361f1a]">{accessTitle}</p>
              <p className="pt-1 text-[13px] leading-[20px] text-[#504442]">{accessText}</p>
              {u.account_status === 'rejected' && u.rejection_reason && (
                <p className="pt-2 text-[13px] leading-[20px] text-[#93000a]">Alasan: {u.rejection_reason}</p>
              )}
            </div>
          </Panel>
        </div>

        <aside>
          {pending ? (
            <Panel className="flex flex-col gap-5">
              <div>
                <h2 className="text-[20px] font-semibold leading-7 tracking-[-0.3px] text-[#361f1a]">Tinjauan Verifikasi</h2>
                <p className="text-[13px] leading-[18px] text-[#504442]">Pastikan informasi berikut sesuai sebelum mengambil keputusan.</p>
              </div>
              <Divider />
              <ul className="flex flex-col gap-4">
                {CHECKS.map((c) => (
                  <li key={c.key}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={!!checked[c.key]} onChange={(e) => setChecked((s) => ({ ...s, [c.key]: e.target.checked }))}
                        className="mt-[2px] size-5 shrink-0 rounded-[4px] border-[#d4c3bf] accent-[#214127]" />
                      <span>
                        <span className="block text-[14px] font-semibold leading-5 text-[#361f1a]">{c.title}</span>
                        <span className="block text-[13px] leading-[18px] text-[#504442]">{c.hint}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <Divider />
              <div className="flex flex-col gap-1">
                <label htmlFor="admin-note" className="text-[14px] font-semibold leading-5 text-[#361f1a]">Catatan administrator</label>
                <textarea id="admin-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder="Tambahkan hasil tinjauan atau alasan penolakan…"
                  className="w-full resize-none rounded-[12px] border border-[#d4c3bf] p-3 text-[14px] placeholder:text-[#827471] focus:border-[#4e342e] focus:outline-none focus:ring-2 focus:ring-[#4e342e]/20" />
                <p className="text-[12px] leading-4 text-[#504442]">Wajib diisi jika permohonan ditolak.</p>
              </div>
              <div className="flex flex-col gap-2">
                <Button variant="approve" size="lg" disabled={!allChecked || busy} onClick={approve}><CheckIcon size={14} /> Setujui Akun</Button>
                <Button variant="neutral" size="lg" disabled={!noteValid || busy} onClick={reject}>Tolak Permohonan</Button>
                {!allChecked && <p className="text-[12px] leading-4 text-[#504442]">Pastikan dokumen tersedia dan centang kelima kriteria untuk mengaktifkan tombol Setujui Akun.</p>}
              </div>
            </Panel>
          ) : (u.account_status === 'active' || u.account_status === 'disabled') ? (
            <Panel className="flex flex-col gap-4">
              <h2 className="text-[20px] font-semibold leading-7 tracking-[-0.3px] text-[#361f1a]">Kelola Akses</h2>
              <p className="text-[13px] leading-[20px] text-[#504442]">
                {u.account_status === 'active' ? 'Nonaktifkan akun bila pengguna melanggar ketentuan platform.' : 'Aktifkan kembali agar pengguna dapat memakai akunnya.'}
              </p>
              {u.account_status === 'active'
                ? <Button variant="neutral" size="lg" onClick={() => setToggleTo('disabled')}>Nonaktifkan Akun</Button>
                : <Button variant="approve" size="lg" onClick={() => setToggleTo('active')}>Aktifkan Kembali</Button>}
            </Panel>
          ) : null}
        </aside>
      </div>

      <ConfirmModal open={!!toggleTo} onClose={() => setToggleTo(null)} onConfirm={toggle}
        title={toggleTo === 'disabled' ? 'Nonaktifkan akun?' : 'Aktifkan kembali akun?'}
        confirmLabel={toggleTo === 'disabled' ? 'Nonaktifkan' : 'Aktifkan Kembali'}
        message={toggleTo === 'disabled' ? `${u.name} tidak akan bisa melakukan aksi apa pun sampai diaktifkan kembali.` : `${u.name} akan bisa menggunakan akunnya lagi.`} />
    </div>
  );
}
