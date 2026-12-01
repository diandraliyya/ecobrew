import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    Activity,
    AlertCircle,
    ArrowUpRight,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Clock3,
    Layers,
    LoaderCircle,
    Package,
    RefreshCw,
    Scale,
    Truck,
    XCircle,
} from 'lucide-react'

import SellerNavbar from '../components/layout/SellerNavbar'
import api from '../services/api'

// ==========================================
// KONSTANTA
// ==========================================

const STATUS_META = {
    pending: {
        label: 'Menunggu Konfirmasi',
        color: '#D69B45',
        className: 'bg-[#FFF3DF] text-[#9A681F]',
    },
    accepted: {
        label: 'Diterima',
        color: '#8C9F78',
        className: 'bg-[#EDF1E8] text-[#647B50]',
    },
    scheduled: {
        label: 'Terjadwal',
        color: '#7896B7',
        className: 'bg-[#EAF0F7] text-[#526F91]',
    },
    completed: {
        label: 'Selesai',
        color: '#729B79',
        className: 'bg-[#E9F2E9] text-[#527B59]',
    },
    rejected: {
        label: 'Ditolak',
        color: '#C77E72',
        className: 'bg-[#F9ECE9] text-[#A65D53]',
    },
    cancelled: {
        label: 'Dibatalkan',
        color: '#A69B94',
        className: 'bg-[#F1ECE8] text-[#75665F]',
    },
}

// ==========================================
// HELPER
// ==========================================

function formatKg(value) {
    return Number(value || 0).toLocaleString('id-ID', {
        maximumFractionDigits: 2,
    })
}

function formatDate(value) {
    if (!value) return '-'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return '-'

    return new Intl.DateTimeFormat('id-ID', {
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
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date)
}

// ==========================================
// KOMPONEN KPI
// ==========================================

function StatCard({ icon: Icon, label, value, unit, description }) {
    return (
        <div className="rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">

            <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EDE3] text-[#795B49]">
                    <Icon size={21} />
                </div>

                <ArrowUpRight
                    size={18}
                    className="text-[#C0B2A6]"
                />
            </div>

            <p className="mt-5 text-sm text-[#95867B]">
                {label}
            </p>

            <div className="mt-1 flex items-baseline gap-1.5">
                <h3 className="text-3xl font-bold tracking-tight text-[#361F1A]">
                    {value}
                </h3>

                {unit && (
                    <span className="text-sm text-[#95867B]">
                        {unit}
                    </span>
                )}
            </div>

            <p className="mt-2 text-xs text-[#A18F82]">
                {description}
            </p>
        </div>
    )
}

// ==========================================
// KOMPONEN STATUS
// ==========================================

function StatusBadge({ status }) {
    const meta = STATUS_META[status] || {
        label: status || 'Tidak diketahui',
        className: 'bg-gray-100 text-gray-600',
    }

    return (
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${meta.className}`}>
            {meta.label}
        </span>
    )
}

// ==========================================
// HALAMAN DASHBOARD
// ==========================================

function SellerDashboardPage() {
    const [dashboard, setDashboard] = useState(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState('')

    const loadDashboard = useCallback(async () => {
        setRefreshing(true)
        setError('')

        try {
            const response = await api.get(
                '/api/v1/seller/dashboard'
            )

            setDashboard(response.data.data)

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Gagal mengambil data dashboard.'
            )
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }, [])

    useEffect(() => {
        loadDashboard()
    }, [loadDashboard])

    // =====================================
    // DATA GRAFIK
    // =====================================

    const monthlyData = dashboard?.monthly_deliveries || []
    const orderStatuses = dashboard?.order_statuses || []

    const maxDelivery = Math.max(
        1,
        ...monthlyData.map(item => Number(item.delivered_kg || 0))
    )

    const totalOrders = orderStatuses.reduce(
        (sum, item) => sum + Number(item.total || 0),
        0
    )

    const donutGradient = useMemo(() => {
        if (!totalOrders) {
            return 'conic-gradient(#EFE6DE 0% 100%)'
        }

        let current = 0

        const segments = orderStatuses
            .filter(item => Number(item.total) > 0)
            .map(item => {
                const start = current

                current += (
                    Number(item.total) / totalOrders
                ) * 100

                const color = STATUS_META[item.status]?.color || '#A69B94'

                return `${color} ${start}% ${current}%`
            })

        return `conic-gradient(${segments.join(', ')})`
    }, [orderStatuses, totalOrders])

    // =====================================
    // LOADING
    // =====================================

    if (loading) {
        return (
            <div className="min-h-screen bg-[#FFF8F2]">
                <SellerNavbar />

                <div className="flex min-h-[65vh] flex-col items-center justify-center">
                    <LoaderCircle
                        size={36}
                        className="animate-spin text-[#795B49]"
                    />

                    <p className="mt-4 text-sm text-[#95867B]">
                        Menyiapkan dashboard penjualan...
                    </p>
                </div>
            </div>
        )
    }

    // =====================================
    // MAIN PAGE
    // =====================================

    return (
        <div className="min-h-screen bg-[#FFF8F2] text-[#361F1A]">
            <SellerNavbar />

            <main className="mx-auto max-w-[1500px] px-4 pb-12 pt-8 sm:px-7 lg:px-10">

                {/* HEADER */}
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                    <div>
                        <p className="mb-2 text-xs text-[#A18F82]">
                            Penjual / Dashboard
                        </p>

                        <h1 className="text-2xl font-bold sm:text-3xl">
                            Dashboard Penjualan
                        </h1>

                        <p className="mt-2 text-sm text-[#95867B]">
                            Pantau performa usaha dan aktivitas penyaluran ampas kopi Anda.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadDashboard}
                        disabled={refreshing}
                        className="flex items-center gap-2 rounded-xl border border-[#E9DED4] bg-white px-4 py-2.5 text-sm font-semibold text-[#705B4D] transition hover:bg-[#F8F0E7] disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? 'animate-spin' : ''}
                        />
                        Perbarui Data
                    </button>
                </div>

                {/* ERROR */}
                {error && (
                    <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <div className="flex items-center gap-2">
                            <AlertCircle size={19} />
                            {error}
                        </div>

                        <button
                            onClick={loadDashboard}
                            className="font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                {!error && dashboard && (
                    <>

                        {/* KPI */}
                        <section>
                            <div className="mb-4">
                                <h2 className="font-bold text-[#361F1A]">
                                    Ringkasan Usaha
                                </h2>

                                <p className="mt-1 text-xs text-[#A18F82]">
                                    Ikhtisar performa usaha Anda.
                                </p>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                                <StatCard
                                    icon={Scale}
                                    label="Total Ampas Tersalurkan"
                                    value={formatKg(dashboard.total_delivered_kg)}
                                    unit="kg"
                                    description="Akumulasi seluruh penyaluran selesai"
                                />

                                <StatCard
                                    icon={Layers}
                                    label="Batch Tersedia"
                                    value={dashboard.available_batches ?? 0}
                                    description="Batch dengan stok yang masih tersedia"
                                />

                                <StatCard
                                    icon={Truck}
                                    label="Penjemputan Selesai"
                                    value={dashboard.completed_pickups ?? 0}
                                    description="Transaksi penyaluran berhasil"
                                />

                                <StatCard
                                    icon={Package}
                                    label="Listing Aktif"
                                    value={dashboard.active_listings ?? 0}
                                    description="Listing yang sedang dipublikasikan"
                                />

                            </div>
                        </section>

                        {/* CHARTS */}
                        <section className="mt-8 grid gap-5 lg:grid-cols-5">

                            {/* GRAFIK PENYALURAN */}
                            <div className="rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm lg:col-span-3">

                                <div className="mb-6">
                                    <h2 className="font-bold text-[#361F1A]">
                                        Tren Penyaluran Ampas
                                    </h2>

                                    <p className="mt-1 text-xs text-[#A18F82]">
                                        Volume ampas yang berhasil disalurkan dalam 6 bulan terakhir.
                                    </p>
                                </div>

                                <div className="flex h-52 items-end justify-between gap-3 border-b border-[#EFE6DE] px-1">

                                    {monthlyData.map((item) => {
                                        const value = Number(item.delivered_kg || 0)

                                        const height = value > 0
                                            ? Math.max(5, (value / maxDelivery) * 100)
                                            : 0

                                        return (
                                            <div
                                                key={item.month}
                                                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                                            >
                                                <span className="text-[10px] font-medium text-[#8B786B]">
                                                    {formatKg(value)}
                                                </span>

                                                <div className="flex h-[75%] w-full items-end justify-center">
                                                    <div
                                                        style={{
                                                            height: `${height}%`,
                                                            minHeight: value > 0 ? '5px' : '0',
                                                        }}
                                                        className="w-full max-w-12 rounded-t-lg bg-[#98765F] transition-all duration-500 hover:bg-[#684B3D]"
                                                        title={`${formatKg(value)} kg`}
                                                    />
                                                </div>

                                                <span className="pb-2 text-[11px] font-medium text-[#95867B]">
                                                    {item.label}
                                                </span>
                                            </div>
                                        )
                                    })}

                                </div>

                                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#95867B]">
                                    <span className="h-2.5 w-2.5 rounded-sm bg-[#98765F]" />
                                    Ampas tersalurkan (kg)
                                </div>

                            </div>

                            {/* DISTRIBUSI STATUS */}
                            <div className="rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm lg:col-span-2">

                                <div className="mb-5">
                                    <h2 className="font-bold text-[#361F1A]">
                                        Status Pesanan
                                    </h2>

                                    <p className="mt-1 text-xs text-[#A18F82]">
                                        Distribusi seluruh pesanan yang masuk.
                                    </p>
                                </div>

                                <div className="flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">

                                    <div
                                        className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
                                        style={{
                                            background: donutGradient,
                                        }}
                                    >
                                        <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                                            <span className="text-3xl font-bold text-[#361F1A]">
                                                {totalOrders}
                                            </span>

                                            <span className="text-xs text-[#95867B]">
                                                Total Pesanan
                                            </span>
                                        </div>
                                    </div>

                                    <div className="w-full space-y-3">
                                        {orderStatuses.map(item => (
                                            <div
                                                key={item.status}
                                                className="flex items-center justify-between gap-2 text-xs"
                                            >
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <span
                                                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                        style={{
                                                            backgroundColor: STATUS_META[item.status]?.color || '#A69B94',
                                                        }}
                                                    />

                                                    <span className="truncate text-[#76665D]">
                                                        {item.label}
                                                    </span>
                                                </div>

                                                <span className="font-bold text-[#361F1A]">
                                                    {item.total}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                </div>

                            </div>

                        </section>

                        {/* UPCOMING PICKUPS & RECENT ACTIVITIES */}
                        <section className="mt-8 grid gap-5 lg:grid-cols-2">

                            {/* JADWAL */}
                            <div className="rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm">

                                <div className="mb-5 flex items-center justify-between">
                                    <div>
                                        <h2 className="font-bold text-[#361F1A]">
                                            Jadwal Penjemputan
                                        </h2>

                                        <p className="mt-1 text-xs text-[#A18F82]">
                                            Lima jadwal mendatang.
                                        </p>
                                    </div>

                                    <CalendarDays
                                        size={21}
                                        className="text-[#98765F]"
                                    />
                                </div>

                                {dashboard.upcoming_pickups?.length > 0 ? (
                                    <div className="space-y-4">

                                        {dashboard.upcoming_pickups.map(item => (
                                            <div
                                                key={item.id}
                                                className="rounded-xl border border-[#F0E8E0] p-4"
                                            >
                                                <div className="flex flex-wrap items-start justify-between gap-2">

                                                    <div>
                                                        <p className="text-sm font-semibold text-[#49352D]">
                                                            {item.listing_title}
                                                        </p>

                                                        <p className="mt-1 text-xs text-[#95867B]">
                                                            {item.request_code}
                                                        </p>
                                                    </div>

                                                    <span className="rounded-lg bg-[#EAF0F7] px-2.5 py-1 text-xs font-semibold text-[#526F91]">
                                                        Terjadwal
                                                    </span>

                                                </div>

                                                <div className="mt-3 grid gap-2 text-xs text-[#76665D] sm:grid-cols-2">

                                                    <p className="flex items-center gap-2">
                                                        <CalendarDays size={14} />
                                                        {formatDate(item.confirmed_start_at)}
                                                    </p>

                                                    <p className="flex items-center gap-2">
                                                        <Clock3 size={14} />
                                                        {formatDateTime(item.confirmed_start_at)}
                                                    </p>

                                                    <p className="flex items-center gap-2">
                                                        <Scale size={14} />
                                                        {formatKg(item.quantity_kg)} kg
                                                    </p>

                                                    <p className="flex items-center gap-2">
                                                        <ClipboardList size={14} />
                                                        {item.buyer_name || 'Pembeli'}
                                                    </p>

                                                </div>
                                            </div>
                                        ))}

                                    </div>
                                ) : (
                                    <div className="flex min-h-36 flex-col items-center justify-center text-center">
                                        <CalendarDays
                                            size={30}
                                            className="text-[#C9B9AA]"
                                        />

                                        <p className="mt-3 text-sm font-medium text-[#76665D]">
                                            Belum ada jadwal penjemputan
                                        </p>

                                        <p className="mt-1 text-xs text-[#A18F82]">
                                            Jadwal yang sudah dikonfirmasi akan muncul di sini.
                                        </p>
                                    </div>
                                )}

                            </div>

                            {/* AKTIVITAS */}
                            <div className="rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm">

                                <div className="mb-5 flex items-center justify-between">
                                    <div>
                                        <h2 className="font-bold text-[#361F1A]">
                                            Aktivitas Terbaru
                                        </h2>

                                        <p className="mt-1 text-xs text-[#A18F82]">
                                            Riwayat aktivitas pesanan Anda.
                                        </p>
                                    </div>

                                    <Activity
                                        size={21}
                                        className="text-[#98765F]"
                                    />
                                </div>

                                {dashboard.recent_activities?.length > 0 ? (
                                    <div className="space-y-4">

                                        {dashboard.recent_activities.map(item => (
                                            <div
                                                key={item.id}
                                                className="flex gap-3 border-b border-[#F2EBE5] pb-4 last:border-0 last:pb-0"
                                            >
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5EDE3] text-[#795B49]">
                                                    {item.status === 'completed'
                                                        ? <CheckCircle2 size={17} />
                                                        : item.status === 'rejected'
                                                            ? <XCircle size={17} />
                                                            : <ClipboardList size={17} />
                                                    }
                                                </div>

                                                <div className="min-w-0 flex-1">

                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <p className="text-sm font-semibold text-[#49352D]">
                                                            {item.request_code}
                                                        </p>

                                                        <StatusBadge status={item.status} />
                                                    </div>

                                                    <p className="mt-1 text-xs text-[#76665D]">
                                                        {item.listing_title}
                                                    </p>

                                                    <p className="mt-1 text-xs text-[#A18F82]">
                                                        {item.buyer_name || 'Pembeli'}
                                                    </p>

                                                    <p className="mt-2 text-[11px] text-[#A18F82]">
                                                        Diperbarui: {formatDateTime(item.updated_at)}
                                                    </p>

                                                </div>
                                            </div>
                                        ))}

                                    </div>
                                ) : (
                                    <div className="flex min-h-36 flex-col items-center justify-center text-center">
                                        <Activity
                                            size={30}
                                            className="text-[#C9B9AA]"
                                        />

                                        <p className="mt-3 text-sm font-medium text-[#76665D]">
                                            Belum ada aktivitas
                                        </p>

                                        <p className="mt-1 text-xs text-[#A18F82]">
                                            Aktivitas pesanan akan muncul di sini.
                                        </p>
                                    </div>
                                )}

                            </div>

                        </section>

                    </>
                )}

            </main>
        </div>
    )
}

export default SellerDashboardPage
