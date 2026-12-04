import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    Mail,
    Phone,
    MapPin,
    SlidersHorizontal,
    ClipboardList,
    CheckCircle2,
    Leaf,
    ArrowRight,
    LoaderCircle,
    AlertCircle,
    History,
    Coffee,
    CalendarDays,
    Package,
    Store,
} from 'lucide-react'
import { getBuyerProfile, getBuyerProfilePhoto } from '../../../api/buyer'

const numberFormatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
})

function formatNumber(value) {
    if (value == null || !Number.isFinite(Number(value))) return '—'
    return numberFormatter.format(Number(value))
}

function getInitials(name) {
    return String(name || '').trim().split(/\s+/).filter(Boolean)
        .slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('') || 'B'
}

// Foto dari bucket private diambil melalui API Laravel yang terautentikasi.
function ProfileAvatar({ profile }) {
    const [photoSrc, setPhotoSrc] = useState('')
    const [photoLoading, setPhotoLoading] = useState(false)
    const [photoFailed, setPhotoFailed] = useState(false)

    useEffect(() => {
        let cancelled = false
        let objectUrl = null

        setPhotoSrc('')
        setPhotoFailed(false)
        setPhotoLoading(false)

        if (profile.has_photo) {
            setPhotoLoading(true)
            getBuyerProfilePhoto()
                .then((blob) => {
                    if (cancelled) return
                    objectUrl = URL.createObjectURL(blob)
                    setPhotoSrc(objectUrl)
                })
                .catch(() => {
                    if (!cancelled) setPhotoFailed(true)
                })
                .finally(() => {
                    if (!cancelled) setPhotoLoading(false)
                })
        }

        return () => {
            cancelled = true
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [profile])

    return (
        <div className="shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#FFCEBE] text-[#795548] flex items-center justify-center text-2xl font-bold overflow-hidden">
                {photoSrc && !photoFailed ? (
                    <img
                        src={photoSrc}
                        alt={`Foto profil ${profile.name || 'Buyer'}`}
                        className="w-full h-full object-cover"
                        onError={() => setPhotoFailed(true)}
                    />
                ) : photoLoading ? (
                    <LoaderCircle size={25} className="animate-spin" role="status" aria-label="Memuat foto profil" />
                ) : (
                    <span aria-hidden="true">{getInitials(profile.name)}</span>
                )}
            </div>
            {photoFailed && (
                <p className="mt-1 max-w-24 text-[10px] text-[#75635C]" role="status">
                    Foto belum dapat dimuat.
                </p>
            )}
        </div>
    )
}

function ContactItem({ icon: Icon, label, value, detail, verified = false }) {
    return (
        <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl bg-[#FFF8F2] text-[#795548]">
                <Icon size={19} aria-hidden="true" />
            </div>
            <div className="min-w-0">
                <p className="text-xs text-[#75635C] mb-1">{label}</p>
                <p className="font-semibold text-sm sm:text-base text-[#361F1A] break-words whitespace-pre-line">
                    {value || 'Belum diisi'}
                </p>
                {detail && (
                    <p className={`mt-1 text-xs flex items-start gap-1 ${verified ? 'text-[#315B36]' : 'text-[#75635C]'}`}>
                        {verified && <CheckCircle2 size={13} className="shrink-0" aria-hidden="true" />}
                        {detail}
                    </p>
                )}
            </div>
        </div>
    )
}

function StatCard({ icon: Icon, tag, value, unit, title, description, green = false, darker = false }) {
    return (
        <article className={`rounded-2xl p-5 sm:p-6 shadow-sm ${darker ? 'bg-[#EEE5D9]' : 'bg-[#F9F0E3]'}`}>
            <div className="flex items-center justify-between gap-2 mb-5">
                <div className="w-11 h-11 rounded-xl bg-[#EEE4D7] text-[#361F1A] flex items-center justify-center">
                    <Icon size={22} aria-hidden="true" />
                </div>
                <span className={`rounded-md px-2.5 py-1 text-[10px] font-semibold tracking-wide ${green ? 'bg-[#C5EAC7] text-[#21472B]' : 'bg-[#F1E8DC] text-[#795548]'}`}>
                    {tag}
                </span>
            </div>
            <div className="flex items-baseline gap-1.5 mb-2 flex-wrap">
                <span className={`text-4xl lg:text-5xl font-bold tabular-nums ${darker ? 'text-[#143C20]' : 'text-[#361F1A]'}`}>
                    {formatNumber(value)}
                </span>
                <span className={`text-lg font-semibold ${darker ? 'text-[#315B36]' : 'text-[#795548]'}`}>{unit}</span>
            </div>
            <h3 className="font-bold text-sm text-[#361F1A] mb-1.5">{title}</h3>
            <p className="text-sm leading-relaxed text-[#75635C]">{description}</p>
        </article>
    )
}

const historyDateFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
})

function formatHistoryDate(value) {
    if (!value) return 'Tanggal tidak tersedia'
    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? 'Tanggal tidak tersedia'
        : historyDateFormatter.format(date)
}

function HistoryItem({ transaction }) {
    const [imageFailed, setImageFailed] = useState(false)

    return (
        <article className="flex flex-col sm:flex-row sm:items-start gap-4 p-4 sm:p-5">
            <div className="w-full h-36 sm:w-24 sm:h-24 shrink-0 rounded-xl bg-[#F5EBDD] overflow-hidden flex items-center justify-center">
                {transaction.primary_image_url && !imageFailed ? (
                    <img
                        src={transaction.primary_image_url}
                        alt={`Foto ${transaction.listing_title || 'listing ampas kopi'}`}
                        loading="lazy"
                        onError={() => setImageFailed(true)}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <Coffee size={30} className="text-[#A7897B]" aria-hidden="true" />
                )}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                    <h3 className="font-bold text-base text-[#361F1A] break-words">
                        {transaction.listing_title || 'Listing ampas kopi'}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 bg-[#E5F0DF] text-[#315B36] text-xs font-semibold shrink-0">
                        <CheckCircle2 size={14} aria-hidden="true" /> Selesai
                    </span>
                </div>
                <p className="flex items-center gap-2 text-sm text-[#75635C] break-words">
                    <Store size={15} className="shrink-0" aria-hidden="true" />
                    {transaction.seller_name || 'Penjual EcoBrew'}
                </p>
                <div className="flex items-center flex-wrap gap-x-4 gap-y-2 text-xs text-[#75635C]">
                    <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={15} aria-hidden="true" />
                        {formatHistoryDate(transaction.completed_at)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#315B36]">
                        <Package size={15} aria-hidden="true" />
                        {formatNumber(transaction.delivered_quantity_kg)} kg diterima
                    </span>
                </div>
                <p className="flex items-start gap-2 text-xs text-[#795548]">
                    <Leaf size={15} className="shrink-0" aria-hidden="true" />
                    {transaction.usage_profile_name || 'Tujuan penggunaan tidak tersedia'}
                </p>
                {transaction.request_code && (
                    <p className="text-[11px] text-[#86736A] break-all">
                        Kode permintaan: {transaction.request_code}
                    </p>
                )}
            </div>
        </article>
    )
}

function RecentHistory({ history }) {
    const entries = Array.isArray(history) ? history.slice(0, 3) : null

    return (
        <section className="mt-9 sm:mt-11" aria-labelledby="history-title">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                    <h2 id="history-title" className="flex items-center gap-2 text-xl font-bold text-[#361F1A]">
                        <History size={22} className="text-[#795548] shrink-0" aria-hidden="true" />
                        Riwayat Pemanfaatan Ampas Kopi
                    </h2>
                    <p className="mt-1 text-sm text-[#75635C]">
                        Maksimal tiga transaksi pengambilan selesai terbaru.
                    </p>
                </div>
                <Link to="/buyer/orders?status=completed" className="inline-flex items-center gap-2 text-sm font-semibold text-[#795548] hover:underline">
                    Lihat Semua <ArrowRight size={16} aria-hidden="true" />
                </Link>
            </div>
            <div className="rounded-2xl bg-white border border-[#E8DED5] shadow-sm overflow-hidden">
                {entries === null ? (
                    <div role="status" className="p-6 text-center text-sm text-[#75635C]">
                        Riwayat belum tersedia dari API profil. Coba muat ulang halaman.
                    </div>
                ) : entries.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 p-8 sm:p-12 text-center">
                        <div className="w-16 h-16 rounded-full bg-[#F5EBDD] flex items-center justify-center text-[#795548]">
                            <History size={30} aria-hidden="true" />
                        </div>
                        <h3 className="text-lg font-bold text-[#361F1A]">Belum Ada Riwayat Pemanfaatan</h3>
                        <p className="max-w-md text-sm leading-relaxed text-[#75635C]">
                            Riwayat akan muncul setelah transaksi pengambilan ampas kopi berhasil diselesaikan.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-[#F0E8E1]">
                        {entries.map((transaction) => (
                            <HistoryItem key={transaction.transaction_id} transaction={transaction} />
                        ))}
                    </div>
                )}
            </div>
        </section>
    )
}

export default function BuyerProfilePage() {
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [retry, setRetry] = useState(0)

    useEffect(() => {
        let cancelled = false

        async function fetchProfile() {
            setLoading(true)
            setError('')
            setProfile(null)
            try {
                const response = await getBuyerProfile()
                if (cancelled) return
                if (!response?.success || !response.data || !response.data.statistics) {
                    throw new Error('Respons profil tidak lengkap.')
                }
                setProfile(response.data)
            } catch (err) {
                if (cancelled) return
                const status = err.response?.status
                setError(status === 401
                    ? 'Sesi login berakhir. Silakan masuk kembali.'
                    : status === 403
                        ? 'Halaman ini hanya tersedia untuk Buyer aktif.'
                        : status >= 500
                            ? 'Server gagal memuat profil. Silakan coba lagi.'
                            : err.response?.data?.message || err.message || 'Gagal memuat profil.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        fetchProfile()
        return () => { cancelled = true }
    }, [retry])

    return (
        <div className="max-w-[1560px] mx-auto px-5 md:px-10 pt-9 pb-16 sm:pt-12 sm:pb-20">
            <header className="mb-8 sm:mb-10">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#361F1A]">Profil Saya</h1>
                <p className="mt-2 text-sm sm:text-base text-[#75635C] leading-relaxed">
                    Kelola informasi perorangan, koordinasi penjemputan berkala, dan tinjau jejak pemanfaatan kembali ampas kopi Anda.
                </p>
            </header>

            {loading && (
                <div role="status" className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-[#795548]">
                    <LoaderCircle size={34} className="animate-spin" aria-hidden="true" />
                    <p className="text-sm">Memuat profil Buyer...</p>
                </div>
            )}

            {!loading && error && (
                <section role="alert" className="rounded-2xl border border-[#EBD7D2] bg-white p-8 text-center">
                    <AlertCircle size={32} className="mx-auto mb-3 text-[#A14336]" aria-hidden="true" />
                    <h2 className="font-bold text-lg text-[#361F1A]">Profil gagal dimuat</h2>
                    <p className="mt-2 text-sm text-[#75635C]">{error}</p>
                    <button type="button" onClick={() => setRetry((previous) => previous + 1)} className="mt-5 rounded-xl bg-[#4E342E] text-white px-5 py-3 text-sm font-semibold hover:bg-[#361F1A] cursor-pointer">
                        Coba Lagi
                    </button>
                </section>
            )}

            {!loading && !error && profile && (
                <>
                    {/* Identitas dan kontak akun Buyer yang sedang login. */}
                    <section className="rounded-2xl bg-gradient-to-br from-white via-white to-[#EFF8EF] border border-[#F1E8DF] shadow-sm p-5 sm:p-8 lg:p-10">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-7 sm:mb-10">
                            <div className="flex items-center gap-4 sm:gap-6 min-w-0">
                                <ProfileAvatar profile={profile} />
                                <div className="min-w-0">
                                    <h2 className="text-xl sm:text-2xl font-bold text-[#361F1A] break-words">{profile.name}</h2>
                                    <p className="mt-1 text-sm text-[#75635C]">Pembeli EcoBrew</p>
                                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#75635C] whitespace-pre-line break-words">
                                        {profile.bio?.trim() || 'Belum ada bio. Tambahkan melalui Edit Profil.'}
                                    </p>
                                </div>
                            </div>
                            <Link to="/buyer/profile/edit" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#4E342E] text-white py-3 px-5 text-sm font-semibold hover:bg-[#361F1A] transition-colors shadow-sm">
                                <SlidersHorizontal size={17} aria-hidden="true" /> Edit Profil
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 bg-[#F6F0E7] rounded-2xl p-4 sm:p-6">
                            <ContactItem icon={Mail} label="Surat Elektronik" value={profile.email}
                                detail={profile.email_verified ? 'Email terverifikasi' : 'Email belum terverifikasi'} verified={profile.email_verified === true} />
                            <ContactItem icon={Phone} label="Nomor WhatsApp / Kontak" value={profile.phone}
                                detail={profile.phone ? 'Kontak untuk koordinasi pengambilan' : 'Tambahkan melalui Edit Profil'} />
                            <ContactItem icon={MapPin} label="Alamat Penerimaan & Pengolahan" value={profile.address}
                                detail={profile.has_location ? 'Koordinat lokasi tersimpan' : 'Koordinat lokasi belum tersedia'} />
                        </div>
                    </section>

                    {/* Statistik asli API, bukan nilai dari desain hi-fi. */}
                    <section className="mt-9 sm:mt-11" aria-labelledby="activity-title">
                        <h2 id="activity-title" className="text-xl font-bold text-[#361F1A] mb-5">Ringkasan Aktivitas Komunitas</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
                            <StatCard icon={ClipboardList} tag="DALAM ANTREAN" value={profile.statistics.active_requests}
                                unit="Permintaan" title="Permintaan Aktif" description="Permintaan yang menunggu konfirmasi, telah diterima, atau sudah dijadwalkan." />
                            <StatCard icon={CheckCircle2} tag="SELESAI" value={profile.statistics.completed_transactions}
                                unit="Siklus" title="Transaksi Selesai" description="Transaksi pengambilan yang sudah tercatat selesai di EcoBrew." green />
                            <StatCard icon={Leaf} tag="TERSALURKAN" value={profile.statistics.total_received_kg}
                                unit="kg" title="Total Ampas Diterima" description="Jumlah ampas kopi yang tercatat benar-benar disalurkan dalam transaksi selesai." green darker />
                        </div>
                        <Link to="/buyer/orders" className="inline-flex items-center gap-2 mt-4 text-sm font-semibold text-[#795548] hover:underline">
                            Lihat Pesanan Saya <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                    </section>

                    <RecentHistory history={profile.recent_history} />

                    <section className="mt-9 sm:mt-11 rounded-2xl bg-gradient-to-r from-[#4E342E] via-[#4E342E] to-[#3D3A2C] text-white shadow-sm p-6 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-bold">Ingin mengajukan jadwal penerimaan baru?</h2>
                            <p className="mt-2 text-sm text-[#E1C9BE] leading-relaxed">Temukan kedai kopi yang memiliki surplus ampas siap olah hari ini.</p>
                        </div>
                        <Link to="/buyer" className="inline-flex items-center justify-center gap-2 shrink-0 px-6 py-3 rounded-xl bg-[#FFF8F2] text-[#361F1A] font-semibold text-sm hover:bg-[#F1E5D8] transition-colors">
                            Jelajahi Beranda <ArrowRight size={17} aria-hidden="true" />
                        </Link>
                    </section>
                </>
            )}
        </div>
    )
}
