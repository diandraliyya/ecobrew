import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdminListings } from '../../../api/admin';
import {
  CoffeeIcon,
  FilterIcon,
  LeafIcon,
  ListIcon,
  MapPinIcon,
  SearchIcon,
} from '../components/icons';
import {
  Button,
  Card,
  Chip,
  DataTable,
  EmptyBlock,
  ErrorBlock,
  KgTag,
  ListingStatusBadge,
  LoadingBlock,
  Modal,
  Pagination,
  PillGroup,
  SearchInput,
  Td,
  Th,
} from '../components/ui';
import { MOISTURE_LABEL, PURITY_LABEL } from '../constants';
import {
  errorMessage,
  formatDate,
  formatPickupDays,
  formatPickupTime,
  formatPrice,
  formatVolume,
} from '../format';
import { useAsync, useDebounce } from '../hooks/useAsync';

const STATUS_OPTS = [
  { value: '', label: 'Semua' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Tidak Aktif' },
];

const PURITY_OPTS = [
  { value: '', label: 'Semua' },
  { value: 'pure', label: 'Murni' },
  { value: 'mixed', label: 'Campuran' },
];

const MOISTURE_OPTS = [
  { value: '', label: 'Semua' },
  { value: 'wet', label: 'Basah' },
  { value: 'dry', label: 'Kering' },
];

const PER_PAGE = 10;
const EMPTY_ROWS = [];

function Thumb({ src }) {
  return src ? (
    <img
      src={src}
      alt=""
      className="size-12 rounded-[8px] object-cover"
    />
  ) : (
    <span className="flex size-12 items-center justify-center rounded-[8px] bg-[#f0e7db] text-[#504442]">
      <CoffeeIcon size={20} />
    </span>
  );
}

function DetailRow({ label, children }) {
  return (
    <div className="flex flex-col gap-[2px]">
      <dt className="text-[12px] font-semibold leading-4 tracking-[0.24px] text-[#79564b]">
        {label}
      </dt>
      <dd className="text-[14px] leading-5 text-[#1f1b14]">
        {children || '-'}
      </dd>
    </div>
  );
}

export default function AdminListingsPage() {
  const [params, setParams] = useSearchParams();

  const status = params.get('status') ?? '';
  const purity = params.get('purity') ?? '';
  const moisture = params.get('moisture_condition') ?? '';
  const page = Number(params.get('page') ?? 1);
  const openId = params.get('open');

  const [search, setSearch] = useState(params.get('q') ?? '');
  const [selectedId, setSelectedId] = useState(null);

  const q = useDebounce(search);

  const { data, loading, error, reload } = useAsync(
    () =>
      getAdminListings({
        q: q || undefined,
        status: status || undefined,
        purity: purity || undefined,
        moisture_condition: moisture || undefined,
        page,
        per_page: PER_PAGE,
      }),
    [q, status, purity, moisture, page],
  );

  const rows = data?.data ?? EMPTY_ROWS;
  const meta = data?.meta;

  // Detail dapat dibuka melalui tombol Detail
  // maupun parameter URL dari Dashboard Admin.
  const detailId = selectedId ?? openId;

  const detail = detailId
    ? rows.find((r) => String(r.id) === String(detailId)) ?? null
    : null;

  function setParam(key, value) {
    const next = new URLSearchParams(params);

    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }

    if (key !== 'page') {
      next.delete('page');
    }

    setParams(next, { replace: true });
  }

  function closeDetail() {
    setSelectedId(null);

    if (openId) {
      setParam('open', '');
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-[800px] flex-col gap-1">
        <h1 className="text-[32px] font-semibold leading-10 tracking-[-0.8px] text-[#361f1a]">
          Data Listing
        </h1>

        <p className="text-[15px] leading-[22px] text-[#504442]">
          Pantau listing ampas kopi yang dipublikasikan oleh Penjual aktif di EcoBrew. Memastikan transparansi kualitas, kemurnian residu, dan kelancaran distribusi ke mitra pengolah.
        </p>
      </header>

      <Card className="flex flex-col gap-5 !p-6">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setParam('page', '');
          }}
          placeholder="Cari listing atau nama penjual..."
          icon={<SearchIcon size={18} />}
        />

        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <PillGroup
            label="Status"
            icon={<FilterIcon size={13} />}
            options={STATUS_OPTS}
            value={status}
            onChange={(v) => setParam('status', v)}
          />

          <PillGroup
            label="Pemilahan"
            icon={<LeafIcon size={13} />}
            options={PURITY_OPTS}
            value={purity}
            onChange={(v) => setParam('purity', v)}
          />

          <PillGroup
            label="Kondisi Fisik"
            icon={<ListIcon size={13} />}
            options={MOISTURE_OPTS}
            value={moisture}
            onChange={(v) => setParam('moisture_condition', v)}
          />
        </div>
      </Card>

      <Card className="overflow-hidden !p-0">
        <div className="flex items-center gap-2 px-6 py-5">
          <span className="text-[#79564b]">
            <ListIcon size={18} />
          </span>

          <h2 className="text-[18px] font-semibold leading-7 text-[#361f1a]">
            Daftar Listing
          </h2>

          {meta && (
            <span className="ml-1 rounded-full bg-[#f0e7db] px-3 py-1 text-[12px] font-semibold text-[#504442]">
              {meta.total} listing
            </span>
          )}
        </div>

        <div className="px-6 pb-4 [&_td]:px-2 [&_th]:px-2">
          {!data && loading ? (
            <LoadingBlock />
          ) : error && !data ? (
            <ErrorBlock
              message={errorMessage(error)}
              onRetry={reload}
            />
          ) : rows.length === 0 ? (
            <EmptyBlock
              title="Tidak ada listing yang cocok"
              hint="Coba ubah kata kunci atau filter."
            />
          ) : (
            <DataTable
              minWidth={1120}
              head={
                <>
                  <Th>Foto</Th>
                  <Th>Judul Listing</Th>
                  <Th>Penjual / Kedai</Th>
                  <Th>Volume</Th>
                  <Th>Pemilahan</Th>
                  <Th>Kondisi</Th>
                  <Th>Skema Biaya</Th>
                  <Th>Lokasi Pengumpulan</Th>
                  <Th>Status</Th>
                  <Th align="right">Aksi</Th>
                </>
              }
            >
              {rows.map((l) => {
                const time = formatPickupTime(
                  l.pickup_time_from,
                  l.pickup_time_to,
                );

                const free = !Number(l.price_per_kg);

                return (
                  <tr
                    key={l.id}
                    className={loading ? 'opacity-60' : ''}
                  >
                    <Td>
                      <Thumb src={l.primary_image_url} />
                    </Td>

                    <Td>
                      <p className="max-w-[190px] text-[14px] font-semibold leading-5 tracking-[0.14px] text-[#1f1b14]">
                        {l.title}
                      </p>

                      {l.description && (
                        <p className="line-clamp-1 max-w-[190px] text-[12px] leading-4 text-[#504442]">
                          {l.description}
                        </p>
                      )}
                    </Td>

                    <Td>
                      <p className="text-[13px] font-semibold leading-[18px] text-[#1f1b14]">
                        {l.seller?.business_name ?? l.seller?.name}
                      </p>

                      {l.seller?.business_address && (
                        <p className="text-[12px] leading-4 text-[#504442]">
                          {l.seller.business_address}
                        </p>
                      )}
                    </Td>

                    <Td>
                      <KgTag>{formatVolume(l)}</KgTag>
                    </Td>

                    <Td>
                      <Chip tone={l.purity === 'pure' ? 'green' : 'neutral'}>
                        {PURITY_LABEL[l.purity] ?? l.purity}
                      </Chip>
                    </Td>

                    <Td>
                      <span className="text-[13px] text-[#504442]">
                        {MOISTURE_LABEL[l.moisture_condition] ?? '-'}
                      </span>
                    </Td>

                    <Td>
                      <span
                        className={`whitespace-nowrap text-[13px] ${
                          free
                            ? 'font-semibold text-[#214127]'
                            : 'text-[#1f1b14]'
                        }`}
                      >
                        {formatPrice(l.price_per_kg)}
                      </span>
                    </Td>

                    <Td>
                      <p className="max-w-[170px] text-[13px] leading-[18px] text-[#1f1b14]">
                        {l.pickup_address ?? '-'}
                      </p>

                      <p className="text-[12px] leading-4 text-[#504442]">
                        {formatPickupDays(l.pickup_days)}
                        {time ? ` · ${time}` : ''}
                      </p>
                    </Td>

                    <Td>
                      <ListingStatusBadge status={l.status} />
                    </Td>

                    <Td>
                      <div className="flex justify-end gap-[6px] whitespace-nowrap">
                        <Button
                          variant="neutralDark"
                          onClick={() => setSelectedId(String(l.id))}
                        >
                          Detail
                        </Button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </DataTable>
          )}
        </div>

        <Pagination
          meta={meta}
          noun="listing"
          onPage={(p) => setParam('page', String(p))}
        />
      </Card>

      <Modal
        open={!!detail}
        onClose={closeDetail}
        title={detail?.title ?? ''}
        width={620}
      >
        {detail && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <ListingStatusBadge status={detail.status} />

              <Chip tone={detail.purity === 'pure' ? 'green' : 'neutral'}>
                {PURITY_LABEL[detail.purity]}
              </Chip>

              <Chip>
                {MOISTURE_LABEL[detail.moisture_condition]}
              </Chip>
            </div>

            {detail.description && (
              <p className="text-[14px] leading-[22px] text-[#504442]">
                {detail.description}
              </p>
            )}

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DetailRow label="Penjual / kedai">
                {detail.seller?.business_name ?? detail.seller?.name}
              </DetailRow>

              <DetailRow label="Volume">
                {formatVolume(detail)}
              </DetailRow>

              <DetailRow label="Skema biaya">
                {formatPrice(detail.price_per_kg)}
              </DetailRow>

              <DetailRow label="Pengumpulan terakhir">
                {formatDate(detail.latest_collected_on)}
              </DetailRow>

              <DetailRow label="Lokasi pengambilan">
                <span className="inline-flex items-start gap-1">
                  <MapPinIcon
                    size={14}
                    className="mt-[3px] shrink-0 text-[#79564b]"
                  />
                  {detail.pickup_address}
                </span>
              </DetailRow>

              <DetailRow label="Jadwal pengambilan">
                {formatPickupDays(detail.pickup_days)}
                {formatPickupTime(
                  detail.pickup_time_from,
                  detail.pickup_time_to,
                )
                  ? ` · ${formatPickupTime(
                      detail.pickup_time_from,
                      detail.pickup_time_to,
                    )}`
                  : ''}
              </DetailRow>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
