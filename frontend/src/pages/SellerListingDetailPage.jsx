import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    CalendarDays,
    CalendarClock,
    CheckCircle2,
    Clock3,
    Coffee,
    Info,
    Pencil,
    Leaf,
    MapPin,
    Package,
    RefreshCw,
    ShieldCheck,
    Sprout,
    UserRound,
    X,
    XCircle,
} from 'lucide-react'

import SellerNavbar from '../components/layout/SellerNavbar'
import api from '../services/api'

// ==========================================
// FORMAT DAN LABEL
// ==========================================

function formatNumber(value) {
    return new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 2,
    }).format(Number(value) || 0)
}

function formatKg(value) {
    return `${formatNumber(value)} kg`
}

function formatPrice(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(value) || 0)
}

function formatTime(value) {
    return value ? String(value).slice(0, 5) : '-'
}

function formatDate(value) {
    if (!value) return '-'

    const dateOnly = String(value).slice(0, 10)
    const date = new Date(`${dateOnly}T00:00:00+07:00`)

    if (Number.isNaN(date.getTime())) return '-'

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(date)
}

function formatDateTime(value) {
    if (!value) return '-'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return '-'

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date)
}

function toDateTimeLocalJakarta(value) {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(date)

    const part = (type) => parts.find(item => item.type === type)?.value || ''

    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`
}

function toJakartaIso(value) {
    if (!value) return ''

    // Input datetime-local diperlakukan sebagai waktu WIB (UTC+7),
    // bukan mengikuti zona waktu perangkat pengguna.
    const date = new Date(`${value}:00+07:00`)

    return Number.isNaN(date.getTime())
        ? ''
        : date.toISOString()
}

function getPurityLabel(listing) {
    if (listing?.purity === 'pure') {
        return 'Murni (100% Bubuk Kopi)'
    }

    const materials = {
        paper_filter: 'Filter Kertas',
        tissue: 'Tisu',
        plastic: 'Plastik',
        cup: 'Gelas',
        other: 'Bahan Lain',
    }

    const mixture = (listing?.mixture_materials || [])
        .map(item => materials[item] || item)
        .join(', ')

    return mixture ? `Campuran (${mixture})` : 'Campuran'
}

function getMoistureLabel(listing) {
    if (listing?.moisture_condition === 'wet') {
        return 'Basah (Segar)'
    }

    if (listing?.moisture_condition === 'dry') {
        return 'Kering (Jemur / Oven)'
    }

    return 'Belum dicatat'
}

function getScheduleLabel(days) {
    if (!Array.isArray(days) || days.length === 0) {
        return 'Belum ditentukan'
    }

    const dayNames = {
        1: 'Senin',
        2: 'Selasa',
        3: 'Rabu',
        4: 'Kamis',
        5: 'Jumat',
        6: 'Sabtu',
        7: 'Minggu',
    }

    const sorted = [...new Set(days.map(Number))]
        .sort((a, b) => a - b)

    if (sorted.length === 7) return 'Setiap hari'

    return sorted.map(day => dayNames[day]).filter(Boolean).join(', ')
}

function getContributionLabel(listing) {
    if (Number(listing?.price_per_kg || 0) === 0) {
        return 'Gratis (Donasi Sirkular)'
    }

    return 'Berbayar Ringan'
}

function getListingStatus(listing) {
    if (listing?.status === 'archived') {
        return {
            label: 'Habis / Terarsip',
            className: 'bg-[#EEE8E0] text-[#76665D]',
        }
    }

    if (listing?.status !== 'active') {
        return {
            label: 'Nonaktif',
            className: 'bg-[#EEE8E0] text-[#76665D]',
        }
    }

    if (!listing?.is_available && Number(listing?.available_quantity_kg || 0) <= 0) {
        return {
            label: 'Stok Habis',
            className: 'bg-[#FFF0E5] text-[#A16A35]',
        }
    }

    return {
        label: 'Aktif',
        className: 'bg-[#E8F2E7] text-[#47664C]',
    }
}

function getBuyerName(order) {
    return order?.buyer?.name || 'Pembeli EcoBrew'
}

function getUsageLabel(profile) {
    if (!profile) return 'Belum tersedia'
    if (typeof profile === 'string') return profile

    return (
        profile.name ||
        profile.title ||
        profile.label ||
        profile.usage_name ||
        profile.purpose ||
        'Belum tersedia'
    )
}

function getPrimaryImage(images) {
    return (
        images?.find(image => image.is_primary)?.url ||
        images?.[0]?.url ||
        null
    )
}

function getApiError(error, fallback) {
    const validationErrors = error.response?.data?.errors
    const firstValidationError = validationErrors
        ? Object.values(validationErrors)[0]?.[0]
        : null

    return (
        firstValidationError ||
        error.response?.data?.message ||
        fallback
    )
}

// ==========================================
// KOMPONEN KECIL
// ==========================================

function SpecItem({ icon: Icon, label, value, note }) {
    return (
        <div className="flex min-w-0 gap-3 rounded-xl bg-[#FBF5ED] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0E5D8] text-[#79564B]">
                <Icon size={18} />
            </div>

            <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9A8578]">
                    {label}
                </p>
                <p className="mt-1 break-words text-sm font-semibold text-[#361F1A]">
                    {value || '-'}
                </p>
                {note && (
                    <p className="mt-1 text-[10px] leading-4 text-[#927D70]">
                        {note}
                    </p>
                )}
            </div>
        </div>
    )
}

function RequestCard({ order, availableQuantity, processing, onAccept, onReject }) {
    const requestedQuantity = Number(order.requested_quantity_kg || 0)
    const hasEnoughStock = requestedQuantity <= Number(availableQuantity || 0)

    return (
        <article className="rounded-2xl border border-[#F0E7DE] bg-[#FBF3E8] p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0E5D8] text-[#79564B]">
                        <UserRound size={18} />
                    </div>

                    <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[#361F1A]">
                            {getBuyerName(order)}
                        </h3>
                        <p className="mt-0.5 text-[10px] text-[#927D70]">
                            Permintaan {order.request_code || `ORD-${order.id}`}
                        </p>
                    </div>
                </div>

                <span className="shrink-0 rounded-full bg-[#F8E3D9] px-2.5 py-1 text-[10px] font-semibold text-[#A05D49]">
                    Menunggu
                </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-white p-3">
                <div>
                    <p className="text-[10px] text-[#9A8578]">Kuantitas</p>
                    <p className="mt-1 text-lg font-bold text-[#361F1A]">
                        {formatKg(order.requested_quantity_kg)}
                    </p>
                </div>

                <div>
                    <p className="text-[10px] text-[#9A8578]">Usulan jadwal</p>
                    <p className="mt-1 text-xs font-semibold text-[#504442]">
                        {formatDate(order.requested_pickup_date)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#8D7770]">
                        {order.requested_time_from && order.requested_time_to
                            ? `${formatTime(order.requested_time_from)}–${formatTime(order.requested_time_to)} WIB`
                            : order.requested_time_from
                                ? `Mulai ${formatTime(order.requested_time_from)} WIB`
                                : 'Waktu belum ditentukan'}
                    </p>
                </div>
            </div>

            <div className="mt-3 space-y-2">
                <p className="flex items-start gap-2 text-xs leading-5 text-[#65544D]">
                    <Sprout size={14} className="mt-0.5 shrink-0 text-[#47664C]" />
                    <span>
                        <strong>Tujuan:</strong> {getUsageLabel(order.usage_profile)}
                    </span>
                </p>

                {order.buyer_note && (
                    <div className="rounded-lg bg-white/80 p-3">
                        <p className="text-[10px] font-semibold text-[#79564B]">
                            Catatan Pembeli
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#65544D]">
                            {order.buyer_note}
                        </p>
                    </div>
                )}
            </div>

            {!hasEnoughStock && (
                <p className="mt-3 rounded-lg bg-[#FFF0ED] p-2.5 text-[10px] leading-4 text-[#A64C43]">
                    Stok tersedia hanya {formatKg(availableQuantity)}. Jumlah permintaan belum dapat dipenuhi.
                </p>
            )}

            <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-2">
                <button
                    type="button"
                    disabled={processing}
                    onClick={() => onReject(order)}
                    className="rounded-xl border border-[#E7D9CB] bg-white px-4 py-2.5 text-xs font-semibold text-[#79564B] transition hover:bg-[#F8EDE4] disabled:cursor-wait disabled:opacity-50"
                >
                    Tolak
                </button>

                <button
                    type="button"
                    disabled={processing || !hasEnoughStock}
                    onClick={() => onAccept(order)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4E342E] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#361F1A] disabled:cursor-wait disabled:opacity-50"
                >
                    <CheckCircle2 size={14} />
                    {processing
                        ? 'Memproses...'
                        : hasEnoughStock
                            ? 'Terima & Jadwalkan'
                            : 'Stok Tidak Cukup'}
                </button>
            </div>
        </article>
    )
}

// ==========================================
// HALAMAN DETAIL LISTING PENJUAL
// ==========================================

function SellerListingDetailPage() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [listing, setListing] = useState(null)
    const [orders, setOrders] = useState([])
    const [pendingCount, setPendingCount] = useState(0)

    const [loading, setLoading] = useState(true)
    const [ordersLoading, setOrdersLoading] = useState(true)
    const [error, setError] = useState('')
    const [ordersError, setOrdersError] = useState('')
    const [notice, setNotice] = useState('')

    const [refreshKey, setRefreshKey] = useState(0)
    const [processingId, setProcessingId] = useState(null)
    const [statusUpdating, setStatusUpdating] = useState(false)

    const [activeImage, setActiveImage] = useState(null)
    const [dialog, setDialog] = useState(null)
    const [rejectionReason, setRejectionReason] = useState('')
    const [scheduleForm, setScheduleForm] = useState({
        confirmed_start_at: '',
        confirmed_end_at: '',
        confirmed_handoff_point: '',
        seller_instructions: '',
    })
    const [actionError, setActionError] = useState('')

    useEffect(() => {
        let cancelled = false

        async function fetchListing() {
            setLoading(true)
            setError('')

            try {
                const response = await api.get(
                    `/api/v1/seller/listings/${id}`
                )

                if (!cancelled) {
                    setListing(response.data?.data || null)
                    setActiveImage(null)
                }
            } catch (err) {
                if (!cancelled) {
                    setError(getApiError(err, 'Gagal memuat detail listing.'))
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        async function fetchIncomingOrders() {
            setOrdersLoading(true)
            setOrdersError('')

            try {
                const response = await api.get('/api/v1/seller/orders', {
                    params: {
                        listing_id: id,
                        status: 'pending',
                        per_page: 50,
                        sort: 'newest',
                    },
                })

                if (!cancelled) {
                    setOrders(Array.isArray(response.data?.data) ? response.data.data : [])
                    setPendingCount(
                        Number(response.data?.meta?.summary?.pending ?? response.data?.meta?.total ?? 0)
                    )
                }
            } catch (err) {
                if (!cancelled) {
                    setOrdersError(getApiError(err, 'Gagal memuat permintaan masuk.'))
                }
            } finally {
                if (!cancelled) setOrdersLoading(false)
            }
        }

        fetchListing()
        fetchIncomingOrders()

        return () => {
            cancelled = true
        }
    }, [id, refreshKey])

    const images = useMemo(
        () => (Array.isArray(listing?.images) ? listing.images : []),
        [listing]
    )

    const heroImage = activeImage || getPrimaryImage(images)

    const batches = Array.isArray(listing?.batches) ? listing.batches : []
    const totalDistributed = batches.length > 0
        ? batches.reduce(
            (total, batch) => total + Number(batch.quantity_distributed_kg || 0),
            0
        )
        : Number(listing?.total_distributed_quantity_kg || 0)

    const latestBatch = batches[0] || null
    const status = getListingStatus(listing)
    const isActive = listing?.status === 'active'
    const availableQuantity = Number(listing?.available_quantity_kg || 0)
    const nominalQuantity = Number(listing?.nominal_quantity_kg || 0)
    const quantityCycle = listing?.accumulation_cycle === 'daily'
        ? 'per hari'
        : 'per batch'

    function refreshPage() {
        setRefreshKey(value => value + 1)
    }

    function openScheduleDialog(order) {
        const requestedDate = order.requested_pickup_date
            ? String(order.requested_pickup_date).slice(0, 10)
            : ''

        const requestedStartTime = formatTime(order.requested_time_from) || '17:00'
        const requestedEndTime = formatTime(order.requested_time_to) || '18:00'

        setScheduleForm({
            confirmed_start_at:
                toDateTimeLocalJakarta(order.confirmed_start_at) ||
                (requestedDate ? `${requestedDate}T${requestedStartTime}` : ''),
            confirmed_end_at:
                toDateTimeLocalJakarta(order.confirmed_end_at) ||
                (requestedDate ? `${requestedDate}T${requestedEndTime}` : ''),
            confirmed_handoff_point:
                order.confirmed_handoff_point ||
                order.listing?.pickup_address ||
                listing?.pickup_address ||
                '',
            seller_instructions:
                order.seller_instructions ||
                listing?.pickup_note ||
                '',
        })

        setActionError('')
        setDialog({ type: 'schedule', order })
    }

    async function handleAcceptAndSchedule(order) {
        setProcessingId(order.id)
        setActionError('')
        setError('')
        setNotice('')

        try {
            const response = await api.post(
                `/api/v1/seller/orders/${order.id}/accept`,
                {}
            )

            const acceptedOrder = response.data?.data || order

            setNotice('Permintaan berhasil diterima. Silakan konfirmasi jadwal penjemputan.')
            setOrders(current => current.filter(item => item.id !== order.id))
            setPendingCount(current => Math.max(0, current - 1))
            openScheduleDialog(acceptedOrder)
            setRefreshKey(value => value + 1)
        } catch (err) {
            setOrdersError(getApiError(err, 'Gagal menerima permintaan. Periksa kembali ketersediaan stok.'))
        } finally {
            setProcessingId(null)
        }
    }

    function openRejectDialog(order) {
        setRejectionReason('')
        setActionError('')
        setDialog({ type: 'reject', order })
    }

    async function handleRejectSubmit(event) {
        event.preventDefault()

        if (!dialog?.order) return

        if (rejectionReason.trim().length < 3) {
            setActionError('Alasan penolakan minimal 3 karakter.')
            return
        }

        const orderId = dialog.order.id
        setProcessingId(orderId)
        setActionError('')

        try {
            const response = await api.post(
                `/api/v1/seller/orders/${orderId}/reject`,
                { rejection_reason: rejectionReason.trim() }
            )

            setDialog(null)
            setNotice(response.data?.message || 'Permintaan berhasil ditolak.')
            setRefreshKey(value => value + 1)
        } catch (err) {
            setActionError(getApiError(err, 'Gagal menolak permintaan.'))
        } finally {
            setProcessingId(null)
        }
    }

    async function handleScheduleSubmit(event) {
        event.preventDefault()

        if (!dialog?.order) return

        const startAt = toJakartaIso(scheduleForm.confirmed_start_at)
        const endAt = toJakartaIso(scheduleForm.confirmed_end_at)

        if (!startAt || !endAt) {
            setActionError('Lengkapi tanggal dan waktu penjemputan dengan benar.')
            return
        }

        if (new Date(startAt).getTime() < Date.now()) {
            setActionError('Waktu mulai penjemputan tidak boleh berada di masa lalu.')
            return
        }

        if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
            setActionError('Waktu selesai harus lebih akhir daripada waktu mulai.')
            return
        }

        const orderId = dialog.order.id
        setProcessingId(orderId)
        setActionError('')

        try {
            const response = await api.patch(
                `/api/v1/seller/orders/${orderId}/schedule`,
                {
                    ...scheduleForm,
                    confirmed_start_at: startAt,
                    confirmed_end_at: endAt,
                }
            )

            setDialog(null)
            setNotice(response.data?.message || 'Jadwal penjemputan berhasil disimpan.')
            setRefreshKey(value => value + 1)
        } catch (err) {
            setActionError(getApiError(
                err,
                'Gagal menyimpan jadwal. Periksa kembali tanggal dan waktu.'
            ))
        } finally {
            setProcessingId(null)
        }
    }

    async function handleToggleStatus() {
        if (!listing || !['active', 'inactive'].includes(listing.status)) return

        const nextStatus = isActive ? 'inactive' : 'active'
        const confirmed = window.confirm(
            nextStatus === 'inactive'
                ? `Nonaktifkan listing "${listing.title}" sementara?`
                : `Aktifkan kembali listing "${listing.title}"?`
        )

        if (!confirmed) return

        setStatusUpdating(true)
        setError('')
        setNotice('')

        try {
            const response = await api.patch(
                `/api/v1/seller/listings/${id}/status`,
                { status: nextStatus }
            )

            setNotice(response.data?.message || 'Status listing berhasil diperbarui.')
            setRefreshKey(value => value + 1)
        } catch (err) {
            setError(getApiError(err, 'Gagal memperbarui status listing.'))
        } finally {
            setStatusUpdating(false)
        }
    }

    if (loading && !listing) {
        return (
            <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">
                <SellerNavbar />
                <main className="mx-auto flex min-h-[60vh] max-w-[1500px] items-center justify-center px-4">
                    <div className="text-center">
                        <RefreshCw size={30} className="mx-auto animate-spin text-[#79564B]" />
                        <p className="mt-3 text-sm text-[#8D7770]">Memuat detail listing...</p>
                    </div>
                </main>
            </div>
        )
    }

    if ((error || !listing) && !loading) {
        return (
            <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">
                <SellerNavbar />
                <main className="mx-auto max-w-3xl px-4 py-12 text-center">
                    <div className="rounded-2xl border border-[#F0E7DE] bg-white p-8">
                        <Info size={30} className="mx-auto text-[#A16A35]" />
                        <h1 className="mt-4 text-lg font-bold">Detail listing tidak dapat dibuka</h1>
                        <p className="mt-2 text-sm text-[#8D7770]">{error}</p>
                        <div className="mt-6 flex justify-center gap-3">
                            <button
                                type="button"
                                onClick={() => navigate('/seller/listings')}
                                className="rounded-xl border border-[#E8DDD2] px-4 py-2.5 text-xs font-semibold text-[#79564B]"
                            >
                                Kembali ke Listing Saya
                            </button>
                            <button
                                type="button"
                                onClick={refreshPage}
                                className="rounded-xl bg-[#4E342E] px-4 py-2.5 text-xs font-semibold text-white"
                            >
                                Coba Lagi
                            </button>
                        </div>
                    </div>
                </main>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">
            <SellerNavbar />

            <main className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-7 sm:px-7 lg:px-10">
                <Link
                    to="/seller/listings"
                    className="inline-flex items-center gap-2 text-xs font-medium text-[#8D7770] transition hover:text-[#4E342E]"
                >
                    <ArrowLeft size={14} />
                    Kembali ke Listing Saya
                </Link>

                {/* Header listing */}
                <section className="mt-4 rounded-2xl bg-gradient-to-r from-[#F8EFE2] via-[#F7F4EB] to-[#F1F5EE] p-5 sm:p-7">
                    <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className={`rounded-full px-3 py-1 text-[10px] font-semibold ${status.className}`}>
                                    {status.label}
                                </span>
                                <span className="rounded-full bg-white/80 px-3 py-1 text-[10px] font-medium text-[#79564B]">
                                    {getContributionLabel(listing)}
                                </span>
                                <span className="text-[10px] text-[#9A8578]">
                                    Diperbarui {formatDateTime(listing.updated_at)}
                                </span>
                            </div>

                            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#361F1A] sm:text-3xl">
                                {listing.title}
                            </h1>
                            <p className="mt-2 flex items-center gap-2 text-xs text-[#79564B]">
                                <Coffee size={14} />
                                {listing.seller?.business_name || 'Usaha penjual'}
                                <span className="text-[#B7A596]">•</span>
                                Batch pengambilan ampas kopi
                            </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                            <Link
                                to={`/seller/listings/${id}/edit`}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4E342E] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#361F1A]"
                            >
                                <Pencil size={15} />
                                Edit Listing
                            </Link>

                            {['active', 'inactive'].includes(listing.status) && (
                                <button
                                    type="button"
                                    onClick={handleToggleStatus}
                                    disabled={statusUpdating}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5D8CC] bg-white px-4 py-3 text-xs font-semibold text-[#79564B] transition hover:bg-[#F8F0E7] disabled:opacity-50"
                                >
                                    {statusUpdating ? (
                                        <RefreshCw size={14} className="animate-spin" />
                                    ) : (
                                        <XCircle size={14} />
                                    )}
                                    {statusUpdating
                                        ? 'Memproses...'
                                        : isActive
                                            ? 'Nonaktifkan Sementara'
                                            : 'Aktifkan Kembali'}
                                </button>
                            )}
                        </div>
                    </div>
                </section>

                {notice && (
                    <div role="status" className="mt-5 flex items-start gap-2 rounded-xl border border-[#D5E7D5] bg-[#EDF6ED] p-3 text-xs text-[#47664C]">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                        <p className="flex-1">{notice}</p>
                        <button type="button" onClick={() => setNotice('')} aria-label="Tutup notifikasi">
                            <X size={14} />
                        </button>
                    </div>
                )}

                {error && (
                    <div role="alert" className="mt-5 rounded-xl border border-[#F0D3CE] bg-[#FFF0ED] p-3 text-xs text-[#A64C43]">
                        {error}
                    </div>
                )}

                <div className="mt-6 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
                    {/* Kolom kiri: detail listing */}
                    <div className="min-w-0 space-y-5">
                        <section className="overflow-hidden rounded-2xl border border-[#F0E7DE] bg-white shadow-[0_3px_14px_rgba(54,31,26,0.035)]">
                            <div className="relative h-[250px] bg-[#E9DED0] sm:h-[340px]">
                                {heroImage ? (
                                    <img
                                        src={heroImage}
                                        alt={listing.title}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full flex-col items-center justify-center text-[#9A8578]">
                                        <Coffee size={42} />
                                        <p className="mt-3 text-xs">Foto listing belum tersedia</p>
                                    </div>
                                )}

                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-5 pt-16 text-white">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/75">
                                        Kualitas ampas kopi
                                    </p>
                                    <p className="mt-1 text-lg font-semibold">
                                        {getPurityLabel(listing)}
                                    </p>
                                    <p className="mt-1 text-[11px] text-white/85">
                                        {getMoistureLabel(listing)}
                                        {listing.moisture_percent != null
                                            ? ` • Kadar air ${formatNumber(listing.moisture_percent)}%`
                                            : ''}
                                    </p>
                                </div>
                            </div>

                            {images.length > 1 && (
                                <div className="flex gap-2 overflow-x-auto p-3">
                                    {images.map(image => (
                                        <button
                                            key={image.id}
                                            type="button"
                                            onClick={() => setActiveImage(image.url)}
                                            className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${heroImage === image.url ? 'border-[#4E342E]' : 'border-transparent'}`}
                                        >
                                            <img
                                                src={image.url}
                                                alt={image.alt_text || listing.title}
                                                className="h-full w-full object-cover"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="rounded-2xl border border-[#F0E7DE] bg-white p-5 shadow-[0_3px_14px_rgba(54,31,26,0.035)] sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-base font-bold text-[#361F1A]">
                                        Spesifikasi Ampas Kopi
                                    </h2>
                                    <p className="mt-1 text-[11px] text-[#9A8578]">
                                        Informasi berdasarkan data listing dan batch stok.
                                    </p>
                                </div>
                                <span className="rounded-full bg-[#F3EEE5] px-3 py-1 text-[10px] font-medium text-[#79564B]">
                                    Data listing
                                </span>
                            </div>

                            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <SpecItem
                                    icon={Package}
                                    label="Stok tersedia"
                                    value={formatKg(availableQuantity)}
                                    note={`Jumlah rutin ${formatKg(nominalQuantity)} ${quantityCycle}`}
                                />
                                <SpecItem
                                    icon={ShieldCheck}
                                    label="Tingkat pemilahan"
                                    value={getPurityLabel(listing)}
                                    note="Komposisi material ampas"
                                />
                                <SpecItem
                                    icon={Coffee}
                                    label="Kondisi ampas"
                                    value={getMoistureLabel(listing)}
                                    note={listing.moisture_percent != null
                                        ? `Kadar air ${formatNumber(listing.moisture_percent)}%`
                                        : 'Persentase kadar air belum dicatat'}
                                />
                                <SpecItem
                                    icon={CalendarDays}
                                    label="Batch terbaru"
                                    value={latestBatch ? formatDate(latestBatch.collected_on) : 'Belum tersedia'}
                                    note={latestBatch
                                        ? `Total batch ${formatKg(latestBatch.quantity_total_kg)}`
                                        : 'Belum ada catatan batch'}
                                />
                                <SpecItem
                                    icon={CalendarClock}
                                    label="Jadwal pengambilan"
                                    value={getScheduleLabel(listing.pickup_days)}
                                    note="Hari operasional penjemputan"
                                />
                                <SpecItem
                                    icon={Clock3}
                                    label="Waktu pengambilan"
                                    value={`${formatTime(listing.pickup_time_from)}–${formatTime(listing.pickup_time_to)} WIB`}
                                    note="Ikuti jadwal yang disepakati"
                                />
                                <SpecItem
                                    icon={Leaf}
                                    label="Skema kontribusi"
                                    value={getContributionLabel(listing)}
                                    note={Number(listing.price_per_kg || 0) > 0
                                        ? `${formatPrice(listing.price_per_kg)} per kg`
                                        : 'Tidak dikenakan biaya listing'}
                                />
                                <SpecItem
                                    icon={MapPin}
                                    label="Lokasi penjemputan"
                                    value={listing.pickup_address}
                                    note="Lokasi yang terdaftar pada listing"
                                />
                            </div>
                        </section>

                        <section className="rounded-2xl bg-[#F4EFE4] p-5 sm:p-6">
                            <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E3E8DA] text-[#47664C]">
                                    <MapPin size={18} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-[#361F1A]">
                                        Titik Temu Pengambilan
                                    </h2>
                                    <p className="mt-1 text-xs leading-5 text-[#65544D]">
                                        {listing.pickup_note || 'Belum ada catatan khusus untuk titik temu pengambilan.'}
                                    </p>
                                    <p className="mt-2 text-xs font-semibold text-[#79564B]">
                                        {listing.pickup_address || 'Alamat belum tersedia'}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-2xl border border-[#E5E9DF] bg-[#F1F4EF] p-5 sm:p-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0E9DE] text-[#47664C]">
                                    <Leaf size={19} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-[#29452E]">
                                        Dampak Sirkular Listing
                                    </h2>
                                    <p className="text-[10px] text-[#71806D]">
                                        Akumulasi penyaluran yang tercatat
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#71806D]">
                                        Ampas kopi tersalurkan
                                    </p>
                                    <p className="mt-1 text-3xl font-bold text-[#29452E]">
                                        {formatKg(totalDistributed)}
                                    </p>
                                </div>
                                <p className="max-w-xs text-[10px] leading-4 text-[#71806D]">
                                    Dihitung dari jumlah ampas pada batch listing ini yang telah tercatat dalam penyelesaian pesanan.
                                </p>
                            </div>
                        </section>
                    </div>

                    {/* Kolom kanan: permintaan masuk */}
                    <aside className="space-y-5">
                        <section className="rounded-2xl border border-[#F0E7DE] bg-white p-5 shadow-[0_3px_14px_rgba(54,31,26,0.035)] sm:p-6">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-base font-bold text-[#361F1A]">
                                        Permintaan Masuk
                                        <span className="ml-2 rounded-full bg-[#F3E9DE] px-2 py-0.5 text-[10px] text-[#79564B]">
                                            {pendingCount}
                                        </span>
                                    </h2>
                                    <p className="mt-1 text-[11px] text-[#9A8578]">
                                        Pembeli yang menunggu konfirmasi untuk listing ini.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={refreshPage}
                                    disabled={ordersLoading}
                                    aria-label="Segarkan permintaan"
                                    className="rounded-lg p-2 text-[#79564B] transition hover:bg-[#F8F1E9] disabled:opacity-50"
                                >
                                    <RefreshCw size={15} className={ordersLoading ? 'animate-spin' : ''} />
                                </button>
                            </div>

                            {ordersError ? (
                                <div role="alert" className="mt-5 rounded-xl bg-[#FFF0ED] p-4 text-xs text-[#A64C43]">
                                    <p>{ordersError}</p>
                                    <button
                                        type="button"
                                        onClick={refreshPage}
                                        className="mt-3 font-semibold underline underline-offset-2"
                                    >
                                        Coba muat ulang
                                    </button>
                                </div>
                            ) : ordersLoading ? (
                                <div className="flex min-h-[180px] items-center justify-center text-xs text-[#9A8578]">
                                    <RefreshCw size={18} className="mr-2 animate-spin" />
                                    Memuat permintaan...
                                </div>
                            ) : orders.length === 0 ? (
                                <div className="mt-5 rounded-xl bg-[#FBF7F1] px-5 py-10 text-center">
                                    <Package size={30} className="mx-auto text-[#B7A596]" />
                                    <h3 className="mt-3 text-sm font-semibold text-[#504442]">
                                        Belum ada permintaan masuk
                                    </h3>
                                    <p className="mt-1 text-xs leading-5 text-[#9A8578]">
                                        Permintaan dari pembeli untuk listing ini akan muncul di sini.
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-5 space-y-4">
                                    {orders.map(order => (
                                        <RequestCard
                                            key={order.id}
                                            order={order}
                                            availableQuantity={availableQuantity}
                                            processing={processingId === order.id}
                                            onAccept={handleAcceptAndSchedule}
                                            onReject={openRejectDialog}
                                        />
                                    ))}
                                </div>
                            )}

                            <Link
                                to={`/seller/orders?listing_id=${id}`}
                                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#F1E8DC] px-4 py-3 text-xs font-semibold text-[#5E4339] transition hover:bg-[#E9DDCF]"
                            >
                                Lihat Semua Pesanan
                                <ArrowLeft size={13} className="rotate-180" />
                            </Link>
                        </section>

                        <section className="rounded-2xl bg-[#F5EFE5] p-5">
                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E3EBDD] text-[#47664C]">
                                    <ShieldCheck size={17} />
                                </div>
                                <h2 className="text-sm font-bold text-[#361F1A]">
                                    Protokol Wadah Mandiri (BYOB)
                                </h2>
                            </div>
                            <p className="mt-3 text-xs leading-5 text-[#6B5B52]">
                                Pastikan penerima membawa wadah sendiri untuk mengurangi timbulan plastik sekali pakai. Konfirmasikan kuantitas dan kondisi ampas sebelum penyerahan.
                            </p>
                        </section>
                    </aside>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-[#EFE6DE] bg-[#FAF1E7]">
                <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-7 lg:px-10">
                    <div className="grid grid-cols-1 gap-7 md:grid-cols-[1.4fr_0.7fr_0.9fr]">
                        <div>
                            <div className="flex items-center gap-2">
                                <img src="/images/ecobrew-logo.png" alt="Logo EcoBrew" className="h-8 w-8 object-contain" />
                                <span className="text-lg font-bold text-[#361F1A]">EcoBrew</span>
                            </div>
                            <p className="mt-2 max-w-sm text-xs leading-5 text-[#76665D]">
                                Platform pengelolaan ampas kopi untuk mendukung pemanfaatan kembali dan ekonomi sirkular.
                            </p>
                        </div>

                        <div>
                            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#79564B]">
                                Navigasi Cepat
                            </h3>
                            <div className="space-y-2 text-xs text-[#76665D]">
                                <p><Link to="/seller/listings" className="hover:text-[#361F1A]">Listing Saya</Link></p>
                                <p><Link to="/seller/orders" className="hover:text-[#361F1A]">Pesanan</Link></p>
                                <p><Link to="/seller/profile" className="hover:text-[#361F1A]">Profil</Link></p>
                            </div>
                        </div>

                        <div>
                            <h3 className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#79564B]">
                                Komitmen Sirkular
                            </h3>
                            <div className="rounded-xl bg-[#F4EADD] p-3 text-[10px] leading-[17px] text-[#76665D]">
                                <Leaf size={13} className="mb-1 text-[#47664C]" />
                                Mendukung pemanfaatan kembali sumber daya dan SDGs 12: Responsible Consumption and Production.
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 flex flex-col justify-between gap-2 rounded-lg bg-[#F5ECE2] px-3 py-3 text-[10px] text-[#76665D] sm:flex-row sm:items-center">
                        <span>© 2026 EcoBrew. Seluruh hak cipta dilindungi.</span>
                        <span className="text-[#47664C]">● Area Mitra Penjual Aktif</span>
                    </div>
                </div>
            </footer>

            {/* Modal penjadwalan */}
            {dialog?.type === 'schedule' && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[#261A16]/50 p-4">
                    <form
                        onSubmit={handleScheduleSubmit}
                        className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-base font-bold text-[#361F1A]">
                                    Atur Jadwal Penjemputan
                                </h2>
                                <p className="mt-1 text-[11px] text-[#9A8578]">
                                    {dialog.order.request_code || `ORD-${dialog.order.id}`}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg p-2 text-[#9A7965] hover:bg-[#F7F1EB]"
                                aria-label="Tutup modal"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="mt-4 rounded-xl bg-[#F5F8F2] p-3 text-xs leading-5 text-[#536B50]">
                            Permintaan telah diterima dan stok sudah direservasi. Tentukan jadwal final sebelum penjemputan dilakukan.
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-semibold text-[#504442]">
                                    Waktu Mulai (WIB)
                                </label>
                                <input
                                    type="datetime-local"
                                    required
                                    value={scheduleForm.confirmed_start_at}
                                    onChange={event => setScheduleForm(current => ({
                                        ...current,
                                        confirmed_start_at: event.target.value,
                                    }))}
                                    className="mt-2 w-full rounded-xl border border-[#E8DDD2] px-3 py-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#504442]">
                                    Waktu Selesai (WIB)
                                </label>
                                <input
                                    type="datetime-local"
                                    required
                                    value={scheduleForm.confirmed_end_at}
                                    onChange={event => setScheduleForm(current => ({
                                        ...current,
                                        confirmed_end_at: event.target.value,
                                    }))}
                                    className="mt-2 w-full rounded-xl border border-[#E8DDD2] px-3 py-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                                />
                            </div>
                        </div>

                        <div className="mt-4">
                            <label className="block text-xs font-semibold text-[#504442]">
                                Titik Serah Terima
                            </label>
                            <textarea
                                rows={2}
                                value={scheduleForm.confirmed_handoff_point}
                                onChange={event => setScheduleForm(current => ({
                                    ...current,
                                    confirmed_handoff_point: event.target.value,
                                }))}
                                placeholder="Contoh: Pintu belakang area bar..."
                                className="mt-2 w-full resize-none rounded-xl border border-[#E8DDD2] p-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                            />
                        </div>

                        <div className="mt-4">
                            <label className="block text-xs font-semibold text-[#504442]">
                                Instruksi untuk Pembeli (Opsional)
                            </label>
                            <textarea
                                rows={3}
                                maxLength={2000}
                                value={scheduleForm.seller_instructions}
                                onChange={event => setScheduleForm(current => ({
                                    ...current,
                                    seller_instructions: event.target.value,
                                }))}
                                placeholder="Contoh: Hubungi penjual ketika tiba di lokasi..."
                                className="mt-2 w-full resize-none rounded-xl border border-[#E8DDD2] p-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                            />
                        </div>

                        {actionError && (
                            <p role="alert" className="mt-4 rounded-lg bg-[#FFF0ED] p-3 text-xs text-[#A64C43]">
                                {actionError}
                            </p>
                        )}

                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={!!processingId}
                                onClick={() => setDialog(null)}
                                className="rounded-lg border border-[#E8DDD2] px-4 py-2.5 text-xs font-semibold text-[#79564B] disabled:opacity-50"
                            >
                                Atur Nanti
                            </button>
                            <button
                                type="submit"
                                disabled={!!processingId}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#47664C] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                            >
                                <CheckCircle2 size={14} />
                                {processingId ? 'Menyimpan...' : 'Konfirmasi Jadwal'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal penolakan */}
            {dialog?.type === 'reject' && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#261A16]/50 p-4">
                    <form
                        onSubmit={handleRejectSubmit}
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-[#361F1A]">
                                    Tolak Permintaan
                                </h2>
                                <p className="mt-1 text-[11px] text-[#9A8578]">
                                    {dialog.order.request_code || `ORD-${dialog.order.id}`}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg p-2 text-[#9A7965] hover:bg-[#F7F1EB]"
                                aria-label="Tutup modal"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <p className="mt-4 text-xs leading-5 text-[#8D7770]">
                            Kamu akan menolak permintaan dari <strong>{getBuyerName(dialog.order)}</strong>. Berikan alasan agar pembeli memahami keputusanmu.
                        </p>

                        <label className="mt-5 block text-xs font-semibold text-[#504442]">
                            Alasan Penolakan
                        </label>
                        <textarea
                            value={rejectionReason}
                            onChange={event => setRejectionReason(event.target.value)}
                            rows={4}
                            required
                            minLength={3}
                            maxLength={2000}
                            placeholder="Tuliskan alasan penolakan..."
                            className="mt-2 w-full resize-none rounded-xl border border-[#E8DDD2] p-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                        />

                        {actionError && (
                            <p role="alert" className="mt-3 rounded-lg bg-[#FFF0ED] p-3 text-xs text-[#A64C43]">
                                {actionError}
                            </p>
                        )}

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={!!processingId}
                                onClick={() => setDialog(null)}
                                className="rounded-lg border border-[#E8DDD2] px-4 py-2.5 text-xs font-semibold text-[#79564B] disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={!!processingId}
                                className="rounded-lg bg-[#A64C43] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                            >
                                {processingId ? 'Memproses...' : 'Tolak Permintaan'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    )
}

export default SellerListingDetailPage
