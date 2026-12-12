import { useEffect, useMemo, useState } from 'react'
import {
    AlertCircle,
    CalendarDays,
    CalendarClock,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    ClipboardList,
    LoaderCircle,
    MapPin,
    Package,
    Phone,
    RefreshCw,
    Search,
    Sprout,
    Truck,
    UserRound,
    X,
    XCircle,
    ShieldCheck,
} from 'lucide-react'

import { useSearchParams } from 'react-router-dom'
import SellerNavbar from '../components/layout/SellerNavbar'
import api from '../services/api'
import SellerPageHeader from '../components/layout/SellerPageHeader'

// ==========================================
// KONSTANTA DAN HELPER
// ==========================================

const INITIAL_SUMMARY = {
    total: 0,
    pending: 0,
    accepted: 0,
    scheduled: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
}

const TABS = [
    { key: 'all', label: 'Semua' },
    { key: 'pending', label: 'Menunggu Konfirmasi' },
    { key: 'accepted', label: 'Perlu Dijadwalkan' },
    { key: 'scheduled', label: 'Terjadwal' },
    { key: 'completed', label: 'Selesai' },
    { key: 'rejected', label: 'Ditolak / Dibatalkan' },
]

function formatDate(value) {
    if (!value) return '-'

    const date = new Date(`${String(value).slice(0, 10)}T00:00:00+07:00`)

    if (Number.isNaN(date.getTime())) return '-'

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date)
}

function formatShortDate(value) {
    if (!value) return '-'

    const date = new Date(`${String(value).slice(0, 10)}T00:00:00+07:00`)

    if (Number.isNaN(date.getTime())) return '-'

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
    }).format(date)
}

function formatTime(value) {
    if (!value) return ''

    return String(value).slice(0, 5)
}

/**
 * Memeriksa apakah batas akhir waktu usulan pengambilan sudah lewat
 * berdasarkan zona waktu operasional EcoBrew (WIB).
 */
function hasRequestedPickupWindowPassed(order) {
    const requestedDate = String(order.requested_pickup_date || '').slice(0, 10)

    if (!requestedDate) return false

    const [hour = '23', minute = '59', second = '59'] = String(
        order.requested_time_to || '23:59:59'
    ).split(':')

    const requestedEndTime = [
        hour.padStart(2, '0'),
        minute.padStart(2, '0'),
        (second || '00').padStart(2, '0'),
    ].join(':')

    const nowParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date())

    const part = type =>
        nowParts.find(item => item.type === type)?.value || ''

    const nowValue = `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}:${part('second')}`
    const requestedEndValue = `${requestedDate}T${requestedEndTime}`

    return requestedEndValue <= nowValue
}

function formatDateTime(value) {
    if (!value) return '-'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return '-'

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date)
}

function toDateTimeLocal(value) {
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

    const part = type => parts.find(item => item.type === type)?.value || ''

    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`
}

function toJakartaIso(value) {
    if (!value) return ''

    // datetime-local pada form penjual selalu dianggap sebagai waktu WIB (UTC+7).
    const date = new Date(`${value}:00+07:00`)

    return Number.isNaN(date.getTime())
        ? ''
        : date.toISOString()
}

function getStatusInfo(status) {
    const statuses = {
        pending: {
            label: 'Menunggu Konfirmasi',
            className: 'bg-[#FFF2D8] text-[#9A681F]',
        },
        accepted: {
            label: 'Diterima - Atur Jadwal',
            className: 'bg-[#EAF2E7] text-[#47664C]',
        },
        scheduled: {
            label: 'Terjadwal',
            className: 'bg-[#E8EFF9] text-[#42648E]',
        },
        completed: {
            label: 'Selesai',
            className: 'bg-[#E5F2E7] text-[#3E7549]',
        },
        rejected: {
            label: 'Ditolak',
            className: 'bg-[#FBE9E7] text-[#A64C43]',
        },
        cancelled: {
            label: 'Dibatalkan',
            className: 'bg-[#F1ECE8] text-[#75665F]',
        },
    }

    return statuses[status] || {
        label: status || 'Tidak diketahui',
        className: 'bg-gray-100 text-gray-600',
    }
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

function getWeekDays() {
    const todayParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date())

    const part = type => todayParts.find(item => item.type === type)?.value || ''
    const today = new Date(Date.UTC(
        Number(part('year')),
        Number(part('month')) - 1,
        Number(part('day'))
    ))

    const monday = new Date(today)
    monday.setUTCDate(
        today.getUTCDate() - ((today.getUTCDay() + 6) % 7)
    )

    return Array.from({ length: 7 }, (_, index) => {
        const date = new Date(monday)
        date.setUTCDate(monday.getUTCDate() + index)
        return date
    })
}

function getDateKey(value) {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date)

    const part = type => parts.find(item => item.type === type)?.value || ''

    return `${part('year')}-${part('month')}-${part('day')}`
}

function getBuyerName(order) {
    return order.buyer?.name || 'Pembeli EcoBrew'
}

function getListingTitle(order) {
    return order.listing?.title || 'Listing tidak tersedia'
}

// ==========================================
// KOMPONEN KARTU PESANAN
// ==========================================

function OrderCard({
    order,
    onAccept,
    onReject,
    onSchedule,
    onComplete,
    onDetail,
    processing,
}) {
    const status = getStatusInfo(order.status)

    const isPending = order.status === 'pending'
    const isAccepted = order.status === 'accepted'
    const isScheduled = order.status === 'scheduled'
    const canCompleteAcceptedOrder =
        isAccepted && hasRequestedPickupWindowPassed(order)

    return (
        <article className="rounded-2xl border border-[#F0E7DE] bg-white p-5 shadow-[0_3px_12px_rgba(78,52,46,0.035)] transition hover:shadow-[0_5px_18px_rgba(78,52,46,0.07)]">

            {/* Header kartu */}
            <div className="flex flex-wrap items-start justify-between gap-3">

                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.8px] text-[#A18A7C]">
                        Kode Permintaan
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#361F1A]">
                        {order.request_code || `ORD-${order.id}`}
                    </p>
                </div>

                <span className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${status.className}`}>
                    {status.label}
                </span>

            </div>

            {/* Identitas pembeli */}
            <div className="mt-5 flex items-center gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3E9DE] text-[#79564B]">
                    <UserRound size={19} />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#361F1A]">
                        {getBuyerName(order)}
                    </p>

                    <p className="mt-0.5 text-xs text-[#948078]">
                        Pembeli EcoBrew
                    </p>
                </div>

                {order.buyer?.phone && (
                    <a
                        href={`tel:${order.buyer.phone}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F8F1E9] text-[#79564B] transition hover:bg-[#F0E3D5]"
                        title="Hubungi pembeli"
                    >
                        <Phone size={15} />
                    </a>
                )}

            </div>

            {/* Informasi listing */}
            <div className="mt-5 rounded-xl bg-[#FFFCF8] p-4">

                <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F1E7DA] text-[#79564B]">
                        <Package size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.6px] text-[#A18A7C]">
                            Listing yang diminta
                        </p>

                        <p className="mt-1 text-sm font-bold text-[#361F1A]">
                            {getListingTitle(order)}
                        </p>
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">

                    <div>
                        <p className="text-[10px] text-[#A18A7C]">
                            Jumlah permintaan
                        </p>

                        <p className="mt-1 text-sm font-bold text-[#47664C]">
                            {Number(order.requested_quantity_kg || 0).toLocaleString('id-ID')} kg
                        </p>
                    </div>

                    <div>
                        <p className="text-[10px] text-[#A18A7C]">
                            Tujuan pemanfaatan
                        </p>

                        <p className="mt-1 text-xs font-semibold text-[#504442]">
                            {getUsageLabel(order.usage_profile)}
                        </p>
                    </div>

                </div>

            </div>

            {/* Informasi penjemputan */}
            <div className="mt-4 space-y-3">

                <div className="flex items-start gap-2.5">
                    <CalendarDays size={15} className="mt-0.5 shrink-0 text-[#9A7965]" />

                    <div>
                        <p className="text-[10px] text-[#A18A7C]">
                            Usulan tanggal pengambilan
                        </p>

                        <p className="mt-0.5 text-xs font-semibold text-[#504442]">
                            {formatDate(order.requested_pickup_date)}
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-2.5">
                    <Clock3 size={15} className="mt-0.5 shrink-0 text-[#9A7965]" />

                    <div>
                        <p className="text-[10px] text-[#A18A7C]">
                            Usulan waktu
                        </p>

                        <p className="mt-0.5 text-xs font-semibold text-[#504442]">
                            {order.requested_time_from
                                ? `${formatTime(order.requested_time_from)} - ${formatTime(order.requested_time_to)} WIB`
                                : 'Belum ditentukan'}
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-2.5">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-[#9A7965]" />

                    <div className="min-w-0">
                        <p className="text-[10px] text-[#A18A7C]">
                            Lokasi penjemputan
                        </p>

                        <p className="mt-0.5 text-xs leading-5 text-[#504442]">
                            {order.confirmed_handoff_point ||
                                order.listing?.pickup_address ||
                                'Alamat belum tersedia'}
                        </p>
                    </div>
                </div>

            </div>

            {/* Catatan pembeli */}
            {order.buyer_note && (
                <div className="mt-4 rounded-lg border-l-[3px] border-[#C9A77B] bg-[#FAF5EE] px-3 py-2.5">
                    <p className="text-[10px] font-semibold text-[#79564B]">
                        Catatan Pembeli
                    </p>

                    <p className="mt-1 text-xs leading-5 text-[#65544D]">
                        {order.buyer_note}
                    </p>
                </div>
            )}

            {/* Jadwal final */}
            {isScheduled && (
                <div className="mt-4 rounded-xl border border-[#DCE8F3] bg-[#F5F8FC] p-3">

                    <div className="flex items-center gap-2 text-[#42648E]">
                        <CalendarClock size={15} />

                        <p className="text-xs font-bold">
                            Jadwal telah dikonfirmasi
                        </p>
                    </div>

                    <p className="mt-2 text-xs font-semibold text-[#40566F]">
                        {formatDateTime(order.confirmed_start_at)}
                    </p>

                    <p className="mt-1 text-[11px] text-[#718398]">
                        Sampai {formatDateTime(order.confirmed_end_at)}
                    </p>

                    {order.seller_instructions && (
                        <p className="mt-2 text-xs leading-5 text-[#617387]">
                            {order.seller_instructions}
                        </p>
                    )}

                </div>
            )}

            {/* Tombol aksi */}
            <div className="mt-5 flex flex-col gap-3 border-t border-[#F1EAE3] pt-4 sm:flex-row sm:items-end sm:justify-between">

                {/* Tombol detail */}
                <button
                    type="button"
                    onClick={() => onDetail(order)}
                    className="inline-flex min-h-10 items-center justify-center self-start rounded-lg border border-[#E8DDD2] px-4 py-2 text-xs font-semibold text-[#79564B] transition hover:bg-[#FAF4ED]"
                >
                    Lihat Detail
                </button>

                {/* Aksi pesanan */}
                <div className="flex flex-col items-end gap-2">

                    {isAccepted && canCompleteAcceptedOrder && (
                        <p className="max-w-full text-right text-[10px] leading-4 text-[#9A681F]">
                            Waktu usulan sudah lewat. Jika serah terima sudah dilakukan, tandai selesai.
                        </p>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2">

                        {isPending && (
                            <>
                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => onReject(order)}
                                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#E8C9C4] px-4 py-2 text-xs font-semibold text-[#A64C43] transition hover:bg-[#FBEFEC] disabled:opacity-50"
                                >
                                    Tolak
                                </button>

                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => onAccept(order)}
                                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#47664C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#38553D] disabled:opacity-50"
                                >
                                    <CheckCircle2 size={14} />
                                    Terima
                                </button>
                            </>
                        )}

                        {isAccepted && (
                            <>
                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => onSchedule(order)}
                                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#FAF0E5] px-4 py-2 text-xs font-semibold text-[#79564B] transition hover:bg-[#F0E3D5] disabled:opacity-50"
                                >
                                    <CalendarClock size={14} />
                                    {canCompleteAcceptedOrder
                                        ? 'Jadwalkan Ulang'
                                        : 'Atur Jadwal'}
                                </button>

                                {canCompleteAcceptedOrder && (
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => onComplete(order)}
                                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#47664C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#38553D] disabled:opacity-50"
                                    >
                                        <CheckCircle2 size={14} />
                                        Tandai Selesai
                                    </button>
                                )}
                            </>
                        )}

                        {isScheduled && (
                            <>
                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => onSchedule(order)}
                                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#FAF0E5] px-4 py-2 text-xs font-semibold text-[#79564B] transition hover:bg-[#F0E3D5] disabled:opacity-50"
                                >
                                    <RefreshCw size={14} />
                                    Ubah Jadwal
                                </button>

                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => onComplete(order)}
                                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#47664C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#38553D] disabled:opacity-50"
                                >
                                    <CheckCircle2 size={14} />
                                    Tandai Selesai
                                </button>
                            </>
                        )}

                    </div>
                </div>
            </div>

        </article>
    )
}

// ==========================================
// KOMPONEN SIDEBAR JADWAL
// ==========================================

function WeeklySchedule({ orders }) {
    const weekDays = useMemo(() => getWeekDays(), [])

    const scheduledOrders = orders
        .filter(order =>
            order.status === 'scheduled' &&
            order.confirmed_start_at
        )
        .sort((a, b) =>
            new Date(a.confirmed_start_at) -
            new Date(b.confirmed_start_at)
        )

    const todayKey = getDateKey(new Date())

    return (
        <div className="rounded-2xl border border-[#F0E7DE] bg-white p-5 shadow-[0_3px_12px_rgba(78,52,46,0.035)]">

            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-bold text-[#361F1A]">
                        Jadwal Penjemputan
                    </h3>

                    <p className="mt-1 text-[11px] text-[#A18A7C]">
                        Ringkasan minggu ini
                    </p>
                </div>

                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2E9DE] text-[#79564B]">
                    <CalendarDays size={18} />
                </div>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-1">

                {weekDays.map((date, index) => {
                    const dateKey = getDateKey(date)

                    const count = scheduledOrders.filter(order =>
                        getDateKey(order.confirmed_start_at) === dateKey
                    ).length

                    const isToday = dateKey === todayKey

                    const dayName = new Intl.DateTimeFormat('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        weekday: 'short',
                    }).format(date)

                    return (
                        <div
                            key={dateKey}
                            className={`flex flex-col items-center rounded-lg py-2 ${isToday
                                ? 'bg-[#4E342E] text-white'
                                : 'text-[#79564B]'
                                }`}
                        >
                            <span className={`text-[9px] ${isToday ? 'text-white/70' : 'text-[#A18A7C]'
                                }`}>
                                {dayName}
                            </span>

                            <span className="mt-1 text-xs font-bold">
                                {date.getUTCDate()}
                            </span>

                            <span className={`mt-1 h-1.5 w-1.5 rounded-full ${count > 0
                                ? isToday ? 'bg-[#D7B98D]' : 'bg-[#62866A]'
                                : 'bg-transparent'
                                }`} />
                        </div>
                    )
                })}

            </div>

            <div className="mt-5 border-t border-[#F1EAE3] pt-4">

                <p className="mb-3 text-xs font-bold text-[#504442]">
                    Agenda Penjemputan
                </p>

                {scheduledOrders.length === 0 ? (
                    <div className="rounded-xl bg-[#FFFCF8] px-3 py-5 text-center">
                        <CalendarDays
                            size={22}
                            className="mx-auto text-[#C3AA96]"
                        />

                        <p className="mt-2 text-xs font-semibold text-[#79564B]">
                            Belum ada jadwal
                        </p>

                        <p className="mt-1 text-[10px] leading-4 text-[#A18A7C]">
                            Pesanan terjadwal akan muncul di sini.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {scheduledOrders.slice(0, 5).map(order => (
                            <div
                                key={order.id}
                                className="flex gap-3"
                            >
                                <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[#F4ECE2] py-2">
                                    <span className="text-[9px] text-[#A18A7C]">
                                        {formatShortDate(order.confirmed_start_at)}
                                    </span>

                                    <span className="mt-1 text-[10px] font-bold text-[#79564B]">
                                        {formatTime(
                                            String(order.confirmed_start_at).slice(11, 16)
                                        )}
                                    </span>
                                </div>

                                <div className="min-w-0 flex-1 py-1">
                                    <p className="truncate text-xs font-bold text-[#504442]">
                                        {getBuyerName(order)}
                                    </p>

                                    <p className="mt-1 truncate text-[10px] text-[#A18A7C]">
                                        {getListingTitle(order)}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

            </div>

        </div>
    )
}

// ==========================================
// HALAMAN UTAMA PESANAN PENJUAL
// ==========================================

function SellerOrdersPage() {
    const [searchParams] = useSearchParams()
    const listingIdFilter = searchParams.get('listing_id') || ''

    const [orders, setOrders] = useState([])
    const [summary, setSummary] = useState(INITIAL_SUMMARY)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')

    const [activeTab, setActiveTab] = useState('all')
    const [search, setSearch] = useState('')
    const [sortOrder, setSortOrder] = useState('newest')

    const [page, setPage] = useState(1)
    const [lastPage, setLastPage] = useState(1)
    const [refreshKey, setRefreshKey] = useState(0)

    const [processingId, setProcessingId] = useState(null)

    const [dialog, setDialog] = useState(null)
    const [rejectionReason, setRejectionReason] = useState('')

    const [scheduleForm, setScheduleForm] = useState({
        confirmed_start_at: '',
        confirmed_end_at: '',
        confirmed_handoff_point: '',
        seller_instructions: '',
    })

    const [completionForm, setCompletionForm] = useState({
        delivered_quantity_kg: '',
        notes: '',
    })

    useEffect(() => {
        setPage(1)
    }, [listingIdFilter])

    // ======================================
    // FETCH DATA PESANAN
    // ======================================

    useEffect(() => {
        let cancelled = false

        async function fetchOrders() {
            setLoading(true)
            setError('')

            try {
                const response = await api.get(
                    '/api/v1/seller/orders',
                    {
                        params: {
                            page,
                            per_page: 50,
                            sort: sortOrder,
                            ...(listingIdFilter ? { listing_id: listingIdFilter } : {}),
                        },
                    }
                )

                if (cancelled) return

                const result = response.data

                setOrders(
                    Array.isArray(result.data)
                        ? result.data
                        : []
                )

                setSummary({
                    ...INITIAL_SUMMARY,
                    ...(result.meta?.summary || {}),
                })

                setLastPage(result.meta?.last_page || 1)

            } catch (err) {
                if (!cancelled) {
                    console.error('Gagal mengambil pesanan:', err)

                    setError(
                        err.response?.data?.message ||
                        'Gagal memuat permintaan pesanan. Silakan coba lagi.'
                    )
                }
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        fetchOrders()

        return () => {
            cancelled = true
        }
    }, [page, sortOrder, refreshKey, listingIdFilter])

    // ======================================
    // FILTER TAB DAN PENCARIAN
    // ======================================

    const filteredOrders = useMemo(() => {
        let result = [...orders]

        if (activeTab === 'pending') {
            result = result.filter(order =>
                order.status === 'pending'
            )
        }

        if (activeTab === 'accepted') {
            result = result.filter(order =>
                order.status === 'accepted'
            )
        }

        if (activeTab === 'scheduled') {
            result = result.filter(order =>
                order.status === 'scheduled'
            )
        }

        if (activeTab === 'completed') {
            result = result.filter(order =>
                order.status === 'completed'
            )
        }

        if (activeTab === 'rejected') {
            result = result.filter(order =>
                ['rejected', 'cancelled'].includes(order.status)
            )
        }

        if (search.trim()) {
            const keyword = search.toLowerCase()

            result = result.filter(order =>
                [
                    order.request_code,
                    getBuyerName(order),
                    getListingTitle(order),
                ]
                    .filter(Boolean)
                    .some(value =>
                        String(value).toLowerCase().includes(keyword)
                    )
            )
        }

        return result
    }, [orders, activeTab, search])

    const tabCounts = {
        all: summary.total,
        pending: summary.pending,
        accepted: summary.accepted,
        scheduled: summary.scheduled,
        completed: summary.completed,
        rejected: summary.rejected + summary.cancelled,
    }

    // ======================================
    // REFRESH DATA
    // ======================================

    function refreshOrders() {
        setRefreshKey(value => value + 1)
    }

    // ======================================
    // TERIMA PERMINTAAN
    // ======================================

    async function handleAccept(order) {
        const confirmed = window.confirm(
            `Terima permintaan ${order.request_code || `ORD-${order.id}`} dari ${getBuyerName(order)}? Stok akan direservasi setelah permintaan diterima.`
        )

        if (!confirmed) return

        setProcessingId(order.id)
        setError('')
        setNotice('')

        try {
            const response = await api.post(
                `/api/v1/seller/orders/${order.id}/accept`,
                {}
            )

            setNotice(
                response.data?.message ||
                'Permintaan berhasil diterima.'
            )

            refreshOrders()

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Gagal menerima permintaan. Silakan coba lagi.'
            )
        } finally {
            setProcessingId(null)
        }
    }

    // ======================================
    // DIALOG TOLAK PERMINTAAN
    // ======================================

    function openRejectDialog(order) {
        setRejectionReason('')
        setError('')
        setDialog({
            type: 'reject',
            order,
        })
    }

    async function handleRejectSubmit(event) {
        event.preventDefault()

        if (!dialog?.order) return

        if (rejectionReason.trim().length < 3) {
            setError('Alasan penolakan minimal 3 karakter.')
            return
        }

        const orderId = dialog.order.id

        setProcessingId(orderId)
        setError('')

        try {
            const response = await api.post(
                `/api/v1/seller/orders/${orderId}/reject`,
                {
                    rejection_reason: rejectionReason.trim(),
                }
            )

            setNotice(
                response.data?.message ||
                'Permintaan berhasil ditolak.'
            )

            setDialog(null)
            refreshOrders()

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Gagal menolak permintaan.'
            )
        } finally {
            setProcessingId(null)
        }
    }

    // ======================================
    // DIALOG JADWAL
    // ======================================

    function openScheduleDialog(order) {
        const requestedDate = order.requested_pickup_date
            ? String(order.requested_pickup_date).slice(0, 10)
            : ''

        const requestedStartTime =
            formatTime(order.requested_time_from) || '09:00'

        const requestedEndTime =
            formatTime(order.requested_time_to) || '10:00'

        setScheduleForm({
            confirmed_start_at:
                toDateTimeLocal(order.confirmed_start_at) ||
                (requestedDate
                    ? `${requestedDate}T${requestedStartTime}`
                    : ''),

            confirmed_end_at:
                toDateTimeLocal(order.confirmed_end_at) ||
                (requestedDate
                    ? `${requestedDate}T${requestedEndTime}`
                    : ''),

            confirmed_handoff_point:
                order.confirmed_handoff_point ||
                order.listing?.pickup_address ||
                '',

            seller_instructions:
                order.seller_instructions || '',
        })

        setDialog({
            type: 'schedule',
            order,
        })

        setError('')
    }

    async function handleScheduleSubmit(event) {
        event.preventDefault()

        if (!dialog?.order) return

        const startAt = toJakartaIso(scheduleForm.confirmed_start_at)
        const endAt = toJakartaIso(scheduleForm.confirmed_end_at)

        if (!startAt || !endAt) {
            setError('Lengkapi tanggal dan waktu penjemputan dengan benar.')
            return
        }

        if (new Date(startAt).getTime() < Date.now()) {
            setError('Waktu mulai penjemputan tidak boleh berada di masa lalu.')
            return
        }

        if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
            setError('Waktu selesai harus lebih akhir daripada waktu mulai.')
            return
        }

        const orderId = dialog.order.id

        setProcessingId(orderId)
        setError('')

        try {
            const response = await api.patch(
                `/api/v1/seller/orders/${orderId}/schedule`,
                {
                    ...scheduleForm,
                    confirmed_start_at: startAt,
                    confirmed_end_at: endAt,
                }
            )

            setNotice(
                response.data?.message ||
                'Jadwal penjemputan berhasil disimpan.'
            )

            setDialog(null)
            refreshOrders()

        } catch (err) {
            const validationErrors =
                err.response?.data?.errors

            const firstError = validationErrors
                ? Object.values(validationErrors)[0]?.[0]
                : null

            setError(
                firstError ||
                err.response?.data?.message ||
                'Gagal menyimpan jadwal. Periksa kembali tanggal dan waktu.'
            )
        } finally {
            setProcessingId(null)
        }
    }


    // ======================================
    // SELESAIKAN PESANAN
    // ======================================

    function openCompleteDialog(order) {
        setCompletionForm({
            delivered_quantity_kg: String(
                order.requested_quantity_kg || ''
            ),
            notes: '',
        })

        setDialog({
            type: 'complete',
            order,
        })

        setError('')
    }

    async function handleCompleteSubmit(event) {
        event.preventDefault()

        if (!dialog?.order) return

        const orderId = dialog.order.id

        setProcessingId(orderId)
        setError('')

        try {
            const response = await api.post(
                `/api/v1/seller/orders/${orderId}/complete`,
                {
                    delivered_quantity_kg: Number(
                        completionForm.delivered_quantity_kg
                    ),
                    notes: completionForm.notes,
                }
            )

            setNotice(
                response.data?.message ||
                'Pesanan berhasil diselesaikan.'
            )

            setDialog(null)
            refreshOrders()

        } catch (err) {
            const validationErrors = err.response?.data?.errors

            const firstError = validationErrors
                ? Object.values(validationErrors)[0]?.[0]
                : null

            setError(
                firstError ||
                err.response?.data?.message ||
                'Gagal menyelesaikan pesanan.'
            )
        } finally {
            setProcessingId(null)
        }
    }

    // ======================================
    // DETAIL PESANAN
    // ======================================

    function openDetailDialog(order) {
        setDialog({
            type: 'detail',
            order,
        })
    }

    // ======================================
    // RENDER
    // ======================================

    return (
        <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">

            <SellerNavbar />

            <main className="seller-page-container">

                {/* Header halaman */}

                <SellerPageHeader
                    current="Pesanan"
                    title="Pesanan & Permintaan Masuk"
                    description={
                        listingIdFilter
                            ? 'Menampilkan permintaan yang terkait dengan listing yang dipilih.'
                            : 'Kelola permintaan pengambilan ampas kopi, konfirmasi pesanan, dan atur jadwal penjemputan dari Pembeli.'
                    }
                    action={
                        <button
                            type="button"
                            onClick={refreshOrders}
                            disabled={loading}
                            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E8DDD2] bg-white px-4 text-sm font-semibold text-[#79564B] transition hover:bg-[#FAF4ED] disabled:opacity-50"
                        >
                            <RefreshCw
                                size={15}
                                className={loading ? 'animate-spin' : ''}
                            />
                            Segarkan
                        </button>
                    }
                />

                {/* Ringkasan */}
                <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

                    <div className="rounded-2xl border border-[#F0E7DE] bg-white p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-xs text-[#948078]">Total Permintaan</p>
                            <ClipboardList size={18} className="text-[#9A7965]" />
                        </div>
                        <p className="mt-2 text-2xl font-bold text-[#361F1A]">
                            {summary.total}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#F0E7DE] bg-white p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-xs text-[#948078]">Menunggu Konfirmasi</p>
                            <Clock3 size={18} className="text-[#B3843D]" />
                        </div>
                        <p className="mt-2 text-2xl font-bold text-[#A47732]">
                            {summary.pending}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#F0E7DE] bg-white p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-xs text-[#948078]">Perlu Dijadwalkan</p>
                            <CalendarClock size={18} className="text-[#47664C]" />
                        </div>
                        <p className="mt-2 text-2xl font-bold text-[#47664C]">
                            {summary.accepted}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-[#F0E7DE] bg-white p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-xs text-[#948078]">Jadwal Terkonfirmasi</p>
                            <Truck size={18} className="text-[#42648E]" />
                        </div>
                        <p className="mt-2 text-2xl font-bold text-[#42648E]">
                            {summary.scheduled}
                        </p>
                    </div>

                </div>

                {/* Notifikasi */}
                {notice && (
                    <div
                        role="status"
                        className="mt-5 flex items-start gap-2 rounded-xl border border-[#D5E7D5] bg-[#EDF6ED] p-3 text-xs text-[#47664C]"
                    >
                        <CheckCircle2 size={16} className="shrink-0" />
                        <p className="flex-1">{notice}</p>

                        <button
                            type="button"
                            onClick={() => setNotice('')}
                            aria-label="Tutup notifikasi"
                        >
                            <X size={15} />
                        </button>
                    </div>
                )}

                {error && (
                    <div
                        role="alert"
                        className="mt-5 flex items-start gap-2 rounded-xl border border-[#F0D3CE] bg-[#FFF0ED] p-3 text-xs text-[#A64C43]"
                    >
                        <AlertCircle size={16} className="shrink-0" />
                        <p className="flex-1">{error}</p>

                        <button
                            type="button"
                            onClick={() => setError('')}
                            aria-label="Tutup pesan error"
                        >
                            <X size={15} />
                        </button>
                    </div>
                )}

                {/* Konten utama */}
                <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">

                    {/* Daftar pesanan */}
                    <section className="min-w-0">

                        <div className="rounded-2xl border border-[#F0E7DE] bg-white p-4 sm:p-5">

                            {/* Tabs */}
                            <div className="flex items-center gap-2 overflow-x-auto pb-2">

                                {TABS.map(tab => {
                                    const active = activeTab === tab.key

                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => {
                                                setActiveTab(tab.key)
                                                setError('')
                                            }}
                                            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${active
                                                ? 'bg-[#4E342E] text-white'
                                                : 'bg-[#FAF5EF] text-[#79564B] hover:bg-[#F1E7DA]'
                                                }`}
                                        >
                                            {tab.label}

                                            <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${active
                                                ? 'bg-white/20 text-white'
                                                : 'bg-white text-[#9A7965]'
                                                }`}>
                                                {tabCounts[tab.key] || 0}
                                            </span>
                                        </button>
                                    )
                                })}

                            </div>

                            {/* Search dan sorting */}
                            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                                <div className="relative flex-1">
                                    <Search
                                        size={16}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#B29C8E]"
                                    />

                                    <input
                                        type="text"
                                        value={search}
                                        onChange={event =>
                                            setSearch(event.target.value)
                                        }
                                        placeholder="Cari pembeli, kode, atau listing..."
                                        className="w-full rounded-xl border border-[#EDE3D9] bg-[#FFFCF9] py-2.5 pl-9 pr-3 text-xs text-[#504442] outline-none transition placeholder:text-[#B6A49A] focus:border-[#A98A72] focus:ring-2 focus:ring-[#A98A72]/10"
                                    />
                                </div>

                                <select
                                    value={sortOrder}
                                    onChange={event => {
                                        setSortOrder(event.target.value)
                                        setPage(1)
                                    }}
                                    className="rounded-xl border border-[#EDE3D9] bg-white px-3 py-2.5 text-xs font-medium text-[#79564B] outline-none focus:border-[#A98A72]"
                                >
                                    <option value="newest">
                                        Terbaru
                                    </option>

                                    <option value="oldest">
                                        Terlama
                                    </option>
                                </select>

                            </div>

                            {/* Daftar kartu */}
                            <div className="mt-5 space-y-4">

                                {loading ? (
                                    <div className="flex min-h-[260px] flex-col items-center justify-center text-[#9A7965]">
                                        <LoaderCircle
                                            size={30}
                                            className="animate-spin"
                                        />

                                        <p className="mt-3 text-xs">
                                            Memuat permintaan pesanan...
                                        </p>
                                    </div>
                                ) : error && orders.length === 0 ? (
                                    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl bg-[#FFFCF9] px-5 text-center">
                                        <AlertCircle
                                            size={30}
                                            className="text-[#B96B5F]"
                                        />

                                        <p className="mt-3 text-sm font-bold text-[#79564B]">
                                            Gagal memuat pesanan
                                        </p>

                                        <p className="mt-1 text-xs text-[#A18A7C]">
                                            Periksa koneksi atau sesi akunmu.
                                        </p>

                                        <button
                                            type="button"
                                            onClick={refreshOrders}
                                            className="mt-4 rounded-lg bg-[#4E342E] px-4 py-2 text-xs font-semibold text-white"
                                        >
                                            Coba Lagi
                                        </button>
                                    </div>
                                ) : filteredOrders.length === 0 ? (
                                    <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl bg-[#FFFCF9] px-5 text-center">

                                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F3EADF] text-[#9A7965]">
                                            <Package size={28} />
                                        </div>

                                        <h3 className="mt-4 text-sm font-bold text-[#504442]">
                                            {search
                                                ? 'Pesanan tidak ditemukan'
                                                : activeTab === 'all'
                                                    ? 'Belum Ada Permintaan Masuk'
                                                    : 'Belum Ada Pesanan pada Kategori Ini'}
                                        </h3>

                                        <p className="mt-2 max-w-sm text-xs leading-5 text-[#A18A7C]">
                                            {search
                                                ? 'Coba gunakan kata kunci lain untuk mencari permintaan.'
                                                : activeTab === 'all'
                                                    ? 'Permintaan dari Pembeli akan muncul di halaman ini setelah listing kamu dipesan.'
                                                    : 'Permintaan dengan status ini akan muncul di sini ketika tersedia.'}
                                        </p>

                                        {!search && activeTab !== 'all' && (
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('all')}
                                                className="mt-4 text-xs font-semibold text-[#79564B] underline underline-offset-4"
                                            >
                                                Lihat semua permintaan
                                            </button>
                                        )}

                                    </div>
                                ) : (
                                    filteredOrders.map(order => (
                                        <OrderCard
                                            key={order.id}
                                            order={order}
                                            onAccept={handleAccept}
                                            onReject={openRejectDialog}
                                            onSchedule={openScheduleDialog}
                                            onDetail={openDetailDialog}
                                            processing={processingId === order.id}
                                            onComplete={openCompleteDialog}
                                        />
                                    ))
                                )}

                            </div>

                            {/* Pagination */}
                            {!loading && lastPage > 1 && (
                                <div className="mt-5 flex items-center justify-between border-t border-[#F1EAE3] pt-4">

                                    <p className="text-[11px] text-[#A18A7C]">
                                        Halaman {page} dari {lastPage}
                                    </p>

                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            disabled={page <= 1}
                                            onClick={() =>
                                                setPage(value => value - 1)
                                            }
                                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8DDD2] text-[#79564B] disabled:opacity-30"
                                        >
                                            <ChevronLeft size={15} />
                                        </button>

                                        <button
                                            type="button"
                                            disabled={page >= lastPage}
                                            onClick={() =>
                                                setPage(value => value + 1)
                                            }
                                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8DDD2] text-[#79564B] disabled:opacity-30"
                                        >
                                            <ChevronRight size={15} />
                                        </button>
                                    </div>

                                </div>
                            )}

                        </div>

                    </section>


                    {/* Sidebar */}
                    <aside className="space-y-5">

                        {/* Protokol Penjemputan */}
                        <div className="rounded-2xl border border-[#F0E7DE] bg-white p-5 shadow-[0_3px_12px_rgba(78,52,46,0.035)]">

                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2E9DE] text-[#79564B]">
                                    <ShieldCheck size={18} />
                                </div>

                                <h3 className="text-sm font-bold text-[#361F1A]">
                                    Protokol Penjemputan
                                </h3>
                            </div>

                            <div className="mt-4 space-y-4">

                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F8F1E9] text-[#79564B]">
                                        <MapPin size={12} />
                                    </div>

                                    <p className="text-xs leading-5 text-[#6B5B52]">
                                        Pastikan alamat dan titik penjemputan sesuai dengan lokasi penyimpanan ampas kopi.
                                    </p>
                                </div>

                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F8F1E9] text-[#79564B]">
                                        <CalendarDays size={12} />
                                    </div>

                                    <p className="text-xs leading-5 text-[#6B5B52]">
                                        Konfirmasikan jadwal dan titik serah terima bersama Pembeli sebelum pengambilan.
                                    </p>
                                </div>

                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F8F1E9] text-[#79564B]">
                                        <Package size={12} />
                                    </div>

                                    <p className="text-xs leading-5 text-[#6B5B52]">
                                        Siapkan ampas kopi sesuai kuantitas yang telah disepakati.
                                    </p>
                                </div>

                            </div>

                            <div className="mt-4 flex items-center gap-2 border-t border-[#EFE4D8] pt-3 text-[#8A766B]">
                                <Sprout size={15} />

                                <p className="text-[10px] font-semibold">
                                    Mendukung ekonomi sirkular EcoBrew
                                </p>
                            </div>

                        </div>

                        {/* Jadwal Penjemputan */}
                        <WeeklySchedule orders={orders} />

                    </aside>

                </div>

            </main>

            {/* ================================== */}
            {/* MODAL TOLAK PERMINTAAN */}
            {/* ================================== */}

            {dialog?.type === 'reject' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#261A16]/45 p-4">

                    <form
                        onSubmit={handleRejectSubmit}
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                    >

                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <XCircle
                                    size={20}
                                    className="text-[#A64C43]"
                                />

                                <h2 className="text-base font-bold text-[#361F1A]">
                                    Tolak Permintaan
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg p-2 text-[#9A7965] hover:bg-[#F7F1EB]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <p className="mt-3 text-xs leading-5 text-[#8D7770]">
                            Kamu akan menolak permintaan dari{' '}
                            <strong>
                                {getBuyerName(dialog.order)}
                            </strong>.
                            Berikan alasan agar Pembeli memahami keputusanmu.
                        </p>

                        <label className="mt-5 block text-xs font-semibold text-[#504442]">
                            Alasan Penolakan
                        </label>

                        <textarea
                            value={rejectionReason}
                            onChange={event =>
                                setRejectionReason(event.target.value)
                            }
                            rows={4}
                            required
                            minLength={3}
                            maxLength={2000}
                            placeholder="Tuliskan alasan penolakan..."
                            className="mt-2 w-full resize-none rounded-xl border border-[#E8DDD2] p-3 text-xs text-[#504442] outline-none focus:border-[#A98A72] focus:ring-2 focus:ring-[#A98A72]/10"
                        />

                        {error && (
                            <p role="alert" className="mt-3 rounded-lg bg-[#FFF0ED] p-3 text-xs text-[#A64C43]">
                                {error}
                            </p>
                        )}

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg border border-[#E8DDD2] px-4 py-2.5 text-xs font-semibold text-[#79564B]"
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

            {/* ================================== */}
            {/* MODAL ATUR / UBAH JADWAL */}
            {/* ================================== */}

            {dialog?.type === 'schedule' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#261A16]/45 p-4">

                    <form
                        onSubmit={handleScheduleSubmit}
                        className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
                    >

                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-[#361F1A]">
                                    {dialog.order.status === 'scheduled'
                                        ? 'Ubah Jadwal Penjemputan'
                                        : 'Atur Jadwal Penjemputan'}
                                </h2>

                                <p className="mt-1 text-[11px] text-[#A18A7C]">
                                    {dialog.order.request_code}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg p-2 text-[#9A7965] hover:bg-[#F7F1EB]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="mt-5 space-y-4">

                            <div>
                                <label className="block text-xs font-semibold text-[#504442]">
                                    Waktu Mulai
                                </label>

                                <input
                                    type="datetime-local"
                                    required
                                    value={scheduleForm.confirmed_start_at}
                                    onChange={event =>
                                        setScheduleForm(previous => ({
                                            ...previous,
                                            confirmed_start_at: event.target.value,
                                        }))
                                    }
                                    className="mt-2 w-full rounded-xl border border-[#E8DDD2] px-3 py-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#504442]">
                                    Waktu Selesai
                                </label>

                                <input
                                    type="datetime-local"
                                    required
                                    value={scheduleForm.confirmed_end_at}
                                    onChange={event =>
                                        setScheduleForm(previous => ({
                                            ...previous,
                                            confirmed_end_at: event.target.value,
                                        }))
                                    }
                                    className="mt-2 w-full rounded-xl border border-[#E8DDD2] px-3 py-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#504442]">
                                    Titik Serah Terima
                                </label>

                                <textarea
                                    rows={2}
                                    value={scheduleForm.confirmed_handoff_point}
                                    onChange={event =>
                                        setScheduleForm(previous => ({
                                            ...previous,
                                            confirmed_handoff_point: event.target.value,
                                        }))
                                    }
                                    placeholder="Masukkan lokasi serah terima..."
                                    className="mt-2 w-full resize-none rounded-xl border border-[#E8DDD2] p-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#504442]">
                                    Instruksi untuk Pembeli
                                </label>

                                <textarea
                                    rows={3}
                                    value={scheduleForm.seller_instructions}
                                    onChange={event =>
                                        setScheduleForm(previous => ({
                                            ...previous,
                                            seller_instructions: event.target.value,
                                        }))
                                    }
                                    placeholder="Contoh: Hubungi penjual ketika tiba di lokasi..."
                                    className="mt-2 w-full resize-none rounded-xl border border-[#E8DDD2] p-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                                />
                            </div>

                        </div>

                        {error && (
                            <p role="alert" className="mt-4 rounded-lg bg-[#FFF0ED] p-3 text-xs text-[#A64C43]">
                                {error}
                            </p>
                        )}

                        <div className="mt-6 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg border border-[#E8DDD2] px-4 py-2.5 text-xs font-semibold text-[#79564B]"
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                disabled={!!processingId}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#47664C] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                            >
                                <CheckCircle2 size={14} />
                                {processingId
                                    ? 'Menyimpan...'
                                    : 'Simpan Jadwal'}
                            </button>
                        </div>

                    </form>

                </div>
            )}


            {/* ================================== */}
            {/* MODAL SELESAIKAN PESANAN */}
            {/* ================================== */}

            {dialog?.type === 'complete' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#261A16]/45 p-4">

                    <form
                        onSubmit={handleCompleteSubmit}
                        className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
                    >

                        {/* Header */}
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-2">
                                    <CheckCircle2
                                        size={20}
                                        className="text-[#47664C]"
                                    />

                                    <h2 className="text-base font-bold text-[#361F1A]">
                                        Selesaikan Pesanan
                                    </h2>
                                </div>

                                <p className="mt-1 text-[11px] text-[#A18A7C]">
                                    {dialog.order.request_code}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg p-2 text-[#9A7965] hover:bg-[#F7F1EB]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Informasi pembeli */}
                        <div className="mt-5 rounded-xl bg-[#FFFCF8] p-4">
                            <p className="text-[10px] text-[#A18A7C]">
                                Pembeli
                            </p>

                            <p className="mt-1 text-sm font-bold text-[#361F1A]">
                                {getBuyerName(dialog.order)}
                            </p>

                            <p className="mt-3 text-[10px] text-[#A18A7C]">
                                Jumlah yang diminta
                            </p>

                            <p className="mt-1 text-sm font-bold text-[#47664C]">
                                {Number(
                                    dialog.order.requested_quantity_kg
                                ).toLocaleString('id-ID')} kg
                            </p>
                        </div>

                        {/* Jumlah aktual */}
                        <div className="mt-5">
                            <label className="block text-xs font-semibold text-[#504442]">
                                Jumlah Ampas yang Diserahkan (kg)
                            </label>

                            <input
                                type="number"
                                required
                                min="0.01"
                                max={Number(
                                    dialog.order.requested_quantity_kg
                                )}
                                step="0.01"
                                value={completionForm.delivered_quantity_kg}
                                onChange={event =>
                                    setCompletionForm(previous => ({
                                        ...previous,
                                        delivered_quantity_kg: event.target.value,
                                    }))
                                }
                                className="mt-2 w-full rounded-xl border border-[#E8DDD2] px-3 py-3 text-sm text-[#504442] outline-none focus:border-[#A98A72] focus:ring-2 focus:ring-[#A98A72]/10"
                            />

                            <p className="mt-2 text-[10px] leading-4 text-[#A18A7C]">
                                Masukkan jumlah aktual yang benar-benar diserahkan
                                kepada Pembeli. Jumlah tidak boleh melebihi
                                permintaan.
                            </p>
                        </div>

                        {/* Catatan */}
                        <div className="mt-5">
                            <label className="block text-xs font-semibold text-[#504442]">
                                Catatan Penyaluran (Opsional)
                            </label>

                            <textarea
                                rows={3}
                                maxLength={2000}
                                value={completionForm.notes}
                                onChange={event =>
                                    setCompletionForm(previous => ({
                                        ...previous,
                                        notes: event.target.value,
                                    }))
                                }
                                placeholder="Tambahkan catatan jika diperlukan..."
                                className="mt-2 w-full resize-none rounded-xl border border-[#E8DDD2] p-3 text-xs text-[#504442] outline-none focus:border-[#A98A72]"
                            />
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="mt-4 rounded-lg bg-[#FFF0ED] p-3 text-xs text-[#A64C43]">
                                {error}
                            </div>
                        )}

                        {/* Informasi */}
                        <div className="mt-4 rounded-xl border border-[#DCE8D9] bg-[#F7FAF5] p-3">
                            <p className="text-[11px] leading-5 text-[#536B50]">
                                {dialog.order.status === 'accepted'
                                    ? 'Waktu usulan pengambilan sudah terlewati. Lanjutkan hanya jika ampas kopi benar-benar sudah diserahkan kepada Pembeli. Setelah dikonfirmasi, stok batch diperbarui dan transaksi penyaluran dicatat.'
                                    : 'Gunakan setelah serah terima fisik benar-benar selesai. Setelah dikonfirmasi, status pesanan berubah menjadi Selesai, stok batch diperbarui, dan transaksi penyaluran dicatat.'}
                            </p>
                        </div>

                        {/* Tombol */}
                        <div className="mt-6 flex justify-end gap-2">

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
                                className="inline-flex items-center gap-2 rounded-lg bg-[#47664C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#38553D] disabled:opacity-50"
                            >
                                <CheckCircle2 size={14} />

                                {processingId
                                    ? 'Memproses...'
                                    : 'Konfirmasi Serah Terima'}
                            </button>

                        </div>

                    </form>
                </div>
            )}

            {/* ================================== */}
            {/* MODAL DETAIL PESANAN */}
            {/* ================================== */}

            {dialog?.type === 'detail' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#261A16]/45 p-4">

                    <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">

                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-[#361F1A]">
                                    Detail Permintaan
                                </h2>

                                <p className="mt-1 text-[11px] text-[#A18A7C]">
                                    {dialog.order.request_code}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setDialog(null)}
                                className="rounded-lg p-2 text-[#9A7965] hover:bg-[#F7F1EB]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="mt-5 space-y-4">

                            <div className="rounded-xl bg-[#FFFCF8] p-4">
                                <p className="text-[10px] text-[#A18A7C]">
                                    Pembeli
                                </p>

                                <p className="mt-1 text-sm font-bold text-[#361F1A]">
                                    {getBuyerName(dialog.order)}
                                </p>

                                {dialog.order.buyer?.phone && (
                                    <p className="mt-1 text-xs text-[#79564B]">
                                        {dialog.order.buyer.phone}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-xl bg-[#FFFCF8] p-3">
                                    <p className="text-[10px] text-[#A18A7C]">
                                        Listing
                                    </p>

                                    <p className="mt-1 text-xs font-bold text-[#504442]">
                                        {getListingTitle(dialog.order)}
                                    </p>
                                </div>

                                <div className="rounded-xl bg-[#FFFCF8] p-3">
                                    <p className="text-[10px] text-[#A18A7C]">
                                        Jumlah
                                    </p>

                                    <p className="mt-1 text-xs font-bold text-[#47664C]">
                                        {Number(dialog.order.requested_quantity_kg || 0).toLocaleString('id-ID')} kg
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A18A7C]">
                                    Tujuan Pemanfaatan
                                </p>

                                <p className="mt-1 text-xs text-[#504442]">
                                    {getUsageLabel(dialog.order.usage_profile)}
                                </p>
                            </div>

                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A18A7C]">
                                    Alamat Penjemputan
                                </p>

                                <p className="mt-1 text-xs leading-5 text-[#504442]">
                                    {dialog.order.listing?.pickup_address || '-'}
                                </p>
                            </div>

                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A18A7C]">
                                    Catatan Pembeli
                                </p>

                                <p className="mt-1 text-xs leading-5 text-[#504442]">
                                    {dialog.order.buyer_note || 'Tidak ada catatan.'}
                                </p>
                            </div>

                            {dialog.order.transaction && (
                                <div className="rounded-xl border border-[#DCE8D9] bg-[#F7FAF5] p-4">
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#47664C]">
                                        Informasi Penyaluran
                                    </p>

                                    <div className="mt-3 grid grid-cols-2 gap-3">
                                        <div>
                                            <p className="text-[10px] text-[#8A9A84]">
                                                Jumlah diserahkan
                                            </p>
                                            <p className="mt-1 text-sm font-bold text-[#365B3D]">
                                                {Number(dialog.order.transaction.delivered_quantity_kg || 0).toLocaleString('id-ID')} kg
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[10px] text-[#8A9A84]">
                                                Waktu selesai
                                            </p>
                                            <p className="mt-1 text-xs font-semibold text-[#365B3D]">
                                                {formatDateTime(dialog.order.transaction.completed_at)}
                                            </p>
                                        </div>
                                    </div>

                                    {dialog.order.transaction.notes && (
                                        <p className="mt-3 text-xs leading-5 text-[#536B50]">
                                            {dialog.order.transaction.notes}
                                        </p>
                                    )}
                                </div>
                            )}

                            {dialog.order.rejection_reason && (
                                <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#A64C43]">
                                        Alasan Penolakan
                                    </p>

                                    <p className="mt-1 text-xs leading-5 text-[#504442]">
                                        {dialog.order.rejection_reason}
                                    </p>
                                </div>
                            )}

                            {dialog.order.status_histories?.length > 0 && (
                                <div>
                                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[#A18A7C]">
                                        Riwayat Status
                                    </p>

                                    <div className="space-y-2">
                                        {dialog.order.status_histories.map(history => (
                                            <div
                                                key={history.id}
                                                className="rounded-lg bg-[#FFFCF8] p-3"
                                            >
                                                <p className="text-xs font-semibold text-[#504442]">
                                                    {getStatusInfo(history.to_status).label}
                                                </p>

                                                <p className="mt-1 text-[10px] text-[#A18A7C]">
                                                    {formatDateTime(history.created_at)}
                                                </p>

                                                {history.reason && (
                                                    <p className="mt-1 text-[10px] text-[#79564B]">
                                                        {history.reason}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                        </div>

                        <button
                            type="button"
                            onClick={() => setDialog(null)}
                            className="mt-6 w-full rounded-lg bg-[#4E342E] py-3 text-xs font-semibold text-white transition hover:bg-[#361F1A]"
                        >
                            Tutup Detail
                        </button>

                    </div>

                </div>
            )}

        </div>
    )
}

export default SellerOrdersPage
