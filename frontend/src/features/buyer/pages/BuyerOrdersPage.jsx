import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
    ShoppingBag, Package, CalendarDays, Clock, MapPin, Store, Leaf,
    LoaderCircle, AlertCircle, RefreshCw, ChevronLeft, ChevronRight,
    ClipboardList, Coffee, MessageSquare, MessageCircle, CheckCircle2, XCircle,
} from 'lucide-react'
import { getBuyerOrders, cancelBuyerOrder } from '../../../api/buyer'
import { startBuyerConversation } from '../../../api/buyerChat'

const filters = [
    { label: 'Semua', value: '' },
    { label: 'Menunggu', value: 'pending' },
    { label: 'Diterima', value: 'accepted' },
    { label: 'Dijadwalkan', value: 'scheduled' },
    { label: 'Selesai', value: 'completed' },
    { label: 'Ditolak', value: 'rejected' },
    { label: 'Dibatalkan', value: 'cancelled' },
]

const statusConfig = {
    pending: { label: 'Menunggu Konfirmasi', color: 'bg-[#FFF1D6] text-[#8A5A13]', dot: 'bg-[#C58A28]' },
    accepted: { label: 'Diterima Penjual', color: 'bg-[#E7F0FF] text-[#315A91]', dot: 'bg-[#4C78B8]' },
    scheduled: { label: 'Terjadwal', color: 'bg-[#E7F3E8] text-[#2F6B3B]', dot: 'bg-[#4A9B5D]' },
    completed: { label: 'Selesai', color: 'bg-[#E7F3E8] text-[#2F6B3B]', dot: 'bg-[#4A9B5D]' },
    rejected: { label: 'Ditolak', color: 'bg-[#FDEBE8] text-[#A14336]', dot: 'bg-[#C45B4D]' },
    cancelled: { label: 'Dibatalkan', color: 'bg-[#EEEAE6] text-[#66564E]', dot: 'bg-[#8B817B]' },
}

const initialMeta = { current_page: 1, last_page: 1, per_page: 8, total: 0 }
const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 })

function formatDate(value) {
    if (!value) return '-'
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00+07:00`)
    if (Number.isNaN(date.getTime())) return '-'
    return date.toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
    })
}

function formatDateTime(value) {
    if (!value) return '-'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return '-'
    return date.toLocaleString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit',
        minute: '2-digit', timeZone: 'Asia/Jakarta',
    }) + ' WIB'
}

function StatusBadge({ status }) {
    const config = statusConfig[status] || {
        label: status || 'Tidak diketahui', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400',
    }
    return (
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${config.color}`}>
            <span className={`w-2 h-2 rounded-full ${config.dot}`} />
            {config.label}
        </span>
    )
}

function InfoItem({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-lg bg-[#F5EBDD] text-[#795548] flex items-center justify-center">
                <Icon size={17} />
            </div>
            <div className="min-w-0">
                <p className="text-xs text-[#86736A] mb-1">{label}</p>
                <p className="text-sm font-semibold text-ecobrew-primary wrap-break-word">{value || '-'}</p>
            </div>
        </div>
    )
}

function OrderCard({ order, onCancelled }) {
    const navigate = useNavigate()
    const [imageError, setImageError] = useState(false)
    const [startingChat, setStartingChat] = useState(false)
    const [chatError, setChatError] = useState('')
    const [cancelling, setCancelling] = useState(false)
    const [cancelError, setCancelError] = useState('')
    const listing = order.listing || {}
    const seller = listing.seller || {}
    const usage = order.usage_profile || {}
    const requestedTime = order.requested_time_from
        ? `${String(order.requested_time_from).slice(0, 5)}${order.requested_time_to ? ` – ${String(order.requested_time_to).slice(0, 5)}` : ''} WIB`
        : 'Belum ditentukan'
    const confirmedSchedule = order.confirmed_start_at ? formatDateTime(order.confirmed_start_at) : null
    const confirmedEnd = order.confirmed_end_at ? formatDateTime(order.confirmed_end_at) : null
    const pickupLocation = order.confirmed_handoff_point || listing.pickup_address || 'Lokasi belum ditentukan'
    const canCancel = ['pending', 'accepted', 'scheduled'].includes(order.status)

    async function handleCancelOrder() {
        if (!canCancel || cancelling) return

        const stockMessage = order.status === 'pending'
            ? 'Pesanan masih menunggu konfirmasi dan belum memiliki reservasi stok.'
            : 'Pesanan sudah diterima atau dijadwalkan. Reservasi stok akan dilepaskan kembali.'
        const confirmed = window.confirm(
            `Batalkan pesanan ${order.request_code || ''}?\n\n${stockMessage}\n\nTindakan ini tidak dapat dibatalkan.`
        )

        if (!confirmed) return

        setCancelling(true)
        setCancelError('')

        try {
            const response = await cancelBuyerOrder(order.id)
            onCancelled?.(response?.message || 'Pesanan berhasil dibatalkan.')
        } catch (error) {
            const validationErrors = error.response?.data?.errors
            const validationMessage = validationErrors
                ? Object.values(validationErrors).flat()[0]
                : null
            setCancelError(
                validationMessage
                || error.response?.data?.message
                || error.message
                || 'Pesanan gagal dibatalkan. Silakan coba lagi.'
            )
        } finally {
            setCancelling(false)
        }
    }

    async function handleStartChat() {
        if (!listing.id || !seller.id || startingChat) return

        setStartingChat(true)
        setChatError('')

        try {
            // Backend mengidentifikasi Seller dari listing_id, bukan dari input Seller ID.
            // Jika percakapan sudah ada, backend mengembalikan percakapan yang sama.
            const conversation = await startBuyerConversation(listing.id)
            const conversationId = conversation?.id ?? conversation?.conversation?.id

            if (!conversationId) {
                throw new Error('ID percakapan tidak ditemukan dari server.')
            }

            navigate(`/buyer/chat?conversation=${encodeURIComponent(conversationId)}`)
        } catch (error) {
            console.error('Gagal membuka chat Seller dari pesanan:', error)
            setChatError(
                error.response?.data?.message
                || error.message
                || 'Chat dengan Seller belum dapat dibuka. Silakan coba lagi.'
            )
        } finally {
            setStartingChat(false)
        }
    }

    return (
        <article className="bg-white border border-[#E8DED5] rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
                <div className="min-w-0">
                    <p className="text-xs text-[#86736A] mb-1">Kode Permintaan</p>
                    <p className="font-bold text-ecobrew-primary break-all">{order.request_code}</p>
                    <p className="text-xs text-[#86736A] mt-2">Diajukan {formatDateTime(order.created_at)}</p>
                </div>
                <StatusBadge status={order.status} />
            </div>
            <div className="border-t border-[#F0E8E1] pt-5">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="w-full sm:w-32 h-32 shrink-0 rounded-xl overflow-hidden bg-[#F5EBDD] flex items-center justify-center">
                        {listing.primary_image_url && !imageError ? (
                            <img src={listing.primary_image_url} alt={listing.title || 'Foto listing'} className="w-full h-full object-cover" onError={() => setImageError(true)} />
                        ) : <Coffee size={36} className="text-[#A7897B]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-ecobrew-primary mb-2 wrap-break-word">{listing.title || 'Listing tidak tersedia'}</h3>
                        <div className="flex items-center gap-2 text-sm text-[#75635C] mb-3">
                            <Store size={16} />
                            <span className="wrap-break-word">{seller.business_name || seller.name || 'Penjual EcoBrew'}</span>
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-full bg-[#F5EBDD] px-3 py-2 text-sm font-semibold text-[#795548]">
                            <Leaf size={15} />
                            {listing.contribution_scheme === 'free' ? 'Gratis / Donasi' : `Rp ${formatNumber(listing.price_per_kg)} / kg`}
                        </div>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-6 pt-5 border-t border-[#F0E8E1]">
                <InfoItem icon={Package} label="Jumlah Diminta" value={`${formatNumber(order.requested_quantity_kg)} kg`} />
                <InfoItem icon={Leaf} label="Tujuan Penggunaan" value={usage.name || 'Tidak tersedia'} />
                <InfoItem icon={CalendarDays} label="Tanggal Pengambilan" value={formatDate(order.requested_pickup_date)} />
                <InfoItem icon={Clock} label="Preferensi Waktu" value={requestedTime} />
                <InfoItem icon={MapPin} label="Titik Pengambilan" value={pickupLocation} />
                <InfoItem icon={ClipboardList} label="Tanggal Pengumpulan Batch" value={formatDate(order.batch?.collected_on)} />
            </div>
            {confirmedSchedule && (
                <div className="mt-5 rounded-xl bg-[#EAF3E7] border border-[#D7E7D1] p-4">
                    <div className="flex items-center gap-2 mb-3 text-[#315B36]">
                        <CheckCircle2 size={18} />
                        <p className="font-semibold text-sm">Jadwal Final dari Penjual</p>
                    </div>
                    <p className="text-sm text-[#456448]">Mulai: {confirmedSchedule}</p>
                    {confirmedEnd && <p className="text-sm text-[#456448] mt-1">Selesai: {confirmedEnd}</p>}
                    {order.confirmed_handoff_point && <p className="text-sm text-[#456448] mt-2">Lokasi: {order.confirmed_handoff_point}</p>}
                    {order.seller_instructions && <p className="text-sm text-[#456448] mt-2 whitespace-pre-line">Instruksi: {order.seller_instructions}</p>}
                </div>
            )}
            {order.buyer_note && (
                <div className="mt-5 rounded-xl bg-[#FCF9F5] border border-[#E8DED5] p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <MessageSquare size={16} />
                        <p className="text-sm font-semibold">Catatan Kamu</p>
                    </div>
                    <p className="text-sm text-[#75635C] whitespace-pre-line">{order.buyer_note}</p>
                </div>
            )}
            {order.seller_note && (
                <div className="mt-4 rounded-xl bg-[#F5EBDD] p-4">
                    <p className="text-sm font-semibold mb-2">Catatan Penjual</p>
                    <p className="text-sm text-[#75635C] whitespace-pre-line">{order.seller_note}</p>
                </div>
            )}
            {order.status === 'rejected' && order.rejection_reason && (
                <div className="mt-4 rounded-xl bg-[#FDEBE8] border border-[#F5D3CD] p-4">
                    <p className="text-sm font-semibold text-[#A14336] mb-2">Alasan Penolakan</p>
                    <p className="text-sm text-[#8E5148]">{order.rejection_reason}</p>
                </div>
            )}

            <div className="mt-6 pt-5 border-t border-[#F0E8E1]">
                <div className="flex flex-col sm:flex-row gap-3">
                    {canCancel && (
                        <button
                            type="button"
                            onClick={handleCancelOrder}
                            disabled={cancelling || startingChat}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#D9A49B] bg-white px-5 py-3 text-sm font-semibold text-[#A14336] transition-colors hover:bg-[#FDEBE8] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {cancelling
                                ? <LoaderCircle size={17} className="animate-spin" />
                                : <XCircle size={17} />}
                            {cancelling ? 'Membatalkan...' : 'Batalkan Pesanan'}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleStartChat}
                        disabled={startingChat || cancelling || !listing.id || !seller.id}
                        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-ecobrew-brown px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3B2722] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {startingChat
                            ? <LoaderCircle size={17} className="animate-spin" />
                            : <MessageCircle size={17} />}
                        {startingChat ? 'Membuka Chat...' : 'Chat dengan Seller'}
                    </button>
                </div>
                {cancelError && (
                    <p role="alert" className="mt-3 text-sm text-[#A14336]">{cancelError}</p>
                )}
                {chatError && (
                    <p role="alert" className="mt-3 text-sm text-[#A14336]">{chatError}</p>
                )}
                {(!listing.id || !seller.id) && (
                    <p className="mt-3 text-xs text-[#86736A]">Informasi penjual tidak tersedia untuk pesanan ini.</p>
                )}
            </div>
        </article>
    )
}

export default function BuyerOrdersPage() {
    // URL menjadi sumber filter: link dari Profil memakai ?status=completed.
    // Menyimpan halaman di URL juga membuat tombol Back/Forward konsisten.
    const [searchParams, setSearchParams] = useSearchParams()
    const rawStatus = searchParams.get('status') || ''
    const status = filters.some((item) => item.value === rawStatus) ? rawStatus : ''
    const rawPage = Number(searchParams.get('page') || 1)
    const currentPage = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1

    const [orders, setOrders] = useState([])
    const [meta, setMeta] = useState(initialMeta)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [retry, setRetry] = useState(0)
    const [notice, setNotice] = useState('')

    useEffect(() => {
        let cancelled = false
        async function fetchOrders() {
            setLoading(true)
            setError('')
            try {
                const params = { page: currentPage, per_page: 8 }
                if (status) params.status = status
                const response = await getBuyerOrders(params)
                if (cancelled) return
                setOrders(Array.isArray(response.data) ? response.data : [])
                setMeta(response.meta || initialMeta)
            } catch (err) {
                if (cancelled) return
                console.error('Gagal mengambil pesanan Buyer:', err)
                setOrders([])
                setMeta(initialMeta)
                if (err.response?.status === 401) setError('Sesi login berakhir. Silakan login kembali.')
                else if (err.response?.status === 403) setError('Kamu tidak memiliki akses ke halaman pesanan.')
                else setError(err.response?.data?.message || 'Gagal memuat daftar pesanan. Silakan coba lagi.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        fetchOrders()
        return () => { cancelled = true }
    }, [status, currentPage, retry])

    function handleOrderCancelled(message) {
        setNotice(message)
        setRetry((prev) => prev + 1)
    }

    function handleStatusChange(value) {
        setNotice('')
        const next = new URLSearchParams(searchParams)
        if (value) next.set('status', value)
        else next.delete('status')
        next.delete('page')
        setSearchParams(next)
    }

    function handlePageChange(page) {
        if (page < 1 || page > meta.last_page) return
        const next = new URLSearchParams(searchParams)
        if (page === 1) next.delete('page')
        else next.set('page', String(page))
        setSearchParams(next)
    }

    return (
        <div className="max-w-[1560px] mx-auto px-5 md:px-10 py-8">
            <section className="mb-7">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-11 h-11 rounded-xl bg-[#F5EBDD] text-[#795548] flex items-center justify-center">
                                <ShoppingBag size={23} />
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-ecobrew-primary">Pesanan Saya</h1>
                        </div>
                        <p className="text-sm text-[#75635C]">Pantau permintaan pengambilan ampas kopi dan jadwal dari penjual.</p>
                    </div>
                    <button type="button" onClick={() => setRetry((prev) => prev + 1)} disabled={loading} className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#D8C6BA] text-sm font-semibold hover:bg-[#F5EBDD] transition-colors disabled:opacity-50">
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Perbarui
                    </button>
                </div>
            </section>
            <section className="mb-6">
                <div className="flex items-center gap-2 overflow-x-auto pb-2" aria-label="Filter status pesanan">
                    {filters.map((item) => (
                        <button key={item.value || 'all'} type="button" aria-pressed={status === item.value} onClick={() => handleStatusChange(item.value)} className={`shrink-0 px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${status === item.value ? 'bg-ecobrew-brown text-white' : 'bg-white border border-[#E8DED5] text-[#594843] hover:bg-[#F5EBDD]'}`}>
                            {item.label}
                        </button>
                    ))}
                </div>
            </section>
            {notice && (
                <div role="status" className="mb-5 rounded-xl border border-[#D7E7D1] bg-[#EAF3E7] px-4 py-3 text-sm text-[#315B36]">
                    {notice}
                </div>
            )}
            {!loading && !error && <p className="text-sm text-[#86736A] mb-4">Menampilkan {orders.length} pesanan dari {meta.total} pesanan</p>}
            {loading && (
                <div role="status" className="min-h-[35vh] flex flex-col items-center justify-center gap-4">
                    <LoaderCircle size={38} className="animate-spin text-[#795548]" />
                    <p className="text-sm text-[#75635C]">Memuat daftar pesanan...</p>
                </div>
            )}
            {!loading && error && (
                <div role="alert" className="bg-white border border-[#F0D2CC] rounded-2xl p-8 text-center">
                    <AlertCircle size={42} className="mx-auto mb-4 text-[#A14336]" />
                    <h2 className="text-lg font-bold mb-2">Pesanan gagal dimuat</h2>
                    <p className="text-sm text-[#75635C] mb-6">{error}</p>
                    <button type="button" onClick={() => setRetry((prev) => prev + 1)} className="px-5 py-3 rounded-xl bg-ecobrew-brown text-white text-sm font-semibold">Coba Lagi</button>
                </div>
            )}
            {!loading && !error && orders.length === 0 && (
                <div className="bg-white border border-[#E8DED5] rounded-2xl p-8 sm:p-12 text-center">
                    <div className="w-16 h-16 rounded-full bg-[#F5EBDD] flex items-center justify-center mx-auto mb-5">
                        <ClipboardList size={30} className="text-[#795548]" />
                    </div>
                    <h2 className="text-xl font-bold text-ecobrew-primary mb-2">{status === 'completed' && meta.total === 0 ? 'Belum Ada Pesanan Selesai' : 'Belum Ada Pesanan'}</h2>
                    <p className="text-sm text-[#75635C] max-w-md mx-auto mb-6">
                        {currentPage > meta.last_page ? 'Halaman ini tidak memiliki pesanan. Kembali ke halaman pertama.' : status === 'completed' ? 'Riwayat pengambilan akan muncul setelah pesanan diselesaikan.' : status ? 'Belum ada pesanan dengan status ini.' : 'Kamu belum mengajukan permintaan pengambilan ampas kopi. Yuk, cari listing yang sesuai kebutuhanmu.'}
                    </p>
                    {currentPage > meta.last_page ? (
                        <button type="button" onClick={() => handlePageChange(1)} className="inline-flex px-5 py-3 rounded-xl bg-ecobrew-brown text-white text-sm font-semibold">Kembali ke Halaman Pertama</button>
                    ) : status ? (
                        <button type="button" onClick={() => handleStatusChange('')} className="inline-flex px-5 py-3 rounded-xl bg-ecobrew-brown text-white text-sm font-semibold">Lihat Semua Pesanan</button>
                    ) : (
                        <Link to="/buyer" className="inline-flex px-5 py-3 rounded-xl bg-ecobrew-brown text-white text-sm font-semibold hover:bg-[#3B2722]">Cari Ampas Kopi</Link>
                    )}
                </div>
            )}
            {!loading && !error && orders.length > 0 && (
                <div className="space-y-5">
                    {orders.map((order) => (
                        <OrderCard
                            key={order.id}
                            order={order}
                            onCancelled={handleOrderCancelled}
                        />
                    ))}
                </div>
            )}
            {!loading && !error && orders.length > 0 && meta.last_page > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-4 mt-8">
                    <p className="text-sm text-[#75635C]">Halaman {meta.current_page} dari {meta.last_page}</p>
                    <div className="flex items-center gap-2">
                        <button type="button" aria-label="Halaman sebelumnya" disabled={currentPage <= 1} onClick={() => handlePageChange(currentPage - 1)} className="w-10 h-10 rounded-xl border border-[#D8C6BA] flex items-center justify-center disabled:opacity-40 hover:bg-[#F5EBDD]">
                            <ChevronLeft size={19} />
                        </button>
                        <button type="button" aria-label="Halaman berikutnya" disabled={currentPage >= meta.last_page} onClick={() => handlePageChange(currentPage + 1)} className="w-10 h-10 rounded-xl border border-[#D8C6BA] flex items-center justify-center disabled:opacity-40 hover:bg-[#F5EBDD]">
                            <ChevronRight size={19} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
