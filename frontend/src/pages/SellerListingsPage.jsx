import {
    Plus,
    CircleCheck,
    Archive,
    Layers3,
    Coffee,
    Leaf,
    ArrowUpDown,
    Image as ImageIcon,
    MapPin,
    Clock3,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Info,
} from 'lucide-react'

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SellerNavbar from '../components/layout/SellerNavbar'
import api from '../services/api'

// ==========================================
// FORMAT DATA
// ==========================================

function formatPrice(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(value) || 0)
}

function formatKg(value) {
    return `${new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 2,
    }).format(Number(value) || 0)} kg`
}

function formatTime(value) {
    return value ? String(value).slice(0, 5) : '-'
}

function formatDate(value) {
    if (!value) return '-'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return '-'

    return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

// ==========================================
// INFORMASI LISTING
// ==========================================

function getListingStatus(listing) {
    if (listing.status === 'archived') {
        return {
            label: 'Habis / Terambil',
            className: 'bg-[#E9E2D9] text-[#766A5F]',
        }
    }

    if (listing.status !== 'active') {
        return {
            label: 'Nonaktif',
            className: 'bg-[#EEE9E1] text-[#74685B]',
        }
    }

    if (!listing.is_available) {
        return {
            label: 'Stok Habis',
            className: 'bg-[#FFF0E5] text-[#A16A35]',
        }
    }

    return {
        label: 'Aktif',
        className: 'bg-[#E9F4EA] text-[#47664C]',
    }
}

function getPriceLabel(value) {
    const price = Number(value) || 0

    return price === 0
        ? 'Gratis (Donasi Sirkular)'
        : `${formatPrice(price)} / kg`
}

function getCycleLabel(listing) {
    if (listing.moisture_condition === 'dry') {
        return 'Kadar Air Rendah'
    }

    return listing.accumulation_cycle === 'daily'
        ? 'Segar Harian'
        : 'Per Batch'
}

function getPurityLabel(listing) {
    if (listing.purity === 'pure') {
        return 'Murni (100% Bubuk)'
    }

    const materials = {
        paper_filter: 'Filter Kertas',
        tissue: 'Tisu',
        plastic: 'Plastik',
        cup: 'Gelas',
        other: 'Bahan Lain',
    }

    const mixture = (listing.mixture_materials || [])
        .map(item => materials[item] || item)
        .join(', ')

    return mixture
        ? `Campuran (${mixture})`
        : 'Campuran'
}

function getMoistureLabel(value) {
    return value === 'wet'
        ? 'Basah (Segar Mesin)'
        : 'Kering (Jemur Alami)'
}

function getScheduleLabel(days) {
    if (!Array.isArray(days) || days.length === 0) {
        return '-'
    }

    const dayNames = {
        1: 'Sen',
        2: 'Sel',
        3: 'Rab',
        4: 'Kam',
        5: 'Jum',
        6: 'Sab',
        7: 'Min',
    }

    const sorted = [...new Set(days)]
        .sort((a, b) => a - b)

    if (sorted.length === 7) return 'Setiap Hari'

    return sorted
        .map(day => dayNames[day])
        .filter(Boolean)
        .join(', ')
}

function getPrimaryImage(listing) {
    return (
        listing.primary_image_url ||
        listing.images?.find(image => image.is_primary)?.url ||
        listing.images?.[0]?.url ||
        null
    )
}

// ==========================================
// KOMPONEN INFORMASI KECIL
// ==========================================

function DetailItem({ label, children }) {
    return (
        <div className="min-w-0">
            <p className="mb-0.5 text-[10px] leading-4 text-[#76665D] sm:text-[11px]">
                {label}
            </p>

            <p className="break-words text-[11px] font-medium leading-[15px] text-[#361F1A] sm:text-xs">
                {children || '-'}
            </p>
        </div>
    )
}

// ==========================================
// KARTU LISTING HORIZONTAL
// ==========================================

function ListingCard({
    listing,
    onEdit,
    onViewDetail,
    onToggleStatus,
    isUpdatingStatus,
}) {
    const status = getListingStatus(listing)
    const imageUrl = getPrimaryImage(listing)

    const isActive = listing.status === 'active'

    const quantityLabel =
        listing.accumulation_cycle === 'daily'
            ? 'kg / hari'
            : 'kg / batch'

    return (
        <article
            className={`grid grid-cols-1 gap-3 rounded-xl border border-[#F0E7DE] p-3 shadow-[0_3px_14px_rgba(54,31,26,0.035)] transition hover:shadow-[0_5px_18px_rgba(54,31,26,0.07)] sm:grid-cols-[168px_minmax(0,1fr)] sm:gap-4 ${isActive ? 'bg-white' : 'bg-[#FFFCF9]'
                }`}
        >
            {/* FOTO LISTING */}
            <div className="relative aspect-[5/4] overflow-hidden rounded-lg bg-[#F5ECE2] sm:aspect-auto sm:h-[136px]">

                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={
                            listing.images?.find(
                                image => image.is_primary
                            )?.alt_text || listing.title
                        }
                        className={`h-full w-full object-cover ${!isActive ? 'opacity-75' : ''
                            }`}
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-[#A18B7C]">
                        <ImageIcon size={32} />
                        <span className="text-xs">
                            Belum ada foto
                        </span>
                    </div>
                )}

                {/* STATUS */}
                <span
                    className={`absolute left-2 top-2 rounded-full px-2 py-1 text-[10px] font-semibold shadow-sm ${status.className}`}
                >
                    ● {status.label}
                </span>

                {listing.images?.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-1 text-[10px] text-white">
                        {listing.images.length} Foto
                    </span>
                )}
            </div>

            {/* INFORMASI LISTING */}
            <div className="flex min-w-0 flex-col justify-between gap-2">

                {/* TAG */}
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#EAF4E9] px-2 py-1 text-[9px] font-medium text-[#47664C]">
                        {getPriceLabel(listing.price_per_kg)}
                    </span>

                    <span className="rounded-md bg-[#F5ECE2] px-2 py-1 text-[9px] font-medium text-[#79564B]">
                        ◉ {getCycleLabel(listing)}
                    </span>
                </div>

                {/* JUDUL DAN DESKRIPSI */}
                <div>
                    <h2 className={`text-[14px] font-semibold leading-5 text-[#361F1A] ${!isActive ? 'text-[#766A5F]' : ''
                        }`}>
                        {listing.title}
                    </h2>

                    <p className="mt-1 line-clamp-2 text-[10px] leading-[15px] text-[#76665D] sm:text-[11px]">
                        {listing.description || 'Tidak ada deskripsi listing.'}
                    </p>
                </div>

                {/* DETAIL LISTING */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg bg-[#FCF7F1] px-3 py-2.5 sm:grid-cols-3">

                    <DetailItem label="Jumlah Rutin">
                        {formatKg(listing.nominal_quantity_kg)}
                        {' '}
                        / {quantityLabel.split(' / ')[1]}
                    </DetailItem>

                    <DetailItem label="Pemilahan">
                        {getPurityLabel(listing)}
                    </DetailItem>

                    <DetailItem label="Kondisi Ampas">
                        {getMoistureLabel(listing.moisture_condition)}
                    </DetailItem>

                    <DetailItem label="Jadwal Ambil">
                        {getScheduleLabel(listing.pickup_days)}
                    </DetailItem>

                    <DetailItem label="Rentang Waktu">
                        {formatTime(listing.pickup_time_from)}
                        {' - '}
                        {formatTime(listing.pickup_time_to)} WIB
                    </DetailItem>

                    <DetailItem label="Lokasi Penjemputan">
                        <span className="inline-flex items-start gap-1">
                            <MapPin size={11} className="mt-0.5 shrink-0" />
                            {listing.pickup_address}
                        </span>
                    </DetailItem>

                </div>

                {/* TOMBOL AKSI */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">

                    <button
                        type="button"
                        onClick={onViewDetail}
                        className="rounded-md bg-[#4E342E] px-3 py-1.5 text-[10px] font-semibold text-white transition hover:bg-[#361F1A]"
                    >
                        Lihat Detail
                    </button>

                    <button
                        type="button"
                        onClick={onEdit}
                        className="rounded-md bg-[#FAF0E5] px-3 py-1.5 text-[10px] font-semibold text-[#79564B] transition hover:bg-[#F0E3D5]"
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        onClick={onToggleStatus}
                        disabled={isUpdatingStatus}
                        className={`ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[10px] font-medium disabled:cursor-wait disabled:opacity-50 ${isActive
                                ? 'text-[#504442] hover:bg-[#F5ECE2]'
                                : 'bg-[#506B55] text-white hover:bg-[#405844]'
                            }`}
                    >
                        {isUpdatingStatus ? (
                            'Memproses...'
                        ) : isActive ? (
                            <>
                                <Info size={11} />
                                Nonaktifkan
                            </>
                        ) : (
                            <>
                                <RefreshCw size={11} />
                                Aktifkan Kembali
                            </>
                        )}
                    </button>

                </div>

            </div>
        </article>
    )
}

// ==========================================
// HALAMAN LISTING SAYA
// ==========================================


function ListingDetailModal({
    open,
    loading,
    error,
    listing,
    onClose,
}) {
    if (!open) return null

    const images = Array.isArray(listing?.images)
        ? listing.images
        : []

    const contributionLabel = (value) => {
        if (!value) return '-'

        const normalized = String(value).toLowerCase()

        if (['free', 'gratis', 'donation', 'donasi'].includes(normalized)) {
            return 'Gratis (Donasi Sirkular)'
        }

        if (['paid', 'berbayar', 'paid_light'].includes(normalized)) {
            return 'Berbayar Ringan'
        }

        return String(value).replaceAll('_', ' ')
    }

    const details = listing ? [
        {
            label: 'Jumlah Rutin',
            value: formatKg(listing.nominal_quantity_kg),
        },
        {
            label: 'Stok Tersedia',
            value: formatKg(listing.available_quantity_kg),
        },
        {
            label: 'Pemilahan',
            value: getPurityLabel(listing),
        },
        {
            label: 'Kondisi Ampas',
            value: getMoistureLabel(listing.moisture_condition),
        },
        {
            label: 'Skema Kontribusi',
            value: contributionLabel(listing.contribution_scheme),
        },
        {
            label: 'Harga per Kilogram',
            value: listing.price_per_kg != null
                ? `Rp ${Number(listing.price_per_kg).toLocaleString('id-ID')}`
                : '-',
        },
        {
            label: 'Jadwal Pengambilan',
            value: getScheduleLabel(listing.pickup_days),
        },
        {
            label: 'Jam Pengambilan',
            value: `${formatTime(listing.pickup_time_from)} - ${formatTime(listing.pickup_time_to)} WIB`,
        },
        {
            label: 'Status',
            value: listing.status === 'active' ? 'Aktif' : 'Nonaktif',
        },
        {
            label: 'Alamat Pengambilan',
            value: listing.pickup_address || '-',
        },
        {
            label: 'Catatan Lokasi',
            value: listing.pickup_note || '-',
        },
        {
            label: 'Koordinat',
            value: listing.pickup_latitude != null &&
                listing.pickup_longitude != null
                ? `${listing.pickup_latitude}, ${listing.pickup_longitude}`
                : 'Belum tersedia',
        },
    ] : []

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose()
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="listing-detail-title"
                className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-[#FFF8F2] shadow-2xl"
            >
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EFE6DE] bg-white px-6 py-4">
                    <h2
                        id="listing-detail-title"
                        className="text-lg font-bold text-[#361F1A]"
                    >
                        Detail Listing
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg px-3 py-1 text-xl text-[#79564B] hover:bg-[#F5ECE2]"
                        aria-label="Tutup detail"
                    >
                        ×
                    </button>
                </div>

                <div className="space-y-5 p-6">
                    {loading && (
                        <p className="py-12 text-center text-sm text-[#79564B]">
                            Memuat detail listing...
                        </p>
                    )}

                    {error && (
                        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    {listing && !loading && (
                        <>
                            <div>
                                <h3 className="text-xl font-bold text-[#361F1A]">
                                    {listing.title}
                                </h3>

                                <p className="mt-2 text-sm text-[#79564B]">
                                    {listing.description || 'Tidak ada deskripsi.'}
                                </p>
                            </div>

                            {images.length > 0 && (
                                <div>
                                    <h4 className="mb-3 text-sm font-semibold">
                                        Foto Ampas Kopi
                                    </h4>

                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                        {images.map((image) => (
                                            <img
                                                key={image.id}
                                                src={image.url}
                                                alt={image.alt_text || listing.title}
                                                className="aspect-square w-full rounded-xl object-cover"
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {details.map((item) => (
                                    <div
                                        key={item.label}
                                        className="rounded-xl bg-white p-4"
                                    >
                                        <p className="text-xs text-[#927D70]">
                                            {item.label}
                                        </p>

                                        <p className="mt-1 break-words text-sm font-semibold text-[#361F1A]">
                                            {item.value}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                <div className="flex justify-end border-t border-[#EFE6DE] bg-white px-6 py-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg bg-[#4E342E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#361F1A]"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    )
}

function SellerListingsPage() {
    const navigate = useNavigate()
    const [listings, setListings] = useState([])

    const [summary, setSummary] = useState({
        active: 0,
        unavailable: 0,
        total: 0,
    })

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [filter, setFilter] = useState('all')
    const [sortOrder, setSortOrder] = useState('newest')

    const [page, setPage] = useState(1)
    const [lastPage, setLastPage] = useState(1)

    const [refreshKey, setRefreshKey] = useState(0)

    const [detailModalOpen, setDetailModalOpen] = useState(false)
    const [detailListing, setDetailListing] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const [detailError, setDetailError] = useState('')

    const [statusUpdatingId, setStatusUpdatingId] = useState(null)

    // ======================================
    // AMBIL DATA API
    // ======================================

    useEffect(() => {
        let cancelled = false

        async function fetchListings() {
            setLoading(true)
            setError('')

            try {
                const response = await api.get(
                    '/api/v1/seller/listings',
                    {
                        params: { page },
                    }
                )

                if (cancelled) return

                const result = response.data

                setListings(result.data || [])

                setSummary(
                    result.meta?.summary || {
                        active: 0,
                        unavailable: 0,
                        total: 0,
                    }
                )

                setLastPage(result.meta?.last_page || 1)

            } catch (err) {
                if (!cancelled) {
                    console.error('Gagal mengambil listing:', err)

                    setError(
                        err.response?.data?.message ||
                        'Gagal memuat data listing. Periksa koneksi dan coba lagi.'
                    )
                }

            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        fetchListings()

        return () => {
            cancelled = true
        }
    }, [page, refreshKey])

    // ======================================
    // FILTER LISTING
    // ======================================

    const filteredListings = listings.filter((listing) => {
        if (filter === 'active') {
            return listing.status === 'active'
        }

        if (filter === 'unavailable') {
            return listing.status !== 'active'
        }

        return true
    })

    // ======================================
    // SORTING
    // ======================================

    const sortedListings = [...filteredListings].sort((a, b) => {
        const dateA = new Date(a.updated_at).getTime() || 0
        const dateB = new Date(b.updated_at).getTime() || 0

        return sortOrder === 'newest'
            ? dateB - dateA
            : dateA - dateB
    })

    function refreshListings() {
        setRefreshKey(current => current + 1)
    }

    async function handleViewDetail(listing) {
        setDetailModalOpen(true)
        setDetailListing(null)
        setDetailError('')
        setDetailLoading(true)

        try {
            const response = await api.get(
                `/api/v1/seller/listings/${listing.id}`
            )

            setDetailListing(response.data.data)

        } catch (err) {
            console.error('Gagal mengambil detail listing:', err)

            setDetailError(
                err.response?.data?.message ||
                'Gagal mengambil detail listing.'
            )

        } finally {
            setDetailLoading(false)
        }
    }

    async function handleToggleStatus(listing) {
        const nextStatus =
            listing.status === 'active'
                ? 'inactive'
                : 'active'

        const confirmation = window.confirm(
            nextStatus === 'inactive'
                ? `Apakah kamu yakin ingin menonaktifkan listing "${listing.title}"?`
                : `Apakah kamu ingin mengaktifkan kembali listing "${listing.title}"?`
        )

        if (!confirmation) return

        setStatusUpdatingId(listing.id)

        try {
            const response = await api.patch(
                `/api/v1/seller/listings/${listing.id}/status`,
                {
                    status: nextStatus,
                }
            )

            window.alert(
                response.data.message || 'Status listing berhasil diperbarui.'
            )

            refreshListings()

        } catch (err) {
            console.error('Gagal mengubah status listing:', err)

            window.alert(
                err.response?.data?.message ||
                'Gagal mengubah status listing. Silakan coba lagi.'
            )

        } finally {
            setStatusUpdatingId(null)
        }
    }

    // ======================================
    // FILTER MENU
    // ======================================

    const filters = [
        {
            value: 'all',
            label: 'Semua',
            count: summary.total,
        },
        {
            value: 'active',
            label: 'Aktif',
            count: summary.active,
        },
        {
            value: 'unavailable',
            label: 'Habis / Nonaktif',
            count: summary.unavailable,
        },
    ]

    // ======================================
    // RENDER
    // ======================================

    return (
        <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">

            <SellerNavbar />

            <main className="mx-auto w-full max-w-[1500px] px-4 pb-12 pt-7 sm:px-7 lg:px-10">

                {/* HEADER */}
                <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Listing Saya
                        </h1>

                        <p className="mt-1 max-w-2xl text-xs leading-5 text-[#76665D]">
                            Kelola ampas kopi yang kamu tawarkan di EcoBrew
                            untuk didistribusikan ke mitra pengolah dan pegiat kompos.
                        </p>
                    </div>

                    <Link
                        to="/seller/listings/create"
                        className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-[#4E342E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#361F1A] sm:self-center"
                    >
                        <Plus size={15} />
                        Tambah Listing
                    </Link>

                </div>

                {/* ERROR */}
                {error && (
                    <div
                        role="alert"
                        className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center"
                    >
                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={refreshListings}
                            className="inline-flex items-center gap-2 font-semibold"
                        >
                            <RefreshCw size={15} />
                            Coba Lagi
                        </button>
                    </div>
                )}

                {/* STATISTIK */}
                <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">

                    {/* AKTIF */}
                    <div className="rounded-xl border border-[#F1EAE3] bg-white p-4 shadow-[0_3px_12px_rgba(54,31,26,0.035)]">

                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#504442]">
                                Listing Aktif
                            </p>

                            <span className="rounded-md bg-[#E9F4EA] p-1.5 text-[#47664C]">
                                <CircleCheck size={15} />
                            </span>
                        </div>

                        <p className="mt-2 text-3xl font-bold leading-none">
                            {loading ? '...' : summary.active}
                        </p>

                        <span className="mt-2 inline-flex rounded-full bg-[#EAF4E9] px-2 py-1 text-[9px] text-[#47664C]">
                            ● Tersedia untuk pembeli
                        </span>
                    </div>

                    {/* TIDAK AKTIF */}
                    <div className="rounded-xl border border-[#F1EAE3] bg-white p-4 shadow-[0_3px_12px_rgba(54,31,26,0.035)]">

                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#504442]">
                                Tidak Aktif / Habis
                            </p>

                            <span className="rounded-md bg-[#EEE9E1] p-1.5 text-[#74685B]">
                                <Archive size={15} />
                            </span>
                        </div>

                        <p className="mt-2 text-3xl font-bold leading-none">
                            {loading ? '...' : summary.unavailable}
                        </p>

                        <span className="mt-2 inline-flex rounded-full bg-[#F0EAE1] px-2 py-1 text-[9px] text-[#74685B]">
                            ● Selesai / Nonaktif
                        </span>
                    </div>

                    {/* TOTAL */}
                    <div className="rounded-xl border border-[#F1EAE3] bg-white p-4 shadow-[0_3px_12px_rgba(54,31,26,0.035)]">

                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#504442]">
                                Total Listing
                            </p>

                            <span className="rounded-md bg-[#FBECE5] p-1.5 text-[#A16A55]">
                                <Layers3 size={15} />
                            </span>
                        </div>

                        <p className="mt-2 text-3xl font-bold leading-none">
                            {loading ? '...' : summary.total}
                        </p>

                        <span className="mt-2 inline-flex rounded-full bg-[#FBECE5] px-2 py-1 text-[9px] text-[#A16A55]">
                            ◉ Koleksi Sirkular
                        </span>
                    </div>

                </div>

                {/* FILTER DAN SORTING */}
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

                    <div className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-[#F5ECE2] p-1">

                        {filters.map(item => (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => setFilter(item.value)}
                                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[10px] font-semibold transition ${filter === item.value
                                        ? 'bg-[#4E342E] text-white shadow-sm'
                                        : 'text-[#504442] hover:bg-white'
                                    }`}
                            >
                                {item.label} ({item.count})
                            </button>
                        ))}

                    </div>

                    <div className="flex items-center gap-2 text-[10px] text-[#76665D]">

                        <ArrowUpDown size={13} />

                        <span>Diurutkan:</span>

                        <select
                            value={sortOrder}
                            onChange={event => setSortOrder(event.target.value)}
                            className="cursor-pointer border-none bg-transparent font-medium outline-none"
                            aria-label="Urutkan listing"
                        >
                            <option value="newest">
                                Terbaru diperbarui
                            </option>

                            <option value="oldest">
                                Terlama diperbarui
                            </option>
                        </select>

                    </div>

                </div>

                {/* DAFTAR LISTING */}
                <section aria-live="polite">

                    {loading ? (

                        <div className="rounded-xl bg-white px-6 py-16 text-center">

                            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-[#E9DDD2] border-t-[#4E342E]" />

                            <p className="text-xs text-[#76665D]">
                                Memuat data listing EcoBrew...
                            </p>

                        </div>

                    ) : error ? null : sortedListings.length === 0 ? (

                        <div className="rounded-xl bg-white px-6 py-16 text-center shadow-sm">

                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-[#F9EFE4]">
                                <Coffee
                                    size={32}
                                    className="text-[#4E342E]"
                                />
                            </div>

                            <h2 className="mt-5 text-lg font-bold">
                                {summary.total === 0
                                    ? 'Belum Ada Listing'
                                    : 'Tidak Ada Listing Ditemukan'}
                            </h2>

                            <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-[#76665D]">
                                {summary.total === 0
                                    ? 'Kamu belum memiliki penawaran ampas kopi di EcoBrew. Tambahkan listing pertamamu untuk mulai menawarkan ampas kopi.'
                                    : 'Belum ada listing yang sesuai dengan filter yang kamu pilih.'}
                            </p>

                            {summary.total === 0 && (
                                <Link
                                    to="/seller/listings/create"
                                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#4E342E] px-4 py-2.5 text-xs font-semibold text-white"
                                >
                                    <Plus size={15} />
                                    Tambah Listing Pertama
                                </Link>
                            )}

                        </div>

                    ) : (

                        // PENTING:
                        // Satu listing = satu baris horizontal.
                        <div className="flex flex-col gap-3">

                            {sortedListings.map(listing => (
                                <ListingCard
                                    key={listing.id}
                                    listing={listing}
                                    onEdit={() => navigate(`/seller/listings/${listing.id}/edit`)}
                                    onViewDetail={() => handleViewDetail(listing)}
                                    onToggleStatus={() => handleToggleStatus(listing)}
                                    isUpdatingStatus={statusUpdatingId === listing.id}
                                />
                            ))}

                        </div>

                    )}

                </section>

                {/* PAGINATION */}
                {!loading && !error && lastPage > 1 && (
                    <div className="mt-6 flex items-center justify-center gap-4">

                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage(current => current - 1)}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#E9DDD2] bg-white px-3 py-2 text-xs font-medium disabled:opacity-40"
                        >
                            <ChevronLeft size={14} />
                            Sebelumnya
                        </button>

                        <span className="text-xs text-[#504442]">
                            Halaman {page} dari {lastPage}
                        </span>

                        <button
                            type="button"
                            disabled={page >= lastPage}
                            onClick={() => setPage(current => current + 1)}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#E9DDD2] bg-white px-3 py-2 text-xs font-medium disabled:opacity-40"
                        >
                            Selanjutnya
                            <ChevronRight size={14} />
                        </button>

                    </div>
                )}

                {/* TIPS PENGEMASAN */}
                <section className="mt-6 flex flex-col gap-3 rounded-xl bg-[#FAF0E5] p-4 sm:flex-row sm:items-start sm:p-5">

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E9E7D9]">
                        <Leaf size={19} className="text-[#47664C]" />
                    </div>

                    <div className="flex-1">
                        <h3 className="text-xs font-semibold text-[#361F1A]">
                            Tips Pengemasan Ramah Lingkungan
                        </h3>

                        <p className="mt-1 text-[10px] leading-[18px] text-[#76665D] sm:text-[11px]">
                            Simpan ampas dalam ember atau wadah tertutup
                            food-grade agar terhindar dari kontaminasi serangga
                            dan air hujan sebelum diambil oleh pembeli.
                            Ini menjaga kadar nutrisi ampas tetap optimal
                            untuk pengolahan berikutnya.
                        </p>
                    </div>

                    <span className="shrink-0 self-end text-[10px] text-[#79564B]">
                        Panduan SOP →
                    </span>

                </section>

            </main>

            {/* FOOTER */}
            <footer className="border-t border-[#EFE6DE] bg-[#FAF1E7]">

                <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:px-10">

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">

                        <div>
                            <div className="flex items-center gap-2">
                                <img
                                    src="/images/ecobrew-logo.png"
                                    alt="EcoBrew"
                                    className="h-7 w-7 object-contain"
                                />

                                <span className="text-sm font-bold">
                                    EcoBrew
                                </span>
                            </div>

                            <p className="mt-2 max-w-sm text-[10px] leading-[17px] text-[#76665D]">
                                Platform pengelolaan ampas kopi untuk mendukung
                                pemanfaatan kembali dan ekonomi sirkular.
                            </p>
                        </div>

                        <div>
                            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#79564B]">
                                Navigasi Cepat
                            </h3>

                            <div className="flex flex-col gap-1.5 text-[10px] text-[#76665D]">
                                <Link to="/seller/listings">Listing Saya</Link>
                                <span>Pesanan</span>
                                <span>Profil</span>
                            </div>
                        </div>

                        <div>
                            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#79564B]">
                                Komitmen Sirkular
                            </h3>

                            <div className="rounded-lg bg-[#F4EADD] p-3 text-[10px] leading-[17px] text-[#76665D]">
                                <Leaf size={12} className="mb-1 text-[#47664C]" />

                                Mendukung pemanfaatan kembali sumber daya
                                dan SDGs 12: Responsible Consumption and Production.
                            </div>
                        </div>

                    </div>

                    <div className="mt-5 flex flex-col justify-between gap-2 rounded-lg bg-[#F5ECE2] px-3 py-2 text-[9px] text-[#76665D] sm:flex-row sm:items-center">
                        <span>
                            © 2026 EcoBrew. Seluruh hak cipta dilindungi.
                        </span>

                        <span className="text-[#47664C]">
                            ● Area Mitra Penjual Aktif
                        </span>
                    </div>

                </div>

            </footer>

            <ListingDetailModal
                open={detailModalOpen}
                loading={detailLoading}
                error={detailError}
                listing={detailListing}
                onClose={() => setDetailModalOpen(false)}
            />

        </div>
    )
}

export default SellerListingsPage
