import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    ArrowRight,
    Coffee,
    Droplets,
    Package,
    CalendarDays,
    Clock,
    MapPin,
    Store,
    CheckCircle2,
    MessageCircle,
    LoaderCircle,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Leaf,
} from 'lucide-react'

import { getBuyerListingDetail } from '../../../api/buyer'

const dayNames = {
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
    6: 'Sabtu',
    7: 'Minggu',
}

const materialNames = {
    paper_filter: 'Kertas filter',
    tissue: 'Tisu',
    plastic: 'Plastik',
    cup: 'Gelas',
    other: 'Bahan lainnya',
}

const formatNumber = (value) =>
    Number(value || 0).toLocaleString('id-ID', {
        maximumFractionDigits: 2,
    })

const formatCurrency = (value) =>
    `Rp ${formatNumber(value)}`

const formatTime = (value) =>
    value ? String(value).slice(0, 5) : '-'

const formatDate = (value) => {
    if (!value) return 'Belum tersedia'

    return new Date(
        `${value.slice(0, 10)}T00:00:00+07:00`
    ).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    })
}

const formatDays = (days) => {
    if (!Array.isArray(days) || days.length === 0) {
        return 'Belum ditentukan'
    }

    return days.map((day) => dayNames[day] || day).join(', ')
}

function SpecificationItem({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3 rounded-xl bg-[#FFF8F2] p-4">

            <div className="w-9 h-9 rounded-lg bg-[#F1E4D8] flex items-center justify-center shrink-0">
                <Icon size={19} className="text-[#795548]" />
            </div>

            <div className="min-w-0">
                <p className="text-xs text-[#86736A] mb-1">
                    {label}
                </p>

                <p className="text-sm font-semibold text-[#361F1A] break-words">
                    {value}
                </p>
            </div>

        </div>
    )
}

export default function BuyerDetailListingPage() {
    const { id } = useParams()

    const [listing, setListing] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [retry, setRetry] = useState(0)

    const [activeImage, setActiveImage] = useState(0)
    const [failedImages, setFailedImages] = useState([])

    const [quantity, setQuantity] = useState('')
    const [pickupDate, setPickupDate] = useState('')
    const [pickupTime, setPickupTime] = useState('')
    const [notes, setNotes] = useState('')
    const [formError, setFormError] = useState('')
    const [formNotice, setFormNotice] = useState('')

    // Mengambil detail listing dari Laravel
    useEffect(() => {
        let cancelled = false

        async function fetchDetail() {
            setLoading(true)
            setError('')
            setListing(null)

            setActiveImage(0)
            setFailedImages([])
            setQuantity('')
            setPickupDate('')
            setPickupTime('')
            setNotes('')
            setFormError('')
            setFormNotice('')

            try {
                const response = await getBuyerListingDetail(id)

                if (!cancelled) {
                    setListing(response.data)
                }

            } catch (err) {
                if (cancelled) return

                if (err.response?.status === 404) {
                    setError(
                        'Listing tidak ditemukan atau sudah tidak aktif.'
                    )
                } else if (err.response?.status === 401) {
                    setError(
                        'Sesi login berakhir. Silakan login kembali.'
                    )
                } else if (err.response?.status === 403) {
                    setError(
                        'Kamu tidak memiliki akses ke listing ini.'
                    )
                } else {
                    setError(
                        'Gagal memuat detail listing. Silakan coba lagi.'
                    )
                }

                console.error('Detail listing:', err)

            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        fetchDetail()

        return () => {
            cancelled = true
        }

    }, [id, retry])

    if (loading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">

                <LoaderCircle
                    size={36}
                    className="animate-spin text-[#795548]"
                />

                <p className="text-sm text-[#75635C]">
                    Memuat detail ampas kopi...
                </p>

            </div>
        )
    }

    if (error || !listing) {
        return (
            <div className="max-w-2xl mx-auto px-5 py-16">

                <div className="bg-white rounded-2xl p-8 text-center">

                    <AlertCircle
                        size={42}
                        className="mx-auto mb-4 text-[#A14336]"
                    />

                    <h2 className="text-xl font-bold mb-3">
                        Detail gagal dimuat
                    </h2>

                    <p className="text-sm text-[#75635C] mb-6">
                        {error || 'Listing tidak tersedia.'}
                    </p>

                    <div className="flex flex-wrap justify-center gap-3">

                        <Link
                            to="/buyer"
                            className="border border-[#D8C6BA] rounded-xl px-5 py-3 text-sm"
                        >
                            Kembali ke Beranda
                        </Link>

                        <button
                            type="button"
                            onClick={() =>
                                setRetry((prev) => prev + 1)
                            }
                            className="bg-[#361F1A] text-white rounded-xl px-5 py-3 text-sm cursor-pointer"
                        >
                            Coba Lagi
                        </button>

                    </div>

                </div>
            </div>
        )
    }

    const seller = listing.seller || {}

    const isFree =
        listing.contribution_scheme === 'free'

    const availableStock =
        Number(listing.available_quantity_kg || 0)

    const pricePerKg =
        Number(listing.price_per_kg || 0)

    const totalPrice =
        isFree ? 0 : Number(quantity || 0) * pricePerKg

    const images = Array.isArray(listing.images)
        ? listing.images.filter((image) => image.url)
        : []

    if (images.length === 0 && listing.primary_image_url) {
        images.push({
            id: 'primary',
            url: listing.primary_image_url,
            alt_text: listing.title,
        })
    }

    const selectedImage = images[activeImage]

    const purityLabel =
        listing.purity === 'pure'
            ? 'Murni (100% Bubuk Kopi)'
            : 'Campuran'

    const conditionLabel =
        listing.moisture_condition === 'wet'
            ? 'Basah (Segar)'
            : 'Kering'

    const cycleLabel =
        listing.accumulation_cycle === 'daily'
            ? 'Hari'
            : 'Batch'

    const today = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date())

    const hasCoordinates =
        listing.pickup_latitude != null &&
        listing.pickup_longitude != null &&
        Number.isFinite(Number(listing.pickup_latitude)) &&
        Number.isFinite(Number(listing.pickup_longitude))

    const mapsUrl = hasCoordinates
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${listing.pickup_latitude},${listing.pickup_longitude}`
        )}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            listing.pickup_address || seller.business_address || ''
        )}`

    // Validasi awal permintaan pengambilan.
    // Penyimpanan pesanan akan dihubungkan pada tahap berikutnya.
    function handleRequest(event) {
        event.preventDefault()

        setFormError('')
        setFormNotice('')

        const requestedQuantity = Number(quantity)

        if (!listing.is_available || availableStock <= 0) {
            setFormError('Stok ampas kopi tidak tersedia.')
            return
        }

        if (
            !Number.isFinite(requestedQuantity) ||
            requestedQuantity <= 0
        ) {
            setFormError('Masukkan jumlah pengambilan yang valid.')
            return
        }

        if (requestedQuantity > availableStock) {
            setFormError(
                `Jumlah melebihi stok tersedia (${formatNumber(availableStock)} kg).`
            )
            return
        }

        if (!pickupDate || pickupDate < today) {
            setFormError('Pilih tanggal pengambilan yang valid.')
            return
        }

        const selectedDay =
            new Date(`${pickupDate}T12:00:00+07:00`).getUTCDay() || 7

        if (
            Array.isArray(listing.pickup_days) &&
            listing.pickup_days.length > 0 &&
            !listing.pickup_days.map(Number).includes(selectedDay)
        ) {
            setFormError(
                'Tanggal yang dipilih tidak sesuai jadwal pengambilan Seller.'
            )
            return
        }

        if (!pickupTime) {
            setFormError('Pilih jam pengambilan terlebih dahulu.')
            return
        }

        if (
            listing.pickup_time_from &&
            pickupTime < formatTime(listing.pickup_time_from)
        ) {
            setFormError('Jam pengambilan terlalu awal.')
            return
        }

        if (
            listing.pickup_time_to &&
            pickupTime > formatTime(listing.pickup_time_to)
        ) {
            setFormError('Jam pengambilan melebihi jadwal Seller.')
            return
        }

        const pickupTimestamp = new Date(
            `${pickupDate}T${pickupTime}:00+07:00`
        )

        if (pickupTimestamp <= new Date()) {
            setFormError('Jadwal pengambilan harus berada di masa mendatang.')
            return
        }

        setFormNotice(
            'Data pengambilan valid. Penyimpanan pesanan belum diaktifkan.'
        )
    }

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6">

            {/* Kembali ke marketplace */}
            <Link
                to="/buyer"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#795548] hover:text-[#361F1A] mb-6"
            >
                <ArrowLeft size={17} />
                Kembali ke Beranda
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-3 items-start gap-6">

                {/* Konten Detail Listing */}
                <div className="lg:col-span-2 min-w-0 space-y-6">

                    {/* Galeri Foto dan Informasi Utama */}
                    <section className="bg-white rounded-2xl p-4 sm:p-6 border border-[#F0E7DF]">

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                            {/* Galeri Foto */}
                            <div className="min-w-0">

                                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#EDE4DA]">

                                    {selectedImage &&
                                    !failedImages.includes(selectedImage.url) ? (

                                        <img
                                            src={selectedImage.url}
                                            alt={
                                                selectedImage.alt_text ||
                                                listing.title
                                            }
                                            onError={() =>
                                                setFailedImages((prev) => [
                                                    ...prev,
                                                    selectedImage.url,
                                                ])
                                            }
                                            className="w-full h-full object-cover"
                                        />

                                    ) : (

                                        <div className="w-full h-full flex flex-col items-center justify-center gap-3">

                                            <Coffee
                                                size={48}
                                                className="text-[#A38B79]"
                                            />

                                            <p className="text-sm text-[#75635C]">
                                                Foto belum tersedia
                                            </p>

                                        </div>

                                    )}

                                    <span
                                        className={`absolute top-3 left-3 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                            isFree
                                                ? 'bg-[#123C25] text-white'
                                                : 'bg-[#795548] text-white'
                                        }`}
                                    >
                                        {isFree ? 'Gratis' : 'Berbayar'}
                                    </span>

                                    {images.length > 1 && (
                                        <>
                                            <button
                                                type="button"
                                                aria-label="Foto sebelumnya"
                                                onClick={() =>
                                                    setActiveImage((prev) =>
                                                        (prev - 1 + images.length) %
                                                        images.length
                                                    )
                                                }
                                                className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 rounded-full flex items-center justify-center cursor-pointer"
                                            >
                                                <ChevronLeft size={20} />
                                            </button>

                                            <button
                                                type="button"
                                                aria-label="Foto berikutnya"
                                                onClick={() =>
                                                    setActiveImage((prev) =>
                                                        (prev + 1) % images.length
                                                    )
                                                }
                                                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 rounded-full flex items-center justify-center cursor-pointer"
                                            >
                                                <ChevronRight size={20} />
                                            </button>
                                        </>
                                    )}

                                </div>

                                {/* Thumbnail */}
                                {images.length > 1 && (
                                    <div className="flex flex-wrap gap-2 mt-3">

                                        {images.map((image, index) => (

                                            <button
                                                type="button"
                                                key={image.id || index}
                                                aria-label={`Tampilkan foto ${index + 1}`}
                                                aria-pressed={activeImage === index}
                                                onClick={() =>
                                                    setActiveImage(index)
                                                }
                                                className={`w-16 h-16 rounded-lg overflow-hidden border-2 cursor-pointer ${
                                                    activeImage === index
                                                        ? 'border-[#795548]'
                                                        : 'border-transparent'
                                                }`}
                                            >
                                                <img
                                                    src={image.url}
                                                    alt={`Foto listing ${index + 1}`}
                                                    className="w-full h-full object-cover"
                                                />
                                            </button>

                                        ))}

                                    </div>
                                )}

                            </div>

                            {/* Informasi Utama */}
                            <div className="min-w-0">

                                <div className="flex flex-wrap gap-2 mb-3">

                                    <span className="bg-[#F5EBDD] rounded-md px-2.5 py-1 text-xs">
                                        {listing.purity === 'pure'
                                            ? 'Murni'
                                            : 'Campuran'}
                                    </span>

                                    <span className="bg-[#F5EBDD] rounded-md px-2.5 py-1 text-xs">
                                        {conditionLabel}
                                    </span>

                                </div>

                                <h1 className="text-2xl sm:text-3xl font-bold mb-3 break-words">
                                    {listing.title}
                                </h1>

                                <div className="flex items-center gap-2 text-sm text-[#75635C] mb-3">
                                    <Store size={16} />

                                    {seller.business_name || 'Penjual EcoBrew'}
                                </div>

                                <div className="flex items-start gap-2 text-sm text-[#75635C] mb-5">
                                    <MapPin size={16} className="shrink-0 mt-0.5" />

                                    <span>
                                        {listing.pickup_address || 'Alamat belum tersedia'}
                                    </span>
                                </div>

                                <p className="text-xs text-[#86736A] mb-1">
                                    Biaya Pengambilan
                                </p>

                                <p className="text-2xl font-bold text-[#123C25] mb-4">

                                    {isFree
                                        ? 'Gratis (Donasi)'
                                        : formatCurrency(pricePerKg)}

                                    {!isFree && (
                                        <span className="text-sm font-normal text-[#75635C]">
                                            {' '}/ kg
                                        </span>
                                    )}

                                </p>

                                <div className="bg-[#EDF3E8] rounded-xl p-4">

                                    <div className="flex items-center gap-2 text-[#416536] mb-2">

                                        <Package size={18} />

                                        <span className="text-sm font-semibold">
                                            Stok Tersedia
                                        </span>

                                    </div>

                                    <p className="text-2xl font-bold text-[#123C25]">
                                        {formatNumber(availableStock)} kg
                                    </p>

                                </div>

                            </div>

                        </div>

                    </section>

                    {/* Deskripsi Listing */}
                    <section className="bg-white rounded-2xl border border-[#F0E7DF] p-5 sm:p-6">

                        <h2 className="text-lg font-bold mb-4">
                            Deskripsi Ampas Kopi
                        </h2>

                        <p className="text-sm leading-relaxed text-[#75635C] whitespace-pre-line break-words">
                            {listing.description ||
                                'Belum ada deskripsi tambahan dari penjual.'}
                        </p>

                    </section>

                    {/* Spesifikasi */}
                    <section className="bg-white rounded-2xl border border-[#F0E7DF] p-5 sm:p-6">

                        <h2 className="text-lg font-bold mb-5">
                            Spesifikasi Ampas Kopi
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                            <SpecificationItem
                                icon={Coffee}
                                label="Tingkat Pemilahan"
                                value={purityLabel}
                            />

                            <SpecificationItem
                                icon={Droplets}
                                label="Kondisi Ampas"
                                value={conditionLabel}
                            />

                            <SpecificationItem
                                icon={Droplets}
                                label="Kadar Air"
                                value={
                                    listing.moisture_percent != null
                                        ? `${formatNumber(listing.moisture_percent)}%`
                                        : 'Tidak diukur'
                                }
                            />

                            <SpecificationItem
                                icon={Package}
                                label="Volume Pengumpulan"
                                value={`${formatNumber(listing.nominal_quantity_kg)} kg/${cycleLabel}`}
                            />

                            <SpecificationItem
                                icon={CalendarDays}
                                label="Pengumpulan Terbaru"
                                value={formatDate(listing.collected_on)}
                            />

                            <SpecificationItem
                                icon={Leaf}
                                label="Bahan Campuran"
                                value={
                                    Array.isArray(listing.mixture_materials) &&
                                    listing.mixture_materials.length > 0
                                        ? listing.mixture_materials
                                            .map((item) =>
                                                materialNames[item] || item
                                            )
                                            .join(', ')
                                        : 'Tidak ada'
                                }
                            />

                        </div>

                    </section>

                    {/* Informasi Seller */}
                    <section className="bg-white rounded-2xl border border-[#F0E7DF] p-5 sm:p-6">

                        <h2 className="text-lg font-bold mb-5">
                            Informasi Penjual
                        </h2>

                        <div className="flex items-start gap-4">

                            <div className="w-14 h-14 bg-[#F1E4D8] rounded-xl flex items-center justify-center shrink-0">
                                <Store
                                    size={28}
                                    className="text-[#795548]"
                                />
                            </div>

                            <div className="min-w-0">

                                <h3 className="font-bold text-base">
                                    {seller.business_name || 'Penjual EcoBrew'}
                                </h3>

                                <div className="flex items-center gap-1.5 text-xs text-[#416536] mt-1">

                                    <CheckCircle2 size={14} />

                                    Penjual Aktif

                                </div>

                                <p className="text-sm text-[#75635C] leading-relaxed mt-3">
                                    {seller.description ||
                                        'Belum ada deskripsi usaha.'}
                                </p>

                            </div>

                        </div>

                        <div className="border-t border-[#E8DED5] mt-5 pt-5 space-y-4">

                            <div className="flex items-start gap-3">

                                <MapPin
                                    size={18}
                                    className="text-[#795548] shrink-0 mt-1"
                                />

                                <div>

                                    <p className="text-sm font-semibold">
                                        Alamat Usaha
                                    </p>

                                    <p className="text-sm text-[#75635C] mt-1">
                                        {seller.business_address ||
                                            'Alamat belum tersedia'}
                                    </p>

                                </div>

                            </div>

                            <div className="flex items-start gap-3">

                                <Clock
                                    size={18}
                                    className="text-[#795548] shrink-0 mt-1"
                                />

                                <div>

                                    <p className="text-sm font-semibold">
                                        Jam Operasional
                                    </p>

                                    <p className="text-sm text-[#75635C] mt-1">
                                        {formatDays(seller.operating_days)}
                                    </p>

                                    <p className="text-sm text-[#75635C]">
                                        {formatTime(seller.opens_at)}
                                        {' - '}
                                        {formatTime(seller.closes_at)}
                                        {' WIB'}
                                    </p>

                                </div>

                            </div>

                        </div>

                        <button
                            type="button"
                            disabled
                            className="w-full flex items-center justify-center gap-2 border border-[#795548] rounded-xl py-3 text-sm font-semibold mt-6 opacity-50 cursor-not-allowed"
                        >
                            <MessageCircle size={18} />
                            Hubungi Penjual
                        </button>

                        <p className="text-xs text-[#86736A] text-center mt-2">
                            Fitur chat belum diaktifkan.
                        </p>

                    </section>

                    {/* Lokasi Pengambilan */}
                    <section className="bg-white rounded-2xl border border-[#F0E7DF] p-5 sm:p-6">

                        <h2 className="text-lg font-bold mb-4">
                            Lokasi Pengambilan
                        </h2>

                        {hasCoordinates && (
                            <div className="rounded-xl overflow-hidden border border-[#E8DED5] mb-4">

                                <iframe
                                    title="Peta lokasi pengambilan ampas kopi"
                                    src={`https://maps.google.com/maps?q=${Number(listing.pickup_latitude)},${Number(listing.pickup_longitude)}&z=15&output=embed`}
                                    className="w-full h-64 border-0"
                                    loading="lazy"
                                />

                            </div>
                        )}

                        <div className="flex items-start gap-2 mb-4">

                            <MapPin
                                size={18}
                                className="text-[#795548] shrink-0 mt-0.5"
                            />

                            <p className="text-sm text-[#75635C]">
                                {listing.pickup_address ||
                                    'Alamat belum tersedia'}
                            </p>

                        </div>

                        {listing.pickup_note && (
                            <div className="bg-[#FFF8F2] rounded-xl p-4 mb-4">

                                <p className="text-sm font-semibold mb-1">
                                    Catatan Pengambilan
                                </p>

                                <p className="text-sm text-[#75635C]">
                                    {listing.pickup_note}
                                </p>

                            </div>
                        )}

                        {(hasCoordinates ||
                            listing.pickup_address ||
                            seller.business_address) && (

                            <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-sm font-semibold text-[#795548] hover:underline"
                            >
                                Buka Google Maps
                                <ArrowRight size={16} />
                            </a>

                        )}

                    </section>

                </div>

                {/* Sidebar Permintaan Pengambilan */}
                <aside className="w-full min-w-0 lg:sticky lg:top-5">

                    <section className="bg-white border border-[#F0E7DF] rounded-2xl p-5 sm:p-6">

                        <h2 className="text-lg font-bold mb-2">
                            Permintaan Pengambilan
                        </h2>

                        <p className="text-sm text-[#75635C] leading-relaxed mb-6">
                            Tentukan jumlah ampas kopi dan jadwal
                            pengambilan sesuai kebutuhanmu.
                        </p>

                        <div className="bg-[#EDF3E8] rounded-xl p-4 mb-5">

                            <p className="text-xs text-[#416536]">
                                Stok yang dapat diambil
                            </p>

                            <p className="text-lg font-bold text-[#123C25]">
                                {formatNumber(availableStock)} kg
                            </p>

                        </div>

                        <form
                            onSubmit={handleRequest}
                            className="space-y-5"
                        >

                            {/* Jumlah Pengambilan */}
                            <div>

                                <label
                                    htmlFor="pickup-quantity"
                                    className="block text-sm font-semibold mb-2"
                                >
                                    Jumlah Pengambilan
                                </label>

                                <div className="flex items-center border border-[#E8DED5] rounded-xl px-4 py-3 gap-2">

                                    <input
                                        id="pickup-quantity"
                                        type="number"
                                        min="0.01"
                                        max={availableStock}
                                        step="0.01"
                                        value={quantity}
                                        onChange={(e) =>
                                            setQuantity(e.target.value)
                                        }
                                        placeholder="Masukkan jumlah"
                                        required
                                        className="w-full min-w-0 text-sm outline-none"
                                    />

                                    <span className="text-sm text-[#86736A]">
                                        kg
                                    </span>

                                </div>

                            </div>

                            {/* Tanggal */}
                            <div>

                                <label
                                    htmlFor="pickup-date"
                                    className="block text-sm font-semibold mb-2"
                                >
                                    Tanggal Pengambilan
                                </label>

                                <input
                                    id="pickup-date"
                                    type="date"
                                    min={today}
                                    value={pickupDate}
                                    onChange={(e) =>
                                        setPickupDate(e.target.value)
                                    }
                                    required
                                    className="w-full min-w-0 border border-[#E8DED5] rounded-xl px-4 py-3 text-sm outline-none"
                                />

                            </div>

                            {/* Jam */}
                            <div>

                                <label
                                    htmlFor="pickup-time"
                                    className="block text-sm font-semibold mb-2"
                                >
                                    Jam Pengambilan
                                </label>

                                <input
                                    id="pickup-time"
                                    type="time"
                                    min={listing.pickup_time_from
                                        ? formatTime(listing.pickup_time_from)
                                        : undefined}
                                    max={listing.pickup_time_to
                                        ? formatTime(listing.pickup_time_to)
                                        : undefined}
                                    value={pickupTime}
                                    onChange={(e) =>
                                        setPickupTime(e.target.value)
                                    }
                                    required
                                    className="w-full min-w-0 border border-[#E8DED5] rounded-xl px-4 py-3 text-sm outline-none"
                                />

                                <div className="bg-[#FFF8F2] rounded-lg p-3 mt-2 text-xs text-[#75635C] space-y-1">

                                    <p>
                                        Hari: {formatDays(listing.pickup_days)}
                                    </p>

                                    <p>
                                        Jam: {formatTime(listing.pickup_time_from)}
                                        {' - '}
                                        {formatTime(listing.pickup_time_to)}
                                        {' WIB'}
                                    </p>

                                </div>

                            </div>

                            {/* Catatan Buyer */}
                            <div>

                                <label
                                    htmlFor="pickup-notes"
                                    className="block text-sm font-semibold mb-2"
                                >
                                    Catatan Tambahan (Opsional)
                                </label>

                                <textarea
                                    id="pickup-notes"
                                    rows={3}
                                    maxLength={500}
                                    value={notes}
                                    onChange={(e) =>
                                        setNotes(e.target.value)
                                    }
                                    placeholder="Tambahkan catatan untuk penjual..."
                                    className="w-full border border-[#E8DED5] rounded-xl px-4 py-3 text-sm outline-none resize-y"
                                />

                            </div>

                            {/* Ringkasan Biaya */}
                            <div className="bg-[#FFF8F2] rounded-xl p-4 space-y-3">

                                <h3 className="text-sm font-bold">
                                    Ringkasan Pengambilan
                                </h3>

                                <div className="flex justify-between gap-3 text-sm">

                                    <span className="text-[#75635C]">
                                        Jumlah
                                    </span>

                                    <span className="font-medium">
                                        {formatNumber(quantity)} kg
                                    </span>

                                </div>

                                <div className="flex justify-between gap-3 text-sm">

                                    <span className="text-[#75635C]">
                                        Biaya per kg
                                    </span>

                                    <span className="font-medium">
                                        {isFree
                                            ? 'Gratis'
                                            : formatCurrency(pricePerKg)}
                                    </span>

                                </div>

                                <div className="border-t border-[#E8DED5] pt-3 flex justify-between items-center gap-3">

                                    <span className="text-sm font-semibold">
                                        Total Estimasi
                                    </span>

                                    <span className="text-lg font-bold text-[#361F1A]">
                                        {formatCurrency(totalPrice)}
                                    </span>

                                </div>

                            </div>

                            {formError && (
                                <p
                                    role="alert"
                                    className="bg-red-50 text-red-700 rounded-xl p-3 text-sm"
                                >
                                    {formError}
                                </p>
                            )}

                            {formNotice && (
                                <p
                                    role="status"
                                    className="bg-[#FFF3E8] text-[#795548] rounded-xl p-3 text-sm"
                                >
                                    {formNotice}
                                </p>
                            )}

                            {/* Ajukan Permintaan */}
                            <button
                                type="submit"
                                disabled={
                                    !listing.is_available ||
                                    availableStock <= 0
                                }
                                className="w-full flex items-center justify-center gap-2 bg-[#361F1A] hover:bg-[#4E342E] text-white rounded-xl py-3.5 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {availableStock > 0 && listing.is_available
                                    ? 'Ajukan Permintaan'
                                    : 'Stok Tidak Tersedia'}

                                <ArrowRight size={17} />

                            </button>

                        </form>

                    </section>

                </aside>

            </div>

        </div>
    )
}