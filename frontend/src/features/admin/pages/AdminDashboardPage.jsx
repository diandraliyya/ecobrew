import { useState } from 'react';
import { Link } from 'react-router-dom';
import { approveSeller, getAdminOverview, rejectSeller } from '../../../api/admin';
import DonutChart from '../components/DonutChart';
import { ArrowRightIcon, CheckCircleIcon, CheckIcon, CoffeeIcon, EyeIcon, PieIcon, RecycleIcon, RingIcon, StoreIcon } from '../components/icons';
import {
  Button, Card, Chip, DataTable, ErrorBlock, KgTag, ListingStatusBadge, LoadingBlock, RejectModal,
  RoleAvatar, RoleBadge, SectionHeading, StatusBadge, Td, Th, useToast,
} from '../components/ui';
import { MOISTURE_LABEL, PURITY_LABEL } from '../constants';
import { errorMessage, formatDate, formatVolume, percent } from '../format';
import { useAsync } from '../hooks/useAsync';

function StatCard({ title, value, caption, icon, tone = 'brown' }) {
  const tones = {
    brown: { value: 'text-[#361f1a]', tile: 'bg-[#f6ede0] text-[#4e342e]' },
    green: { value: 'text-[#214127]', tile: 'bg-[#c6ecc7] text-[#214127]' },
  }[tone];
  return (
    <div className="flex min-h-[176px] flex-col justify-between rounded-[12px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase leading-4 tracking-[0.6px] text-[#504442]">{title}</p>
          <p className={`pt-2 text-[48px] font-bold leading-[48px] tracking-[-0.96px] ${tones.value}`}>{value}</p>
        </div>
        <span className={`flex size-12 items-center justify-center rounded-[12px] ${tones.tile}`}>{icon}</span>
      </div>
      <p className="pt-4 text-[13px] leading-[18px] text-[#504442]">{caption}</p>
    </div>
  );
}

function LegendRow({ color, label, value, pct, valueClass = 'text-[#361f1a]' }) {
  return (
    <div className="flex min-w-[170px] items-center justify-between gap-4 rounded-[8px] bg-[#fcf2e6] p-[10px]">
      <div className="flex items-center gap-2">
        <span className="size-3 rounded-full" style={{ background: color }} />
        <span className="text-[12px] font-semibold leading-4 tracking-[0.24px] text-[#1f1b14]">{label}</span>
      </div>
      <div className="flex flex-col items-end gap-[2px]">
        <span className={`text-[14px] font-semibold leading-5 tracking-[0.14px] ${valueClass}`}>{value}</span>
        <span className="text-[11px] font-medium leading-[14px] tracking-[0.33px] text-[#504442]">{pct}</span>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { data, loading, error, reload } = useAsync(getAdminOverview, []);
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  if (!data && loading) return <LoadingBlock />;
  if (!data && error) return <ErrorBlock message={errorMessage(error)} onRetry={reload} />;

  // Bentuk respons yang diasumsikan: { data: { totals, latest_users, latest_listings } }
  const o = data?.data ?? {};
  const t = o.totals ?? {};
  const sellers = t.sellers ?? 0;
  const buyers = t.buyers ?? 0;
  const totalUsers = t.total_users ?? sellers + buyers;
  const activeListings = t.active_listings ?? 0;
  const inactiveListings = t.inactive_listings ?? 0;
  const totalListings = t.total_listings ?? activeListings + inactiveListings;
  const users = o.latest_users ?? [];
  const listings = o.latest_listings ?? [];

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

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[32px] font-semibold leading-10 tracking-[-0.8px] text-[#361f1a]">Dashboard Admin</h1>
        <p className="text-[15px] leading-[22px] text-[#504442]">Ringkasan data utama EcoBrew.</p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <StatCard title="Total Penjual" value={sellers} caption="Penjual Terdaftar" icon={<StoreIcon size={22} />} />
        <StatCard title="Total Pembeli" value={buyers} caption="Pembeli Terdaftar" icon={<RecycleIcon size={22} />} />
        <StatCard title="Listing Aktif" value={activeListings} caption="Tersedia di Platform" tone="green" icon={<CheckCircleIcon size={22} />} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <SectionHeading title="Komposisi Pengguna" subtitle="Perbandingan akun terdaftar antara penjual dan pembeli." icon={<PieIcon size={17} />} />
          <div className="flex flex-wrap items-center justify-center gap-6 pt-6">
            <DonutChart total={totalUsers} label="Total Pengguna"
              segments={[{ label: 'Penjual', value: sellers, color: '#4e342e' }, { label: 'Pembeli', value: buyers, color: '#89ad8b' }]} />
            <div className="flex flex-col gap-3">
              <LegendRow color="#4e342e" label="Penjual" value={sellers} pct={percent(sellers, totalUsers)} />
              <LegendRow color="#89ad8b" label="Pembeli" value={buyers} pct={percent(buyers, totalUsers)} />
            </div>
          </div>
        </Card>
        <Card>
          <SectionHeading dot="bg-[#214127]" title="Status Listing" subtitle="Ketersediaan ampas kopi di platform EcoBrew." icon={<RingIcon size={17} />} />
          <div className="flex flex-wrap items-center justify-center gap-6 pt-6">
            <DonutChart total={totalListings} label="Total Listing"
              segments={[{ label: 'Aktif', value: activeListings, color: '#214127' }, { label: 'Tidak Aktif', value: inactiveListings, color: '#d4c3bf' }]} />
            <div className="flex flex-col gap-3">
              <LegendRow color="#214127" label="Aktif" value={activeListings} pct={percent(activeListings, totalListings)} valueClass="text-[#214127]" />
              <LegendRow color="#d4c3bf" label="Tidak Aktif" value={inactiveListings} pct={percent(inactiveListings, totalListings)} valueClass="text-[#504442]" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="flex flex-col gap-6">
        <SectionHeading title="Pengguna Terbaru" subtitle="Pendaftaran pengguna baru yang memerlukan pemantauan dan persetujuan."
          action={<Link to="/admin/users" className="inline-flex items-center gap-[6px] rounded-[8px] bg-[#f0e7db] px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.14px] text-[#1f1b14] hover:bg-[#eae1d5]">Lihat Semua Pengguna <ArrowRightIcon size={12} /></Link>} />
        <DataTable head={<><Th>Nama</Th><Th>Email</Th><Th>Role</Th><Th>Tanggal Daftar</Th><Th>Status</Th><Th align="right">Aksi</Th></>}>
          {users.length === 0 && <tr><td colSpan={6}><p className="py-10 text-center text-[13px] text-[#504442]">Belum ada pengguna terdaftar.</p></td></tr>}
          {users.map((u) => {
            const pending = u.account_status === 'pending_approval' && u.role === 'seller';
            return (
              <tr key={u.id}>
                <Td><div className="flex items-center gap-3"><RoleAvatar role={u.role} /><span className="text-[14px] font-semibold leading-5 tracking-[0.14px] text-[#1f1b14]">{u.name}</span></div></Td>
                <Td><span className="text-[13px] text-[#504442]">{u.email}</span></Td>
                <Td><RoleBadge role={u.role} /></Td>
                <Td><span className="whitespace-nowrap text-[13px] text-[#504442]">{formatDate(u.created_at)}</span></Td>
                <Td><StatusBadge status={u.account_status} /></Td>
                <Td>
                  <div className="flex justify-end gap-[6px]">
                    {pending ? (
                      <>
                        <Button variant="approve" disabled={busyId === u.id} onClick={() => approve(u)}><CheckIcon size={10} /> Setujui</Button>
                        <Button variant="neutral" disabled={busyId === u.id} onClick={() => setRejectTarget(u)}>Tolak</Button>
                      </>
                    ) : (
                      <Link to={`/admin/users/${u.id}`} className="inline-flex items-center gap-1 rounded-[8px] bg-[#f0e7db] px-3 py-[6px] text-[11px] font-medium leading-[14px] tracking-[0.33px] text-[#1f1b14] hover:bg-[#eae1d5]">Lihat Detail <EyeIcon size={13} /></Link>
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </DataTable>
      </Card>

      <Card className="flex flex-col gap-6">
        <SectionHeading dot="bg-[#0a2b13]" title="Listing Terbaru" subtitle="Ampas kopi yang baru dipublikasikan oleh penjual."
          action={<Link to="/admin/listings" className="inline-flex items-center gap-[6px] rounded-[8px] bg-[#f0e7db] px-4 py-2 text-[14px] font-semibold leading-5 tracking-[0.14px] text-[#1f1b14] hover:bg-[#eae1d5]">Lihat Semua Listing <ArrowRightIcon size={12} /></Link>} />
        <DataTable minWidth={860} head={<><Th>Judul Listing</Th><Th>Nama Penjual</Th><Th>Jumlah</Th><Th>Pemilahan</Th><Th>Kondisi</Th><Th>Tanggal Pengumpulan</Th><Th>Status</Th><Th align="right">Aksi</Th></>}>
          {listings.length === 0 && <tr><td colSpan={8}><p className="py-10 text-center text-[13px] text-[#504442]">Belum ada listing.</p></td></tr>}
          {listings.map((l) => (
            <tr key={l.id}>
              <Td><div className="flex items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[#f0e7db] text-[#504442]"><CoffeeIcon size={16} /></span><span className="text-[14px] font-semibold leading-5 tracking-[0.14px] text-[#1f1b14]">{l.title}</span></div></Td>
              <Td><span className="text-[13px] text-[#1f1b14]">{l.seller_name}</span></Td>
              <Td><KgTag>{formatVolume(l).split(' /')[0]}</KgTag></Td>
              <Td><Chip tone={l.purity === 'pure' ? 'green' : 'neutral'}>{PURITY_LABEL[l.purity] ?? l.purity}</Chip></Td>
              <Td><span className="text-[13px] text-[#504442]">{MOISTURE_LABEL[l.moisture_condition] ?? '-'}</span></Td>
              <Td><span className="whitespace-nowrap text-[13px] text-[#504442]">{formatDate(l.latest_collected_on ?? l.created_at)}</span></Td>
              <Td><ListingStatusBadge status={l.status} /></Td>
              <Td><div className="flex justify-end"><Link to={`/admin/listings?q=${encodeURIComponent(l.title)}&open=${l.id}`} className="inline-flex items-center gap-1 rounded-[8px] bg-[#f0e7db] px-3 py-[6px] text-[11px] font-medium leading-[14px] tracking-[0.33px] text-[#1f1b14] hover:bg-[#eae1d5]">Lihat Detail <ArrowRightIcon size={10} /></Link></div></Td>
            </tr>
          ))}
        </DataTable>
      </Card>

      <RejectModal
        key={rejectTarget?.id ?? 'closed'}
        target={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onSubmit={reject}
      />
    </div>
  );
}
