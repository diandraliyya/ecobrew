import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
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
    LoaderCircle,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Leaf,
    Camera,
    Send,
    ShieldCheck,
    Layers,
    MessageSquare,
} from 'lucide-react'

import {
    getBuyerListingDetail,
    getBuyerUsageProfiles,
    createBuyerOrder,
} from '../../../api/buyer'
import { startBuyerConversation } from '../../../api/buyerChat'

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

// const purposes = [
//     'Pupuk Organik / Komposting Tanah',
//     'Media Tanam',
//     'Budidaya Jamur',
//     'Pembuatan Briket',
//     'Produk Kerajinan',
//     'Penelitian dan Edukasi',
//     'Lainnya',
// ]

const inputClass =
    'w-full min-w-0 rounded-xl border border-[#E8DED5] bg-white px-4 py-3 text-sm text-ecobrew-primary outline-none focus:border-[#795548] focus:ring-2 focus:ring-[#795548]/10 transition-colors'

const formatNumber = (value) =>
    Number(value || 0).toLocaleString('id-ID', {
        maximumFractionDigits: 2,
    })

const formatCurrency = (value) =>
    `Rp ${formatNumber(value)}`

const formatTime = (value) =>
    value ? String(value).slice(0, 5) : '-'

const formatDays = (days) => {
    if (!Array.isArray(days) || days.length === 0) {
        return 'Belum ditentukan'
    }

    return days
        .map((day) => dayNames[day] || day)
        .join(', ')
}

function getToday() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date())

    const values = Object.fromEntries(
        parts.map((part) => [part.type, part.value])
    )

    return `${values.year}-${values.month}-${values.day}`
}

function formatDate(value) {
    if (!value) return 'Belum tersedia'

    const date = String(value).slice(0, 10)

    if (date === getToday()) return 'Hari ini'

    return new Date(
        `${date}T00:00:00+07:00`
    ).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    })
}

function SpecificationItem({
    icon: Icon,
    label,
    value,
    iconColor = 'bg-[#EDE4D8] text-[#795548]',
}) {
    return (
        <div className="flex items-start gap-3 rounded-xl border border-[#E8DED5] bg-[#FCF9F5] p-4">

            <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconColor}`}
            >
                <Icon size={20} />
            </div>

            <div className="min-w-0">

                <p className="text-xs text-[#86736A] mb-1">
                    {label}
                </p>

                <p className="text-sm sm:text-base font-semibold text-ecobrew-primary wrap-break-word">
                    {value}
                </p>

            </div>

        </div>
    )
}

// Informasi ini adalah snapshot dari hasil rekomendasi backend,
// bukan skor yang dihitung ulang pada halaman detail.
const recommendationWeights = [
    ['purity', 'Kemurnian', 30],
    ['moisture', 'Kelembapan', 25],
    ['freshness', 'Kesegaran', 20],
    ['distance', 'Jarak lokasi', 15],
    ['quantity', 'Volume', 10],
]

const recommendationReasons = {
    WITHIN_RADIUS: 'Berada dalam radius pencarian.',
    WITHIN_AGE_LIMIT: 'Usia batch memenuhi batas kesegaran saat pencarian.',
    PURITY_MATCH: 'Kemurnian sesuai atau dapat diterima menurut kriteria.',
    PURITY_MISMATCH: 'Kemurnian kurang sesuai dengan kriteria.',
    MOISTURE_MATCH: 'Kondisi kelembapan sesuai kebutuhan.',
    MOISTURE_MISMATCH: 'Kondisi kelembapan berbeda dari kebutuhan.',
    ENOUGH_QUANTITY: 'Stok batch mencukupi kebutuhan saat pencarian.',
    INSUFFICIENT_QUANTITY: 'Stok batch belum mencukupi kebutuhan saat pencarian.',
}

const warningReasons = new Set([
    'PURITY_MISMATCH', 'MOISTURE_MISMATCH', 'INSUFFICIENT_QUANTITY',
])

function snapshotNumber(value) {
    if (value == null || String(value).trim() === '') return null
    const number = Number(value)
    return Number.isFinite(number) && number >= 0 ? number : null
}

function formatDistance(value) {
    return Number(value).toLocaleString('id-ID', { maximumFractionDigits: 3 })
}

function RecommendationSummary({ batch }) {
    if (!batch) return null

    const score = snapshotNumber(batch.score_percentage)
    const distance = snapshotNumber(batch.distance_km)
    const radius = snapshotNumber(batch.radius_km)
    const age = snapshotNumber(batch.age_days)
    const reasonCodes = Array.isArray(batch.reason_codes)
        ? [...new Set(batch.reason_codes)].filter(code => Object.hasOwn(recommendationReasons, code))
        : []
    const breakdown = recommendationWeights.flatMap(([key, label, weight]) => {
        const raw = snapshotNumber(batch.score_breakdown?.[key])
        return raw !== null && raw <= 1 ? [{ key, label, weight, raw }] : []
    })

    if (score === null || score > 100) return null

    return (
        <section className="rounded-2xl border border-[#D5E1CD] bg-[#EDF2E7] p-4 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#143C20] text-white">
                    <Leaf size={23} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#315B36]">
                        Skor Kompatibilitas {formatNumber(score)}%
                        {batch.match_label ? ` · ${batch.match_label}` : ''}
                    </p>
                    <h2 className="mt-1 text-lg sm:text-xl font-bold text-ecobrew-primary">
                        Alasan Rekomendasi Sistem
                    </h2>
                    {batch.usage_profile_name && (
                        <p className="mt-1 text-sm text-[#456448]">
                            Tujuan pencarian: {batch.usage_profile_name}
                        </p>
                    )}
                    <p className="mt-1 text-xs text-[#456448]">
                        Batch #{batch.listing_batch_id}
                        {age !== null ? ` · Usia saat pencarian: ${formatNumber(age)} hari` : ''}
                    </p>
                </div>
            </div>

            {reasonCodes.length > 0 && (
                <ul className="space-y-2 text-sm text-[#456448]">
                    {reasonCodes.map(code => (
                        <li key={code} className="flex items-start gap-2">
                            {warningReasons.has(code) ? (
                                <AlertCircle size={16} className="mt-0.5 shrink-0 text-[#98602F]" />
                            ) : (
                                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#416536]" />
                            )}
                            <span>{recommendationReasons[code]}</span>
                        </li>
                    ))}
                </ul>
            )}

            {distance !== null && (
                <p className="flex items-start gap-2 text-sm font-medium text-[#315B36]">
                    <MapPin size={16} className="mt-0.5 shrink-0" />
                    <span>
                        Jarak Buyer ke titik pengambilan: {formatDistance(distance)} km
                        {radius !== null ? ` (radius ${formatDistance(radius)} km)` : ''}.
                        {' '}Jarak garis lurus Haversine.
                    </span>
                </p>
            )}

            {breakdown.length > 0 && (
                <div className="border-t border-[#D5E1CD] pt-4 space-y-3">
                    <h3 className="text-sm font-semibold text-ecobrew-primary">Rincian perhitungan skor</h3>
                    {breakdown.map(({ key, label, weight, raw }) => (
                        <div key={key} className="grid grid-cols-[minmax(80px,105px)_1fr_auto] items-center gap-2 text-xs text-[#456448]">
                            <span>{label}</span>
                            <div className="h-2 overflow-hidden rounded-full bg-[#DCE5D6]">
                                <div className="h-full rounded-full bg-[#648B51]" style={{ width: `${raw * 100}%` }} />
                            </div>
                            <span className="min-w-15.5 text-right tabular-nums">{formatNumber(raw * weight)} / {weight}</span>
                        </div>
                    ))}
                    <p className="text-xs text-[#456448]">
                        Komponen dibulatkan; skor akhir mengikuti backend.
                    </p>
                </div>
            )}

            <p className="border-t border-[#D5E1CD] pt-3 text-xs leading-relaxed text-[#456448]">
                Skor, jarak, dan alasan mengikuti hasil pencarian terakhir, bukan kondisi real-time atau jaminan keamanan bahan.
                Jika lokasi, tujuan, atau volume berubah, hitung ulang rekomendasi.
            </p>
        </section>
    )
}

export default function BuyerDetailListingPage() {
    const { id } = useParams()
    const routeLocation = useLocation()
    const navigate = useNavigate()
    const candidate = routeLocation.state?.recommendedBatch

    // Gunakan batch hanya jika berasal dari listing yang sedang dibuka.
    const recommendedBatchId =
        Number(candidate?.listing_id) === Number(id) &&
        Number.isSafeInteger(Number(candidate?.listing_batch_id)) &&
        Number(candidate?.listing_batch_id) > 0
            ? Number(candidate.listing_batch_id)
            : null

    const recommendedBatch = recommendedBatchId !== null
        ? candidate
        : null

    const initialPurpose = recommendedBatch?.usage_profile_id
        ? String(recommendedBatch.usage_profile_id)
        : ''

    const initialQuantity = Number(recommendedBatch?.requested_quantity_kg) > 0
        ? String(recommendedBatch.requested_quantity_kg)
        : ''

    // Stok batch pada saat rekomendasi, bukan stok live.
    const [reservedInSession, setReservedInSession] = useState(0)

    const [listing, setListing] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [retry, setRetry] = useState(0)

    const [activeImage, setActiveImage] = useState(0)
    const [failedImages, setFailedImages] = useState([])

    const [purpose, setPurpose] = useState('')
    const [usageProfiles, setUsageProfiles] = useState([])
    const [usageLoading, setUsageLoading] = useState(true)
    const [usageError, setUsageError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const [quantity, setQuantity] = useState('')
    const [pickupDate, setPickupDate] = useState('')
    const [pickupTime, setPickupTime] = useState('')
    const [notes, setNotes] = useState('')

    const [formError, setFormError] = useState('')
    const [formNotice, setFormNotice] = useState('')
    const [startingChat, setStartingChat] = useState(false)
    const [chatError, setChatError] = useState('')

    // Mengambil data asli dari API Laravel.
    useEffect(() => {
        let cancelled = false

        async function fetchDetail() {
            setLoading(true)
            setError('')
            setListing(null)

            setActiveImage(0)
            setFailedImages([])
            setPurpose(initialPurpose)
            setQuantity(initialQuantity)
            setPickupDate('')
            setPickupTime('')
            setNotes('')
            setFormError('')
            setFormNotice('')

            try {
                const response =
                    await getBuyerListingDetail(id)

                if (!cancelled) {
                    setListing(response.data)
                }

            } catch (err) {
                if (cancelled) return

                const status = err.response?.status

                if (status === 404) {
                    setError(
                        'Listing tidak ditemukan atau sudah tidak aktif.'
                    )
                } else if (status === 401) {
                    setError(
                        'Sesi login berakhir. Silakan login kembali.'
                    )
                } else if (status === 403) {
                    setError(
                        'Kamu tidak memiliki akses ke listing ini.'
                    )
                } else {
                    setError(
                        'Gagal memuat detail listing. Silakan coba lagi.'
                    )
                }

                console.error(
                    'Gagal memuat detail listing:',
                    err
                )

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

    }, [id, retry, routeLocation.key, initialPurpose, initialQuantity])

    useEffect(() => {
        setReservedInSession(0)
    }, [id, routeLocation.key])

    // Mengambil daftar tujuan penggunaan dari database.
    useEffect(() => {
        let cancelled = false

        async function fetchUsageProfiles() {
            setUsageLoading(true)
            setUsageError('')

            try {
                const response = await getBuyerUsageProfiles()

                // Mendukung respons Laravel berbentuk { data: [...] }
                // maupun respons array langsung.
                const profiles = Array.isArray(response?.data)
                    ? response.data
                    : Array.isArray(response)
                        ? response
                        : []

                if (!cancelled) {
                    setUsageProfiles(profiles)
                }
            } catch (err) {
                console.error('Gagal memuat tujuan penggunaan:', err)

                if (!cancelled) {
                    setUsageError(
                        err.response?.data?.message ||
                        'Gagal memuat tujuan penggunaan. Silakan coba lagi.'
                    )
                }
            } finally {
                if (!cancelled) {
                    setUsageLoading(false)
                }
            }
        }

        fetchUsageProfiles()

        return () => {
            cancelled = true
        }
    }, [])

    // Scroll ke atas ketika membuka listing berbeda.
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [id])

    // Loading state.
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

    // Error state.
    if (error || !listing) {
        return (
            <div className="max-w-2xl mx-auto px-5 py-16">

                <div className="bg-white rounded-2xl p-8 text-center border border-[#E8DED5]">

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
                            className="bg-ecobrew-primary text-white rounded-xl px-5 py-3 text-sm cursor-pointer"
                        >
                            Coba Lagi
                        </button>

                    </div>

                </div>

            </div>
        )
    }

    const seller = listing.seller || {}

    const sellerName =
        seller.business_name || 'Penjual EcoBrew'

    const isFree =
        listing.contribution_scheme === 'free'

    const listingStock = Math.max(0, Number(listing.available_quantity_kg || 0))
    const batchSnapshot = Number(recommendedBatch?.available_kg)

    // Jangan tampilkan stok gabungan listing sebagai stok satu batch.
    // API detail belum menyediakan stok live per batch.
    const availableStock = recommendedBatch && Number.isFinite(batchSnapshot)
        ? Math.min(listingStock, Math.max(0, Number((batchSnapshot - reservedInSession).toFixed(2))))
        : listingStock

    const pricePerKg =
        Number(listing.price_per_kg || 0)

    const isAvailable =
        listing.is_available && availableStock > 0

    const totalPrice = isFree
        ? 0
        : Number(quantity || 0) * pricePerKg

    const images = Array.isArray(listing.images)
        ? listing.images.filter((image) => image.url)
        : []

    if (
        images.length === 0 &&
        listing.primary_image_url
    ) {
        images.push({
            id: 'primary',
            url: listing.primary_image_url,
            alt_text: listing.title,
        })
    }

    const selectedImage = images[activeImage]

    const purityLabel =
        listing.purity === 'pure'
            ? 'Murni'
            : 'Campuran'

    const conditionLabel =
        listing.moisture_condition === 'wet'
            ? 'Basah'
            : 'Kering'

    const moistureLabel =
        listing.moisture_percent != null
            ? `${conditionLabel} (${formatNumber(listing.moisture_percent)}%)`
            : conditionLabel

    const mixtureLabel =
        Array.isArray(listing.mixture_materials) &&
        listing.mixture_materials.length > 0
            ? listing.mixture_materials
                .map((item) => materialNames[item] || item)
                .join(', ')
            : listing.purity === 'pure'
                ? 'Tidak ada campuran'
                : 'Belum dirinci'

    const cycleLabel =
        listing.accumulation_cycle === 'daily'
            ? 'hari'
            : 'batch'

    const pickupSchedule =
        listing.pickup_time_from &&
        listing.pickup_time_to
            ? `${formatTime(listing.pickup_time_from)} – ${formatTime(listing.pickup_time_to)} WIB`
            : 'Belum ditentukan'

    const operatingHours =
        seller.opens_at && seller.closes_at
            ? `${formatTime(seller.opens_at)} – ${formatTime(seller.closes_at)} WIB`
            : 'Belum ditentukan'

    const today = getToday()

    const latitude = listing.pickup_latitude
    const longitude = listing.pickup_longitude

    const hasCoordinates =
        latitude != null &&
        longitude != null &&
        String(latitude).trim() !== '' &&
        String(longitude).trim() !== '' &&
        Number.isFinite(Number(latitude)) &&
        Number.isFinite(Number(longitude)) &&
        Math.abs(Number(latitude)) <= 90 &&
        Math.abs(Number(longitude)) <= 180

    const mapsQuery = hasCoordinates
        ? `${latitude},${longitude}`
        : listing.pickup_address ||
          seller.business_address ||
          ''

    const mapsUrl =
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`

    // Validasi dan kirim permintaan pengambilan ke backend.
    async function handleRequest(event) {
        event.preventDefault()

        if (submitting) return

        setFormError('')
        setFormNotice('')

        const requestedQuantity = Number(quantity)
        const selectedProfile = usageProfiles.find(
            (profile) => Number(profile.id) === Number(purpose)
        )

        if (!isAvailable) {
            setFormError('Stok ampas kopi tidak tersedia.')
            return
        }

        if (!selectedProfile) {
            setFormError('Pilih tujuan penggunaan ampas kopi.')
            return
        }

        if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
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
                'Tanggal yang dipilih tidak sesuai jadwal pengambilan penjual.'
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
            setFormError('Jam pengambilan melebihi jadwal penjual.')
            return
        }

        const pickupTimestamp = new Date(
            `${pickupDate}T${pickupTime}:00+07:00`
        )

        if (pickupTimestamp <= new Date()) {
            setFormError('Jadwal pengambilan harus berada di masa mendatang.')
            return
        }

        try {
            setSubmitting(true)

            const response = await createBuyerOrder(id, {
                ...(recommendedBatchId !== null ? { listing_batch_id: recommendedBatchId } : {}),
                usage_profile_id: Number(purpose),
                requested_quantity_kg: requestedQuantity,
                requested_pickup_date: pickupDate,
                requested_time_from: pickupTime,
                requested_time_to: null,
                buyer_note: notes.trim() || null,
            })

            setFormNotice(
                (response?.message || 'Permintaan pengambilan berhasil diajukan.') +
                (response?.data?.request_code ? ` Kode: ${response.data.request_code}.` : '')
            )

            if (recommendedBatchId !== null) {
                setReservedInSession((prev) => prev + requestedQuantity)
            }

            // Kurangi stok lokal setelah server berhasil menyimpan pesanan.
            // Ambil ulang stok total listing; kegagalan refresh tidak membatalkan pesanan.
            setListing((previous) => previous ? {
                ...previous,
                available_quantity_kg: Math.max(0, Number((Number(previous.available_quantity_kg || 0) - requestedQuantity).toFixed(2))),
            } : previous)

            try {
                const latest = await getBuyerListingDetail(id)
                if (latest?.data && Number(latest.data.id) === Number(id)) {
                    setListing(latest.data)
                }
            } catch {
                // Pesanan sudah berhasil. Stok tetap diperiksa server pada pengajuan berikutnya.
            }

            setPurpose('')
            setQuantity('')
            setPickupDate('')
            setPickupTime('')
            setNotes('')
        } catch (err) {
            console.error('Gagal mengajukan permintaan:', err)

            const validationErrors = err.response?.data?.errors

            setFormError(
                validationErrors
                    ? Object.values(validationErrors).flat().join(' ')
                    : err.response?.data?.message ||
                      'Permintaan gagal dikirim. Silakan coba lagi.'
            )
        } finally {
            setSubmitting(false)
        }
    }

    // Membuka percakapan yang sudah ada atau membuat percakapan baru
    // untuk listing ini, lalu masuk ke ruang chat yang sesuai.
    async function handleStartChat() {
        if (startingChat) return

        setStartingChat(true)
        setChatError('')

        try {
            const conversation = await startBuyerConversation(id)

            if (!conversation?.id) {
                throw new Error('Respons percakapan tidak valid.')
            }

            navigate(`/buyer/chat?conversation=${encodeURIComponent(conversation.id)}`)
        } catch (err) {
            console.error('Gagal membuka percakapan dengan Seller:', err)

            const status = err.response?.status
            const message = err.response?.data?.message

            setChatError(
                status === 401
                    ? 'Sesi login berakhir. Silakan login kembali.'
                    : status === 403
                        ? 'Akun Buyer tidak memiliki akses untuk memulai percakapan.'
                        : message || err.message || 'Gagal membuka chat dengan Seller. Silakan coba lagi.'
            )
        } finally {
            setStartingChat(false)
        }
    }

    return (
        <main className="bg-ecobrew-bg text-ecobrew-primary">

            <div className="max-w-275 mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">

                {/* Judul Halaman */}
                <div>

                    <Link
                        to="/buyer"
                        className="inline-flex items-center gap-2 text-sm text-[#795548] hover:underline mb-5"
                    >
                        <ArrowLeft size={16} />
                        Kembali ke Beranda
                    </Link>

                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
                        Detail Listing
                    </h1>

                    <p className="text-sm text-[#75635C]">
                        Berikut detail listing ampas kopi yang kamu pilih.
                    </p>

                </div>

                {/* Galeri Foto */}
                <section className="space-y-3">

                    <div className="relative aspect-4/3 sm:aspect-2/1 overflow-hidden rounded-2xl bg-[#EDE4DA]">

                        {selectedImage &&
                        !failedImages.includes(
                            selectedImage.url
                        ) ? (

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
                                    size={52}
                                    className="text-[#A38B79]"
                                />

                                <p className="text-sm text-[#75635C]">
                                    Foto belum tersedia
                                </p>

                            </div>

                        )}

                        {/* Badge stok dan pemilahan */}
                        <div className="absolute top-3 sm:top-5 left-3 sm:left-5 flex flex-wrap gap-2 pr-3">

                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] sm:text-xs font-semibold ${
                                    isAvailable
                                        ? 'bg-[#E8F3E3] text-[#21472B]'
                                        : 'bg-[#FCE2DE] text-[#9F3128]'
                                }`}
                            >

                                <span
                                    className={`w-2 h-2 rounded-full ${
                                        isAvailable
                                            ? 'bg-[#21472B]'
                                            : 'bg-[#9F3128]'
                                    }`}
                                />

                                {isAvailable
                                    ? 'Stok Tersedia'
                                    : 'Stok Habis'}

                            </span>

                            <span className="inline-flex items-center gap-1.5 bg-ecobrew-primary/90 text-white rounded-full px-3 py-1.5 text-[10px] sm:text-xs">

                                <Leaf size={13} />

                                {purityLabel}

                            </span>

                        </div>

                        {/* Navigasi foto */}
                        {images.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    aria-label="Foto sebelumnya"
                                    onClick={() =>
                                        setActiveImage(
                                            (prev) =>
                                                (
                                                    prev -
                                                    1 +
                                                    images.length
                                                ) %
                                                images.length
                                        )
                                    }
                                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center cursor-pointer hover:bg-white shadow-sm"
                                >
                                    <ChevronLeft size={22} />
                                </button>

                                <button
                                    type="button"
                                    aria-label="Foto berikutnya"
                                    onClick={() =>
                                        setActiveImage(
                                            (prev) =>
                                                (prev + 1) %
                                                images.length
                                        )
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center cursor-pointer hover:bg-white shadow-sm"
                                >
                                    <ChevronRight size={22} />
                                </button>
                            </>
                        )}

                        {selectedImage &&
                        !failedImages.includes(
                            selectedImage.url
                        ) && (

                            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent px-4 py-4 sm:px-6">

                                <div className="flex items-center justify-between gap-3 text-white text-xs">

                                    <span className="flex items-center gap-2">

                                        <Camera size={15} />

                                        Foto listing {sellerName}

                                    </span>

                                    <span className="shrink-0">
                                        {activeImage + 1}/{images.length}
                                    </span>

                                </div>

                            </div>

                        )}

                    </div>

                    {/* Thumbnail Foto */}
                    {images.length > 1 && (

                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">

                            {images.map((image, index) => (

                                <button
                                    type="button"
                                    key={image.id || index}
                                    aria-label={`Tampilkan foto ${index + 1}`}
                                    aria-pressed={
                                        activeImage === index
                                    }
                                    onClick={() =>
                                        setActiveImage(index)
                                    }
                                    className={`aspect-2.5/1 rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                                        activeImage === index
                                            ? 'border-ecobrew-brown'
                                            : 'border-transparent opacity-80 hover:opacity-100'
                                    }`}
                                >

                                    {failedImages.includes(
                                        image.url
                                    ) ? (

                                        <div className="w-full h-full bg-[#EDE4DA] flex items-center justify-center">
                                            <Coffee size={23} />
                                        </div>

                                    ) : (

                                        <img
                                            src={image.url}
                                            alt={
                                                image.alt_text ||
                                                `Foto ${index + 1}`
                                            }
                                            onError={() =>
                                                setFailedImages(
                                                    (prev) => [
                                                        ...prev,
                                                        image.url,
                                                    ]
                                                )
                                            }
                                            className="w-full h-full object-cover"
                                        />

                                    )}

                                </button>

                            ))}

                        </div>

                    )}

                </section>

                {/* Judul Listing dan Kontribusi */}
                <section className="space-y-4">

                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">

                        <div className="min-w-0">

                            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight wrap-break-word mb-2">
                                {listing.title}
                            </h2>

                            <div className="flex flex-wrap items-center gap-2 text-sm text-[#75635C]">

                                <Store size={16} />

                                <span>
                                    Disediakan oleh
                                </span>

                                <span className="font-semibold text-ecobrew-primary">
                                    {sellerName}
                                </span>

                            </div>

                        </div>

                        <div className="shrink-0">

                            <span
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold ${
                                    isFree
                                        ? 'bg-[#C6E8C8] text-[#21472B]'
                                        : 'bg-[#EDE4D8] text-ecobrew-brown'
                                }`}
                            >

                                <Leaf size={16} />

                                {isFree
                                    ? 'Gratis (Donasi Sirkular)'
                                    : `${formatCurrency(pricePerKg)} / kg`}

                            </span>

                        </div>

                    </div>

                    {listing.description && (

                        <p className="text-sm leading-relaxed text-[#75635C] whitespace-pre-line wrap-break-word">
                            {listing.description}
                        </p>

                    )}

                </section>

                {/* Tampilkan skor hanya saat listing dibuka dari hasil rekomendasi. */}
                <RecommendationSummary batch={recommendedBatch} />

                {/* Spesifikasi dan Ketersediaan */}
                <section>

                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">

                        <h2 className="text-xl font-bold">
                            Spesifikasi & Ketersediaan
                        </h2>

                        <span className="text-xs text-[#75635C] bg-[#EDE4D8] px-3 py-1.5 rounded-full">
                            Informasi Listing
                        </span>

                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">

                        <SpecificationItem
                            icon={Package}
                            label="Jumlah Tersedia (Total Listing)"
                            value={`${formatNumber(listingStock)} kg`}
                            iconColor="bg-[#FFD8CC] text-[#795548]"
                        />

                        {recommendedBatch && snapshotNumber(recommendedBatch.available_kg) !== null && (
                            <SpecificationItem
                                icon={Package}
                                label={`Stok Batch #${recommendedBatchId} Saat Rekomendasi`}
                                value={`${formatNumber(recommendedBatch.available_kg)} kg`}
                                iconColor="bg-[#C6E8C8] text-[#21472B]"
                            />
                        )}

                        <SpecificationItem
                            icon={Layers}
                            label="Tingkat Pemilahan"
                            value={purityLabel}
                            iconColor="bg-[#C6E8C8] text-[#21472B]"
                        />

                        <SpecificationItem
                            icon={Droplets}
                            label="Kondisi Ampas"
                            value={moistureLabel}
                            iconColor="bg-[#FFD8CC] text-[#795548]"
                        />

                        <SpecificationItem
                            icon={ShieldCheck}
                            label="Keterangan Campuran"
                            value={mixtureLabel}
                        />

                        <SpecificationItem
                            icon={CalendarDays}
                            label={recommendedBatch ? 'Tanggal Pengumpulan Batch Rekomendasi' : 'Tanggal Pengumpulan Batch Terbaru'}
                            value={formatDate(
                                recommendedBatch ? recommendedBatch.collected_on : listing.collected_on
                            )}
                        />

                        <SpecificationItem
                            icon={Clock}
                            label="Waktu Ketersediaan"
                            value={pickupSchedule}
                        />

                    </div>

                    {/* Volume pengumpulan */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-3 bg-[#F5EBDD] rounded-xl px-4 py-3">

                        <span className="text-sm text-[#75635C]">
                            Volume Pengumpulan
                        </span>

                        <span className="text-sm font-semibold">
                            {formatNumber(
                                listing.nominal_quantity_kg
                            )} kg/{cycleLabel}
                        </span>

                    </div>

                </section>

                {/* Informasi Kedai dan Lokasi */}
                <section className="rounded-2xl border border-[#E8DED5] bg-[#FCF9F5] p-5 sm:p-7 space-y-6">

                    <div className="flex items-start gap-4">

                        <div className="w-14 h-14 bg-ecobrew-primary rounded-xl text-white flex items-center justify-center shrink-0">

                            <Coffee size={28} />

                        </div>

                        <div className="min-w-0">

                            <h2 className="text-lg sm:text-xl font-bold wrap-break-word">
                                {sellerName}
                            </h2>

                            <span className="inline-flex items-center gap-1.5 bg-[#C6E8C8] text-[#21472B] text-xs font-medium px-2.5 py-1 rounded-full mt-2">

                                <CheckCircle2 size={13} />

                                Penjual Aktif EcoBrew

                            </span>

                        </div>

                    </div>

                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={handleStartChat}
                            disabled={startingChat}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#4B3029] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-ecobrew-primary disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {startingChat ? (
                                <LoaderCircle size={17} className="animate-spin" />
                            ) : (
                                <MessageSquare size={17} />
                            )}
                            {startingChat ? 'Membuka Chat...' : 'Chat dengan Seller'}
                        </button>

                        {chatError && (
                            <p role="alert" className="rounded-xl border border-[#F1C7C1] bg-[#FDEBE8] px-4 py-3 text-sm text-[#A14336]">
                                {chatError}
                            </p>
                        )}
                    </div>

                    {seller.description && (

                        <p className="text-sm text-[#75635C] leading-relaxed">
                            {seller.description}
                        </p>

                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                        <div className="flex items-start gap-2.5">

                            <MapPin
                                size={18}
                                className="text-[#795548] shrink-0 mt-0.5"
                            />

                            <div>

                                <p className="text-sm font-semibold mb-1">
                                    Alamat Lengkap
                                </p>

                                <p className="text-sm text-[#75635C] leading-relaxed">
                                    {seller.business_address ||
                                        listing.pickup_address ||
                                        'Alamat belum tersedia'}
                                </p>

                            </div>

                        </div>

                        <div className="flex items-start gap-2.5">

                            <Clock
                                size={18}
                                className="text-[#795548] shrink-0 mt-0.5"
                            />

                            <div>

                                <p className="text-sm font-semibold mb-1">
                                    Jam Operasional Kedai
                                </p>

                                <p className="text-sm text-[#75635C]">
                                    {operatingHours}
                                </p>

                                <p className="text-xs text-[#75635C] mt-1">
                                    {formatDays(
                                        seller.operating_days
                                    )}
                                </p>

                            </div>

                        </div>

                    </div>

                    {/* Peta Lokasi */}
                    <div>

                        <div className="flex flex-wrap justify-between items-center gap-2 mb-3">

                            <h3 className="text-sm font-semibold">
                                Peta Lokasi Kedai & Area Pengambilan
                            </h3>

                            {mapsQuery && (

                                <a
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#416536] hover:underline"
                                >
                                    Buka Google Maps
                                    <ArrowRight size={14} />
                                </a>

                            )}

                        </div>

                        {recommendedBatch && snapshotNumber(recommendedBatch.distance_km) !== null && (
                            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#416536]">
                                <MapPin size={16} />
                                <span>
                                    Jarak dari Buyer: {formatDistance(recommendedBatch.distance_km)} km
                                    {snapshotNumber(recommendedBatch.radius_km) !== null
                                        ? ` · Radius ${formatDistance(recommendedBatch.radius_km)} km`
                                        : ''}
                                </span>
                                <span className="font-normal text-[#75635C]">(garis lurus, saat rekomendasi)</span>
                            </div>
                        )}

                        {hasCoordinates ? (

                            <div className="rounded-xl overflow-hidden border border-[#E8DED5]">

                                <iframe
                                    title="Peta lokasi pengambilan ampas kopi"
                                    src={`https://maps.google.com/maps?q=${Number(latitude)},${Number(longitude)}&z=15&output=embed`}
                                    className="w-full h-57.5 sm:h-70 border-0"
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                />

                            </div>

                        ) : (

                            <div className="bg-[#F5EBDD] rounded-xl p-5 text-sm text-[#75635C] text-center">
                                Koordinat lokasi belum tersedia.
                            </div>

                        )}

                    </div>

                    {/* Informasi titik pengambilan */}
                    <div className="rounded-xl bg-[#F5EBDD] p-4 space-y-2">

                        <p className="text-sm font-semibold flex items-center gap-2">

                            <MapPin size={17} />

                            Titik Pengambilan

                        </p>

                        <p className="text-sm text-[#75635C]">
                            {listing.pickup_address ||
                                'Belum ditentukan'}
                        </p>

                        {seller.handoff_point && (

                            <p className="text-sm text-[#75635C]">
                                {seller.handoff_point}
                            </p>

                        )}

                        {listing.pickup_note && (

                            <p className="text-sm text-[#75635C] border-t border-[#E8DED5] pt-2">
                                Catatan: {listing.pickup_note}
                            </p>

                        )}

                    </div>

                </section>

                {/* Form Permintaan Pengambilan */}
                <section className="rounded-2xl border border-[#E8DED5] bg-[#FCF9F5] p-5 sm:p-8 shadow-sm">

                    <div className="border-b border-[#E8DED5] pb-5 mb-6">

                        <h2 className="text-xl sm:text-2xl font-bold mb-2">
                            Ajukan Permintaan Pengambilan
                        </h2>

                        <p className="text-sm text-[#75635C] leading-relaxed">

                            {isFree
                                ? 'Ajukan pengambilan ampas kopi secara mandiri untuk mendukung ekosistem sirkular.'
                                : 'Tentukan jumlah kebutuhan dan jadwal pengambilan ampas kopi dengan kontribusi sesuai listing.'}

                        </p>

                    </div>

                    {recommendedBatch && (
                        <div className="mb-6 rounded-xl border border-[#D7E7D1] bg-[#EAF3E7] p-4 text-sm text-[#315B36] space-y-2">
                            <p className="flex items-center gap-2 font-semibold">
                                <CheckCircle2 size={17} />
                                Batch dari Hasil Rekomendasi
                            </p>
                            <p>Batch #{recommendedBatchId} · Dikumpulkan {formatDate(recommendedBatch.collected_on)}</p>
                            <p>Stok batch saat rekomendasi: {formatNumber(recommendedBatch.available_kg)} kg.</p>
                            <p className="text-xs leading-relaxed">
                                Tujuan dan volume terisi dari kriteria pencarian. Stok batch belum diperbarui secara langsung;
                                server akan memeriksa kembali batch saat pesanan dikirim, tanpa menggantinya dengan batch lain.
                                Jika tujuan atau kebutuhan berubah, hitung ulang rekomendasi agar skor kembali sesuai.
                            </p>
                            <Link to="/buyer/recommendations" className="inline-flex text-xs font-semibold underline">
                                Hitung ulang rekomendasi
                            </Link>
                        </div>
                    )}

                    <form
                        onSubmit={handleRequest}
                        onChange={() => {
                            setFormError('')
                            setFormNotice('')
                        }}
                        className="space-y-6"
                    >

                        <fieldset
                            disabled={!isAvailable || submitting}
                            className="space-y-6 disabled:opacity-60"
                        >

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                                {/* Tujuan Penggunaan */}
                                <div>

                                    <label
                                        htmlFor="pickup-purpose"
                                        className="block text-sm font-semibold mb-2"
                                    >
                                        Tujuan Penggunaan
                                        <span className="text-[#A14336]">
                                            {' '}*
                                        </span>
                                    </label>

                                    <select
                                        id="pickup-purpose"
                                        value={purpose}
                                        onChange={(event) =>
                                            setPurpose(
                                                event.target.value
                                            )
                                        }
                                        required
                                        disabled={
                                            usageLoading ||
                                            !!usageError ||
                                            usageProfiles.length === 0
                                        }
                                        className={inputClass}
                                    >

                                        <option value="">
                                            {usageLoading
                                                ? 'Memuat tujuan penggunaan...'
                                                : usageError
                                                    ? 'Gagal memuat pilihan'
                                                    : usageProfiles.length === 0
                                                        ? 'Belum ada tujuan penggunaan aktif'
                                                        : 'Pilih tujuan penggunaan'}
                                        </option>

                                        {usageProfiles.map((profile) => (
                                            <option
                                                key={profile.id}
                                                value={profile.id}
                                            >
                                                {profile.name}
                                            </option>
                                        ))}

                                    </select>

                                    {usageError && (
                                        <p className="mt-2 text-xs text-red-600" role="alert">
                                            {usageError}
                                        </p>
                                    )}

                                </div>

                                {/* Jumlah */}
                                <div>

                                    <div className="flex flex-wrap justify-between items-center gap-1 mb-2">

                                        <label
                                            htmlFor="pickup-quantity"
                                            className="text-sm font-semibold"
                                        >
                                            Jumlah yang Diminta
                                            <span className="text-[#A14336]">
                                                {' '}*
                                            </span>
                                        </label>

                                        <span className="text-xs text-[#75635C]">
                                            {recommendedBatch ? 'Maks. sementara' : 'Maks.'} {formatNumber(availableStock)} kg
                                        </span>

                                    </div>

                                    <div className="flex items-center gap-2 rounded-xl border border-[#E8DED5] bg-white px-4 py-3 focus-within:border-[#795548]">

                                        <input
                                            id="pickup-quantity"
                                            type="number"
                                            min="0.01"
                                            max={availableStock}
                                            step="0.01"
                                            value={quantity}
                                            onChange={(event) =>
                                                setQuantity(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Masukkan jumlah"
                                            required
                                            className="w-full min-w-0 text-sm bg-transparent outline-none"
                                        />

                                        <span className="text-sm text-[#75635C]">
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
                                        <span className="text-[#A14336]">
                                            {' '}*
                                        </span>
                                    </label>

                                    <input
                                        id="pickup-date"
                                        type="date"
                                        min={today}
                                        value={pickupDate}
                                        onChange={(event) =>
                                            setPickupDate(
                                                event.target.value
                                            )
                                        }
                                        required
                                        className={inputClass}
                                    />

                                </div>

                                {/* Waktu */}
                                <div>

                                    <label
                                        htmlFor="pickup-time"
                                        className="block text-sm font-semibold mb-2"
                                    >
                                        Preferensi Waktu
                                        <span className="text-[#A14336]">
                                            {' '}*
                                        </span>
                                    </label>

                                    <input
                                        id="pickup-time"
                                        type="time"
                                        min={
                                            listing.pickup_time_from
                                                ? formatTime(
                                                    listing.pickup_time_from
                                                )
                                                : undefined
                                        }
                                        max={
                                            listing.pickup_time_to
                                                ? formatTime(
                                                    listing.pickup_time_to
                                                )
                                                : undefined
                                        }
                                        value={pickupTime}
                                        onChange={(event) =>
                                            setPickupTime(
                                                event.target.value
                                            )
                                        }
                                        required
                                        className={inputClass}
                                    />

                                </div>

                            </div>

                            {/* Informasi Jadwal */}
                            <div className="flex items-start gap-3 rounded-xl bg-[#F5EBDD] p-4">

                                <CalendarDays
                                    size={20}
                                    className="text-[#795548] shrink-0"
                                />

                                <div className="space-y-1">

                                    <p className="text-sm font-semibold">
                                        Jadwal Pengambilan Penjual
                                    </p>

                                    <p className="text-xs text-[#75635C]">
                                        {formatDays(
                                            listing.pickup_days
                                        )}
                                    </p>

                                    <p className="text-xs text-[#75635C]">
                                        {pickupSchedule}
                                    </p>

                                </div>

                            </div>

                            {/* Catatan */}
                            <div>

                                <div className="flex justify-between gap-2 mb-2">

                                    <label
                                        htmlFor="pickup-notes"
                                        className="text-sm font-semibold"
                                    >
                                        Catatan Tambahan untuk Penjual
                                    </label>

                                    <span className="text-xs text-[#86736A] shrink-0">
                                        {notes.length}/500
                                    </span>

                                </div>

                                <textarea
                                    id="pickup-notes"
                                    rows={4}
                                    maxLength={500}
                                    value={notes}
                                    onChange={(event) =>
                                        setNotes(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Contoh: Saya akan membawa ember bertutup sendiri dari rumah."
                                    className={`${inputClass} resize-y`}
                                />

                            </div>

                        </fieldset>

                        {/* Ringkasan Kontribusi */}
                        <div className="rounded-xl bg-[#F5EBDD] p-4 sm:p-5 space-y-3">

                            <h3 className="text-sm font-bold">
                                Ringkasan Pengambilan
                            </h3>

                            <div className="flex justify-between gap-3 text-sm">

                                <span className="text-[#75635C]">
                                    Jumlah Pengambilan
                                </span>

                                <span className="font-semibold">
                                    {formatNumber(quantity)} kg
                                </span>

                            </div>

                            <div className="flex justify-between gap-3 text-sm">

                                <span className="text-[#75635C]">
                                    Kontribusi per kg
                                </span>

                                <span className="font-semibold">
                                    {isFree
                                        ? 'Gratis'
                                        : formatCurrency(pricePerKg)}
                                </span>

                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-[#DFD1C4] pt-3">

                                <span className="text-sm font-semibold">
                                    Total Estimasi Kontribusi
                                </span>

                                <span className="text-xl font-bold text-[#21472B]">
                                    {formatCurrency(totalPrice)}
                                </span>

                            </div>

                        </div>

                        {formError && (

                            <div
                                role="alert"
                                className="flex items-start gap-2 bg-red-50 text-red-700 rounded-xl p-4 text-sm"
                            >

                                <AlertCircle
                                    size={18}
                                    className="shrink-0"
                                />

                                {formError}

                            </div>

                        )}

                        {formNotice && (

                            <div
                                role="status"
                                className="bg-[#F5EBDD] text-[#795548] rounded-xl p-4 text-sm"
                            >
                                {formNotice}
                                <Link to="/buyer/orders" className="block mt-2 font-semibold underline">
                                    Lihat Pesanan Saya
                                </Link>
                            </div>

                        )}

                        {!isAvailable && (

                            <div className="bg-red-50 text-red-700 rounded-xl p-4 text-sm">
                                Stok ampas kopi sedang tidak tersedia.
                            </div>

                        )}

                        {/* Tombol Aksi */}
                        <div className="flex flex-col sm:flex-row gap-3">

                            <button
                                type="submit"
                                disabled={
                                    !isAvailable ||
                                    submitting ||
                                    usageLoading ||
                                    !!usageError ||
                                    usageProfiles.length === 0
                                }
                                className="flex-1 flex items-center justify-center gap-2 bg-ecobrew-primary hover:bg-ecobrew-brown text-white px-5 py-3.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >

                                {submitting
                                    ? <LoaderCircle size={17} className="animate-spin" />
                                    : <Send size={17} />
                                }

                                {submitting
                                    ? 'Mengirim Permintaan...'
                                    : isAvailable
                                        ? 'Ajukan Permintaan Pengambilan'
                                        : 'Stok Tidak Tersedia'}

                            </button>

                            <Link
                                to="/buyer"
                                className="inline-flex items-center justify-center gap-2 bg-[#EDE4D8] hover:bg-[#E3D5C6] rounded-xl px-5 py-3.5 text-sm font-semibold transition-colors"
                            >

                                <ArrowLeft size={17} />

                                Kembali ke Beranda

                            </Link>

                        </div>

                    </form>

                </section>

            </div>

        </main>
    )
}
