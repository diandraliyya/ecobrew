import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { approveSeller, getAdminUsers, rejectSeller, updateUserStatus } from '../../../api/admin';
import { CheckIcon, SearchIcon } from '../components/icons';
import {
  Button, Card, ConfirmModal, DataTable, EmptyBlock, ErrorBlock, LoadingBlock, Pagination, PillGroup,
  RejectModal, RoleAvatar, RoleBadge, SearchInput, StatusBadge, Td, Th, useToast,
} from '../components/ui';
import { errorMessage, formatDate } from '../format';
import { useAsync, useDebounce } from '../hooks/useAsync';

const ROLE_OPTIONS = [
  { value: '', label: 'Semua' },
  { value: 'seller', label: 'Penjual' },
  { value: 'buyer', label: 'Pembeli' },
];
const PER_PAGE = 10;

export default function AdminUsersPage() {
  const [params, setParams] = useSearchParams();
  const role = params.get('role') ?? '';
  const page = Number(params.get('page') ?? 1);
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounce(search);
  const toast = useToast();

  const [rejectTarget, setRejectTarget] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null); // { user, to }
  const [busyId, setBusyId] = useState(null);

  const { data, loading, error, reload } = useAsync(
    () => getAdminUsers({ q: q || undefined, role: role || undefined, page, per_page: PER_PAGE }),
    [q, role, page],
  );

  function setParam(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }
  const onSearch = (v) => { setSearch(v); setParam('page', ''); };

  const rows = data?.data ?? [];
  const meta = data?.meta;

  async function approve(u) {
    setBusyId(u.id);
    try { await approveSeller(u.id); toast.success(`${u.name} disetujui.`); reload(); }
    catch (e) { toast.error(errorMessage(e)); }
    finally { setBusyId(null); }
  }
  async function reject(u, reason) {
    try { await rejectSeller(u.id, reason); toast.success(`Permohonan ${u.name} ditolak.`); setRejectTarget(null); reload(); }
    catch (e) { toast.error(errorMessage(e)); }
  }
  async function toggle() {
    const { user, to } = toggleTarget;
    try {
      await updateUserStatus(user.id, to);
      toast.success(to === 'disabled' ? `${user.name} dinonaktifkan.` : `${user.name} diaktifkan kembali.`);
      setToggleTarget(null); reload();
    } catch (e) { toast.error(errorMessage(e)); }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-[760px] flex-col gap-1">
        <h1 className="text-[32px] font-semibold leading-10 tracking-[-0.8px] text-[#361f1a]">Data Pengguna</h1>
        <p className="text-[15px] leading-[22px] text-[#504442]">
          Kelola data Penjual dan Pembeli yang terdaftar di EcoBrew. Verifikasi integritas kedai kopi penghasil ampas dan fasilitasi penyaluran sirkular berkualitas.
        </p>
      </header>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <SearchInput value={search} onChange={onSearch} placeholder="Cari nama atau email pengguna..." icon={<SearchIcon size={18} />} />
        <PillGroup label="Peran" options={ROLE_OPTIONS} value={role} onChange={(v) => setParam('role', v)} />
      </div>

      <Card className="overflow-hidden !p-0">
        <div className="flex items-center justify-between gap-4 px-6 py-5">
          <h2 className="text-[18px] font-semibold leading-7 text-[#361f1a]">Daftar Akun Pengguna</h2>
          {meta && <span className="rounded-full bg-[#f0e7db] px-3 py-1 text-[12px] font-semibold text-[#504442]">{meta.total} akun</span>}
        </div>
        <div className="px-6 pb-4">
          {!data && loading ? <LoadingBlock /> : error && !data ? <ErrorBlock message={errorMessage(error)} onRetry={reload} /> : rows.length === 0 ? (
            <EmptyBlock title="Tidak ada pengguna yang cocok" hint="Coba ubah kata kunci atau filter peran." />
          ) : (
            <DataTable minWidth={900} head={<><Th>Nama</Th><Th>Email</Th><Th>Telepon</Th><Th>Role</Th><Th>Tanggal Daftar</Th><Th>Status</Th><Th align="right">Aksi</Th></>}>
              {rows.map((u) => {
                const pending = u.account_status === 'pending_approval' && u.role === 'seller';
                return (
                  <tr key={u.id} className={loading ? 'opacity-60' : ''}>
                    <Td><div className="flex items-center gap-3"><RoleAvatar role={u.role} /><span className="text-[14px] font-semibold leading-5 tracking-[0.14px] text-[#1f1b14]">{u.name}</span></div></Td>
                    <Td><span className="text-[13px] text-[#504442]">{u.email}</span></Td>
                    <Td><span className="whitespace-nowrap text-[13px] text-[#504442]">{u.phone ?? '-'}</span></Td>
                    <Td><RoleBadge role={u.role} /></Td>
                    <Td><span className="whitespace-nowrap text-[13px] text-[#504442]">{formatDate(u.created_at)}</span></Td>
                    <Td><StatusBadge status={u.account_status} /></Td>
                    <Td>
                      <div className="flex justify-end gap-[6px]">
                        {pending ? (
                          <>
                            <Button variant="approve" disabled={busyId === u.id} onClick={() => approve(u)}><CheckIcon size={10} /> Setujui</Button>
                            <Button variant="neutral" disabled={busyId === u.id} onClick={() => setRejectTarget(u)}>Tolak</Button>
                            <Link to={`/admin/users/${u.id}`} className="inline-flex items-center rounded-[8px] bg-[#f0e7db] px-[10px] py-[6px] text-[11px] font-medium leading-[14px] tracking-[0.33px] text-[#1f1b14] hover:bg-[#eae1d5]">Detail</Link>
                          </>
                        ) : (
                          <>
                            <Link to={`/admin/users/${u.id}`} className="inline-flex items-center rounded-[8px] bg-[#f0e7db] px-[10px] py-[6px] text-[11px] font-medium leading-[14px] tracking-[0.33px] text-[#1f1b14] hover:bg-[#eae1d5]">Detail</Link>
                            {u.account_status === 'active' && <Button onClick={() => setToggleTarget({ user: u, to: 'disabled' })}>Nonaktifkan</Button>}
                            {u.account_status === 'disabled' && <Button variant="approve" onClick={() => setToggleTarget({ user: u, to: 'active' })}>Aktifkan Kembali</Button>}
                          </>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </DataTable>
          )}
        </div>
        <Pagination meta={meta} noun="pengguna" onPage={(p) => setParam('page', String(p))} />
      </Card>

      <RejectModal
        key={rejectTarget?.id ?? 'closed'}
        target={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onSubmit={reject}
      />
      <ConfirmModal open={!!toggleTarget} onClose={() => setToggleTarget(null)} onConfirm={toggle}
        title={toggleTarget?.to === 'disabled' ? 'Nonaktifkan akun?' : 'Aktifkan kembali akun?'}
        confirmLabel={toggleTarget?.to === 'disabled' ? 'Nonaktifkan' : 'Aktifkan Kembali'}
        message={toggleTarget?.to === 'disabled'
          ? `${toggleTarget?.user.name} tidak akan bisa melakukan aksi apa pun sampai akunnya diaktifkan kembali.`
          : `${toggleTarget?.user.name} akan bisa menggunakan akunnya lagi sesuai perannya.`} />
    </div>
  );
}
