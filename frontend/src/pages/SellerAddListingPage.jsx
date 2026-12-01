import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    Clock,
    Coffee,
    Droplets,
    Gift,
    Layers,
    LocateFixed,
    LoaderCircle,
    MapPin,
    Navigation,
    Sun,
    UploadCloud,
    Wallet,
    X,
} from 'lucide-react'
import L from 'leaflet'
import {
    MapContainer,
    Marker,
    TileLayer,
    useMap,
    useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

import { useAuth } from '../context/AuthContext'
import SellerNavbar from '../components/layout/SellerNavbar'
import api from '../services/api'

const DAYS = [
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
    { value: 6, label: 'Sabtu' },
    { value: 7, label: 'Minggu' },
]
function today() {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

const initialForm = {
    title: '',
    description: '',
    purity: 'pure',
    mixture_materials: [],
    moisture_percent: '',
    moisture_condition: 'wet',
    accumulation_cycle: 'daily',
    nominal_quantity_kg: '15',
    contribution_scheme: 'free',
    price_per_kg: '0',
    pickup_address: '',
    pickup_latitude: '',
    pickup_longitude: '',
    pickup_days: [1, 2, 3, 4, 5, 6, 7],
    pickup_time_from: '17:00',
    pickup_time_to: '20:00',
    pickup_note: '',
}

const MATERIALS = [
    { value: 'paper_filter', label: 'Kertas Filter' },
    { value: 'tissue', label: 'Tisu' },
    { value: 'plastic', label: 'Plastik' },
    { value: 'cup', label: 'Gelas' },
    { value: 'other', label: 'Lainnya' },
]

const inputClass =
    'w-full rounded-lg border border-[#EADFD4] bg-[#FCF2E6] px-4 py-3 text-sm text-[#361F1A] outline-none transition focus:border-[#79564B] focus:ring-2 focus:ring-[#79564B]/10'

const labelClass =
    'mb-2 block text-sm font-semibold text-[#361F1A]'

function Section({ number, title, description, badge, children }) {
    return (
        <section className="rounded-xl bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#4E342E] text-sm font-bold text-white">
                        {number}
                    </span>
                    <div>
                        <h2 className="font-semibold text-[#361F1A]">
                            {title}
                        </h2>
                        <p className="mt-1 text-xs text-[#806D65]">
                            {description}
                        </p>
                    </div>
                </div>

                {badge && (
                    <span className="rounded bg-[#F3E9DC] px-2 py-1 text-[10px] text-[#79564B]">
                        {badge}
                    </span>
                )}
            </div>

            {children}
        </section>
    )
}

function OptionCard({ selected, onClick, title, description, Icon }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={selected}
            className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${selected
                ? 'border-[#C8B19B] bg-[#F1E7DA]'
                : 'border-transparent bg-[#FCF2E6] hover:border-[#D8C5B4]'
                }`}
        >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/75 text-[#79564B]">
                <Icon size={18} strokeWidth={1.8} />
            </span>

            <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                    <span className="block text-sm font-semibold text-[#361F1A]">
                        {title}
                    </span>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected
                        ? 'border-[#4E342E] bg-[#4E342E] text-white'
                        : 'border-[#D5C6B9] text-transparent'
                        }`}>
                        {selected && <Check size={12} />}
                    </span>
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-[#806D65]">
                    {description}
                </span>
            </span>
        </button>
    )
}

const pickupMarkerIcon = L.divIcon({
    className: 'ecobrew-pickup-marker',
    html: `
    <div style="width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#4E342E;border:3px solid #fff;box-shadow:0 2px 8px rgba(54,31,26,.3);display:flex;align-items:center;justify-content:center;">
      <div style="width:9px;height:9px;border-radius:50%;background:#fff;"></div>
    </div>
  `,
    iconSize: [34, 34],
    iconAnchor: [17, 30],
})

function MapViewport({ latitude, longitude }) {
    const map = useMap()

    useEffect(() => {
        if (latitude === '' || longitude === '') return

        const lat = Number(latitude)
        const lon = Number(longitude)

        if (Number.isFinite(lat) && Number.isFinite(lon)) {
            map.flyTo([lat, lon], 16, { duration: 0.6 })
        }
    }, [map, latitude, longitude])

    return null
}

function MapClickHandler({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect(event.latlng.lat, event.latlng.lng)
        },
    })

    return null
}

export default function SellerAddListingPage() {
    const { user } = useAuth()
    const navigate = useNavigate()
    const { id: listingId } = useParams()
    const isEditMode = Boolean(listingId)
    const [createdListingId, setCreatedListingId] = useState(null)
    const [existingImages, setExistingImages] = useState([])
    const [removedExistingImageIds, setRemovedExistingImageIds] = useState([])
    const [loadingListing, setLoadingListing] = useState(Boolean(listingId))
    const [locationLoading, setLocationLoading] = useState(false)
    const [locationFeedback, setLocationFeedback] = useState({
        type: '',
        text: '',
    })

    const profile = user?.seller_profile || {}

    const [form, setForm] = useState({
        ...initialForm,
        pickup_address:
            profile.business_address || user?.address || '',
        pickup_latitude:
            profile.business_latitude || user?.latitude || '',
        pickup_longitude:
            profile.business_longitude || user?.longitude || '',
    })

    const [images, setImages] = useState([])
    const [previews, setPreviews] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const retainedExistingImages = existingImages.filter(
        (image) => !removedExistingImageIds.includes(image.id)
    )

    // Saat route edit dibuka, ambil data listing milik Penjual dari backend.
    useEffect(() => {
        if (!listingId) return undefined

        let active = true

        async function loadListing() {
            setLoadingListing(true)
            setError('')

            try {
                const response = await api.get(
                    `/api/v1/seller/listings/${listingId}`
                )

                if (!active) return

                const data = response.data.data

                setForm({
                    ...initialForm,
                    title: data.title || '',
                    description: data.description || '',
                    purity: data.purity || 'pure',
                    mixture_materials: data.mixture_materials || [],
                    moisture_condition: data.moisture_condition || 'wet',
                    moisture_percent: data.moisture_percent ?? '',
                    accumulation_cycle: data.accumulation_cycle || 'daily',
                    nominal_quantity_kg: String(data.nominal_quantity_kg ?? ''),
                    contribution_scheme: data.contribution_scheme || 'free',
                    price_per_kg: String(data.price_per_kg ?? 0),
                    pickup_address: data.pickup_address || '',
                    pickup_latitude: String(data.pickup_latitude ?? ''),
                    pickup_longitude: String(data.pickup_longitude ?? ''),
                    pickup_days: Array.isArray(data.pickup_days)
                        ? data.pickup_days.map(Number)
                        : [],
                    pickup_time_from: String(data.pickup_time_from || '17:00').slice(0, 5),
                    pickup_time_to: String(data.pickup_time_to || '20:00').slice(0, 5),
                    pickup_note: data.pickup_note || '',
                })

                setExistingImages(Array.isArray(data.images) ? data.images : [])
                setRemovedExistingImageIds([])
            } catch (err) {
                if (active) {
                    setError(
                        err.response?.data?.message ||
                        'Gagal memuat data listing untuk diedit.'
                    )
                }
            } finally {
                if (active) setLoadingListing(false)
            }
        }

        loadListing()

        return () => {
            active = false
        }
    }, [listingId])

    useEffect(() => {
        const urls = images.map((file) =>
            URL.createObjectURL(file)
        )

        setPreviews(urls)

        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url))
        }
    }, [images])

    function updateField(name, value) {
        setForm((previous) => ({
            ...previous,
            [name]: value,
        }))
    }

    function handleImageChange(event) {
        const selected = Array.from(event.target.files || [])

        setError('')

        if (retainedExistingImages.length + images.length + selected.length > 5) {
            setError('Maksimal 5 foto untuk setiap listing.')
            event.target.value = ''
            return
        }

        const validFiles = selected.filter((file) =>
            ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
            && file.size <= 5 * 1024 * 1024
        )

        if (validFiles.length !== selected.length) {
            setError('Foto harus JPG, PNG, atau WEBP dengan ukuran maksimal 5 MB.')
        }

        setImages((previous) => [...previous, ...validFiles])
        event.target.value = ''
    }

    function removeImage(index) {
        setImages((previous) =>
            previous.filter((_, i) => i !== index)
        )
    }

    function toggleMaterial(value) {
        setForm((previous) => ({
            ...previous,
            mixture_materials:
                previous.mixture_materials.includes(value)
                    ? previous.mixture_materials.filter(
                        (item) => item !== value
                    )
                    : [...previous.mixture_materials, value],
        }))
    }

    function toggleDay(value) {
        setForm((previous) => ({
            ...previous,
            pickup_days: previous.pickup_days.includes(value)
                ? previous.pickup_days.filter((day) => day !== value)
                : [...previous.pickup_days, value].sort(
                    (a, b) => a - b
                ),
        }))
    }

    async function handleUseCurrentLocation() {
        if (!navigator.geolocation) {
            setLocationFeedback({
                type: 'error',
                text: 'Browser ini tidak mendukung fitur lokasi. Silakan pilih titik pengambilan langsung pada peta.',
            })
            return
        }

        setLocationLoading(true)
        setLocationFeedback({
            type: 'info',
            text: 'Meminta izin lokasi perangkat...',
        })

        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 15000,
                    maximumAge: 60000,
                })
            })

            const latitude = position.coords.latitude
            const longitude = position.coords.longitude

            setForm((previous) => ({
                ...previous,
                pickup_latitude: latitude.toFixed(7),
                pickup_longitude: longitude.toFixed(7),
            }))

            setLocationFeedback({
                type: 'success',
                text: 'Koordinat GPS perangkat berhasil diambil. Jika lokasi pengambilan berbeda, pilih titik yang sesuai langsung pada peta.',
            })
        } catch (locationError) {
            const message = locationError.code === 1
                ? 'Izin lokasi ditolak. Aktifkan izin lokasi browser atau pilih titik pada peta.'
                : locationError.code === 2
                    ? 'Lokasi perangkat tidak tersedia. Coba lagi atau pilih titik pada peta.'
                    : locationError.code === 3
                        ? 'Pencarian lokasi melewati batas waktu. Coba lagi.'
                        : 'Lokasi gagal diambil. Silakan pilih titik pada peta.'

            setLocationFeedback({ type: 'error', text: message })
        } finally {
            setLocationLoading(false)
        }
    }

    function handleMapLocationSelect(latitude, longitude) {
        setForm((previous) => ({
            ...previous,
            pickup_latitude: latitude.toFixed(7),
            pickup_longitude: longitude.toFixed(7),
        }))

        setLocationFeedback({
            type: 'success',
            text: 'Titik lokasi pengambilan berhasil diperbarui. Pastikan pin berada tepat di lokasi serah terima.',
        })
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')

        if (retainedExistingImages.length + images.length === 0) {
            setError('Pertahankan atau unggah minimal satu foto ampas kopi.')
            return
        }

        if (form.purity === 'mixed' &&
            form.mixture_materials.length === 0) {
            setError('Pilih minimal satu bahan campuran.')
            return
        }

        if (form.pickup_days.length === 0) {
            setError('Pilih minimal satu hari pengambilan.')
            return
        }

        if (
            form.contribution_scheme === 'paid' &&
            (
                Number(form.price_per_kg) <= 0 ||
                Number(form.price_per_kg) > 5000
            )
        ) {
            setError('Harga berbayar harus lebih dari Rp0 dan maksimal Rp5.000/kg.')
            return
        }

        if (
            !form.pickup_latitude ||
            !form.pickup_longitude
        ) {
            setError('Tentukan titik lokasi pengambilan melalui GPS atau klik peta terlebih dahulu.')
            setLocationFeedback({
                type: 'error',
                text: 'Koordinat belum tersedia. Gunakan GPS atau pilih titik langsung pada peta.',
            })
            return
        }

        setLoading(true)

        let targetListingId = isEditMode
            ? Number(listingId)
            : createdListingId

        try {
            // Payload listing dipakai untuk create maupun edit.
            const payload = {
                title: form.title,
                description: form.description,
                purity: form.purity,
                moisture_condition: form.moisture_condition,
                mixture_materials:
                    form.purity === 'mixed'
                        ? form.mixture_materials
                        : [],
                moisture_percent:
                    form.moisture_percent === '' || form.moisture_percent == null
                        ? null
                        : Number(form.moisture_percent),
                accumulation_cycle: form.accumulation_cycle,
                nominal_quantity_kg: Number(
                    form.nominal_quantity_kg
                ),
                contribution_scheme: form.contribution_scheme,
                price_per_kg:
                    form.contribution_scheme === 'free'
                        ? 0
                        : Number(form.price_per_kg),
                pickup_address: form.pickup_address,
                pickup_latitude: Number(form.pickup_latitude),
                pickup_longitude: Number(form.pickup_longitude),
                pickup_days: form.pickup_days,
                pickup_time_from: form.pickup_time_from,
                pickup_time_to: form.pickup_time_to,
                pickup_note: form.pickup_note,
            }

            if (isEditMode) {
                // Update hanya mengubah informasi listing, bukan riwayat batch stok.
                await api.put(
                    `/api/v1/seller/listings/${targetListingId}`,
                    payload
                )
            } else if (!targetListingId) {
                // Create listing beserta batch stok awal.
                payload.initial_batch = {
                    collected_on: today(),
                    quantity_total_kg: Number(form.nominal_quantity_kg),
                    notes: null,
                }

                const response = await api.post(
                    '/api/v1/seller/listings',
                    payload
                )

                targetListingId = response.data.data.id
                setCreatedListingId(targetListingId)
            }

            // Hapus foto lama yang memang ditandai untuk dihapus.
            for (const imageId of removedExistingImageIds) {
                try {
                    await api.delete(
                        `/api/v1/seller/listings/${targetListingId}/images/${imageId}`
                    )
                    setExistingImages((current) =>
                        current.filter((image) => image.id !== imageId)
                    )
                    setRemovedExistingImageIds((current) =>
                        current.filter((id) => id !== imageId)
                    )
                } catch (deleteError) {
                    // Jika sudah terhapus pada percobaan sebelumnya, sinkronkan state lokal.
                    if (deleteError.response?.status !== 404) {
                        throw deleteError
                    }

                    setExistingImages((current) =>
                        current.filter((image) => image.id !== imageId)
                    )
                    setRemovedExistingImageIds((current) =>
                        current.filter((id) => id !== imageId)
                    )
                }
            }

            // Upload foto baru jika Penjual memilih foto tambahan.
            if (images.length > 0) {
                const imageData = new FormData()

                images.forEach((file, index) => {
                    imageData.append(`images[${index}]`, file)
                    imageData.append(
                        `alt_texts[${index}]`,
                        `Foto ampas kopi ${retainedExistingImages.length + index + 1}`
                    )
                })

                // Foto baru menjadi utama hanya jika tidak ada foto lama yang dipertahankan.
                if (!isEditMode || retainedExistingImages.length === 0) {
                    imageData.append('primary_index', '0')
                }

                await api.post(
                    `/api/v1/seller/listings/${targetListingId}/images`,
                    imageData
                )
            }

            navigate('/seller/listings', {
                replace: true,
                state: {
                    successMessage: isEditMode
                        ? 'Perubahan listing berhasil disimpan.'
                        : 'Listing berhasil dipublikasikan.',
                },
            })
        } catch (err) {
            console.error(isEditMode ? 'Gagal memperbarui listing:' : 'Gagal membuat listing:', err)

            const validationErrors =
                err.response?.data?.errors

            const firstError = validationErrors
                ? Object.values(validationErrors).flat()[0]
                : null

            setError(
                firstError ||
                err.response?.data?.message ||
                (isEditMode
                    ? 'Terjadi kesalahan saat memperbarui listing. Silakan coba lagi.'
                    : 'Terjadi kesalahan saat membuat listing. Silakan coba lagi.')
            )
        } finally {
            setLoading(false)
        }
    }

    if (loadingListing) {
        return (
            <div className="min-h-screen bg-[#FFF8F2]">
                <SellerNavbar />
                <div className="mx-auto max-w-[1000px] px-4 py-20 text-center text-sm text-[#806D65]">
                    Memuat data listing...
                </div>
            </div>
        )
    }

    if (isEditMode && error && !form.title) {
        return (
            <div className="min-h-screen bg-[#FFF8F2]">
                <SellerNavbar />
                <div className="mx-auto max-w-[700px] px-4 py-20 text-center">
                    <p className="text-sm text-red-700">{error}</p>
                    <Link
                        to="/seller/listings"
                        className="mt-5 inline-flex rounded-lg bg-[#4E342E] px-4 py-2 text-sm font-semibold text-white"
                    >
                        Kembali ke Listing Saya
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#FFF8F2] font-['Plus_Jakarta_Sans',sans-serif] text-[#361F1A]">
            <SellerNavbar />

            <main className="mx-auto max-w-[1000px] px-4 py-8 sm:px-8">

                <Link
                    to="/seller/listings"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#79564B] hover:text-[#361F1A]"
                >
                    <ArrowLeft size={16} />
                    Kembali ke Listing Saya
                </Link>

                <div className="mb-6 rounded-2xl bg-gradient-to-r from-[#F8EFE3] to-[#F4EBDD] p-6 sm:p-8">
                    <span className="inline-block rounded-full bg-white/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#79564B]">
                        Formulir Mitra Penjual
                    </span>

                    <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                        {isEditMode ? 'Edit Listing Ampas Kopi' : 'Tambah Listing Ampas Kopi'}
                    </h1>

                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#806D65]">
                        {isEditMode
                            ? 'Perbarui informasi penawaran ampas kopi Anda. Perubahan akan tersimpan pada listing yang sama.'
                            : 'Lengkapi informasi ampas kopi yang ingin kamu tawarkan kepada komunitas dan pembeli EcoBrew. Pastikan data akurat guna mendukung rantai pemanfaatan sirkular yang transparan.'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* SECTION 1 */}
                    <Section
                        number="1"
                        title="Informasi Dasar"
                        description="Detail umum tentang ampas kopi yang dihasilkan oleh Anda."
                        badge="Wajib Diisi"
                    >
                        <div className="space-y-5">

                            <div>
                                <label className={labelClass}>
                                    Judul Listing
                                </label>
                                <input
                                    className={inputClass}
                                    value={form.title}
                                    onChange={(e) =>
                                        updateField('title', e.target.value)
                                    }
                                    maxLength={160}
                                    placeholder="Contoh: Ampas Kopi Arabika Basah Harian"
                                    required
                                />
                                <p className="mt-2 text-xs text-[#806D65]">
                                    Gunakan nama yang jelas mencakup jenis racikan dan nama kedai Anda.
                                </p>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Deskripsi Listing
                                </label>
                                <textarea
                                    className={inputClass}
                                    rows={3}
                                    value={form.description}
                                    onChange={(e) =>
                                        updateField('description', e.target.value)
                                    }
                                    placeholder="Jelaskan kondisi dan karakteristik ampas kopi..."
                                />
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Foto Ampas Kopi dan Wadah Penampung
                                </label>

                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#DCC9B8] bg-[#FCF2E6] px-5 py-9 text-center transition hover:bg-[#F7EBDD]">
                                    <UploadCloud size={28} className="mb-3 text-[#79564B]" />
                                    <span className="text-sm font-semibold">
                                        Tarik dan letakkan foto di sini, atau pilih file
                                    </span>
                                    <span className="mt-2 text-xs text-[#806D65]">
                                        Unggah foto ampas kopi dan wadah penampung (JPG, PNG, WEBP maks 5MB). Maksimal 5 foto.
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        multiple
                                        disabled={retainedExistingImages.length + images.length >= 5}
                                        className="hidden"
                                        onChange={handleImageChange}
                                    />
                                </label>

                                {existingImages.length > 0 && (
                                    <div className="mt-4">
                                        <p className="mb-2 text-xs font-semibold text-[#79564B]">
                                            Foto tersimpan
                                        </p>
                                        <div className="flex flex-wrap gap-3">
                                            {existingImages.map((image) => {
                                                const removed = removedExistingImageIds.includes(image.id)

                                                return (
                                                    <div
                                                        key={image.id}
                                                        className={`relative h-24 w-24 overflow-hidden rounded-xl border border-[#EADFD4] ${removed ? 'opacity-45' : ''}`}
                                                    >
                                                        <img
                                                            src={image.url}
                                                            alt={image.alt_text || form.title}
                                                            className="h-full w-full object-cover"
                                                        />
                                                        {image.is_primary && !removed && (
                                                            <span className="absolute bottom-0 left-0 right-0 bg-[#4E342E]/90 py-1 text-center text-[9px] text-white">
                                                                Foto Utama
                                                            </span>
                                                        )}
                                                        {removed ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => setRemovedExistingImageIds((current) => current.filter((id) => id !== image.id))}
                                                                className="absolute inset-x-1 bottom-1 rounded-md bg-white px-1 py-1 text-[9px] font-semibold text-[#4E342E] shadow"
                                                            >
                                                                Batalkan
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() => setRemovedExistingImageIds((current) => [...current, image.id])}
                                                                className="absolute right-1 top-1 rounded-full bg-white p-1 text-red-600 shadow"
                                                                aria-label="Hapus foto tersimpan"
                                                            >
                                                                <X size={13} />
                                                            </button>
                                                        )}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )}

                                {previews.length > 0 && (
                                    <div className="mt-4 flex flex-wrap gap-3">
                                        {previews.map((url, index) => (
                                            <div
                                                key={`${url}-${index}`}
                                                className="relative h-24 w-24 overflow-hidden rounded-xl border border-[#EADFD4]"
                                            >
                                                <img
                                                    src={url}
                                                    alt={`Preview foto ${index + 1}`}
                                                    className="h-full w-full object-cover"
                                                />

                                                {index === 0 && (!isEditMode || retainedExistingImages.length === 0) && (
                                                    <span className="absolute bottom-0 left-0 right-0 bg-[#4E342E]/90 py-1 text-center text-[9px] text-white">
                                                        Foto Utama
                                                    </span>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => removeImage(index)}
                                                    className="absolute right-1 top-1 rounded-full bg-white p-1 text-red-600 shadow"
                                                    aria-label="Hapus foto"
                                                >
                                                    <X size={13} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>
                                        {isEditMode ? 'Jumlah Rutin (kg)' : 'Jumlah Tersedia (kg)'}
                                    </label>
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        className={inputClass}
                                        value={form.nominal_quantity_kg}
                                        onChange={(e) =>
                                            updateField(
                                                'nominal_quantity_kg',
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                    {isEditMode && (
                                        <p className="mt-2 text-xs leading-relaxed text-[#806D65]">
                                            Perubahan ini mengatur jumlah rutin listing. Stok aktual dan riwayat batch yang sudah tercatat tetap dipertahankan.
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Siklus Akumulasi
                                    </label>
                                    <select
                                        className={inputClass}
                                        value={form.accumulation_cycle}
                                        onChange={(e) =>
                                            updateField(
                                                'accumulation_cycle',
                                                e.target.value
                                            )
                                        }
                                    >
                                        <option value="daily">
                                            kg / hari (Rutin Tiap Hari)
                                        </option>
                                        <option value="per_batch">
                                            kg / batch (Per Pengumpulan)
                                        </option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </Section>

                    {/* SECTION 2 */}
                    <Section
                        number="2"
                        title="Kondisi Ampas Kopi"
                        description="Spesifikasi kebersihan dan kelembapan untuk kebutuhan pemanfaatan."
                        badge="Penting"
                    >
                        <div className="space-y-5">

                            <div>
                                <label className={labelClass}>
                                    Tingkat Pemilahan Material
                                </label>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <OptionCard
                                        selected={form.purity === 'pure'}
                                        onClick={() => {
                                            updateField('purity', 'pure')
                                            updateField('mixture_materials', [])
                                        }}
                                        title="Murni"
                                        Icon={Coffee}
                                        description="Ampas sudah dipisahkan dari material lain (tanpa kertas filter/tisu/sisa seduhan lain)."
                                    />

                                    <OptionCard
                                        selected={form.purity === 'mixed'}
                                        onClick={() =>
                                            updateField('purity', 'mixed')
                                        }
                                        title="Campuran"
                                        Icon={Layers}
                                        description="Ampas masih bercampur dengan material penyaring atau bahan organik lain."
                                    />
                                </div>

                                {form.purity === 'mixed' && (
                                    <div className="mt-4 rounded-xl bg-[#FCF2E6] p-4">
                                        <p className="mb-3 text-sm font-semibold">
                                            Pilih material campuran
                                        </p>

                                        <div className="flex flex-wrap gap-3">
                                            {MATERIALS.map((material) => (
                                                <label
                                                    key={material.value}
                                                    className="flex items-center gap-2 text-sm"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={form.mixture_materials.includes(
                                                            material.value
                                                        )}
                                                        onChange={() =>
                                                            toggleMaterial(material.value)
                                                        }
                                                        className="accent-[#4E342E]"
                                                    />
                                                    {material.label}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Tingkat Kelembapan
                                </label>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <OptionCard
                                        selected={form.moisture_condition === 'wet'}
                                        onClick={() =>
                                            updateField('moisture_condition', 'wet')
                                        }
                                        title="Basah (Segar)"
                                        Icon={Droplets}
                                        description="Kadar air segar langsung dari mesin espresso atau seduhan manual brew."
                                    />

                                    <OptionCard
                                        selected={form.moisture_condition === 'dry'}
                                        onClick={() =>
                                            updateField('moisture_condition', 'dry')
                                        }
                                        title="Kering (Oven / Jemur)"
                                        Icon={Sun}
                                        description="Sudah dijemur atau dikeringkan, kadar air rendah dan tahan jamur lebih lama."
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Jadwal / Tanggal Pengumpulan
                                </label>

                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {DAYS.map((day) => (
                                        <label
                                            key={day.value}
                                            className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#FCF2E6] p-3 text-sm"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={form.pickup_days.includes(day.value)}
                                                onChange={() => toggleDay(day.value)}
                                                className="accent-[#4E342E]"
                                            />
                                            {day.label}
                                        </label>
                                    ))}
                                </div>

                                <p className="mt-2 text-xs text-[#806D65]">
                                    Pilih hari operasional ketika ampas siap diserahkan.
                                </p>
                            </div>
                        </div>
                    </Section>

                    {/* SECTION 3 */}
                    <Section
                        number="3"
                        title="Harga & Lokasi Pengambilan"
                        description="Penetapan donasi sirkular atau biaya pemrosesan serta koordinasi serah terima."
                        badge="Logistik"
                    >
                        <div className="space-y-5">

                            <div>
                                <label className={labelClass}>
                                    Skema Kontribusi Harga
                                </label>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <OptionCard
                                        selected={
                                            form.contribution_scheme === 'free'
                                        }
                                        onClick={() =>
                                            setForm((previous) => ({
                                                ...previous,
                                                contribution_scheme: 'free',
                                                price_per_kg: '0',
                                            }))
                                        }
                                        title="Gratis (Donasi)"
                                        Icon={Gift}
                                        description="Mendukung pertanian organik lokal, budidaya maggot, dan pengomposan mandiri komunitas. Ekonomi Sirkular 100% Bebas Biaya."
                                    />

                                    <OptionCard
                                        selected={
                                            form.contribution_scheme === 'paid'
                                        }
                                        onClick={() =>
                                            setForm((previous) => ({
                                                ...previous,
                                                contribution_scheme: 'paid',
                                                price_per_kg:
                                                    previous.price_per_kg === '0'
                                                        ? '1500'
                                                        : previous.price_per_kg,
                                            }))
                                        }
                                        title="Berbayar Ringan"
                                        Icon={Wallet}
                                        description="Biaya pengganti penanganan khusus, wadah higienis tertutup, atau proses penjemuran. Maksimal Rp5.000/kg."
                                    />
                                </div>

                                {form.contribution_scheme === 'paid' && (
                                    <div className="mt-4">
                                        <label className={labelClass}>
                                            Harga per Kilogram (Rp)
                                        </label>
                                        <input
                                            type="number"
                                            min="1"
                                            max="5000"
                                            step="1"
                                            className={inputClass}
                                            value={form.price_per_kg}
                                            onChange={(e) =>
                                                updateField('price_per_kg', e.target.value)
                                            }
                                            required
                                        />
                                        <p className="mt-2 text-xs text-[#806D65]">
                                            Maksimal Rp5.000/kg.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Alamat / Lokasi Pengambilan
                                </label>

                                <input
                                    className={inputClass}
                                    value={form.pickup_address}
                                    onChange={(e) => {
                                        const value = e.target.value

                                        setForm((previous) => ({
                                            ...previous,
                                            pickup_address: value,
                                        }))

                                        setLocationFeedback({ type: '', text: '' })
                                    }}
                                    placeholder="Masukkan alamat lengkap lokasi pengambilan..."
                                    autoComplete="street-address"
                                    required
                                />

                                <div className="mt-3">
                                    <button
                                        type="button"
                                        onClick={handleUseCurrentLocation}
                                        disabled={locationLoading}
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4E342E] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#361F1A] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                                    >
                                        {locationLoading ? (
                                            <LoaderCircle size={16} className="animate-spin" />
                                        ) : (
                                            <LocateFixed size={16} />
                                        )}
                                        Gunakan Lokasi Saat Ini
                                    </button>
                                    <p className="mt-2 text-xs leading-relaxed text-[#806D65]">
                                        Jika lokasi pengambilan berbeda dari posisi Anda saat ini, pilih titik pengambilan langsung pada peta di bawah.
                                    </p>
                                </div>

                                <div className="mt-4 overflow-hidden rounded-xl border border-[#EADFD4] bg-[#FCF2E6]">
                                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                                        <div>
                                            <p className="flex items-center gap-2 text-sm font-semibold text-[#361F1A]">
                                                <MapPin size={16} /> Titik Lokasi Pengambilan
                                            </p>
                                            <p className="mt-1 text-xs text-[#806D65]">
                                                Klik pada peta untuk menentukan titik pengambilan.
                                            </p>
                                        </div>
                                        <span className="hidden rounded-full bg-white px-3 py-1 text-[10px] font-medium text-[#79564B] sm:inline-flex">
                                            OpenStreetMap
                                        </span>
                                    </div>

                                    <MapContainer
                                        center={
                                            form.pickup_latitude && form.pickup_longitude
                                                ? [
                                                    Number(form.pickup_latitude),
                                                    Number(form.pickup_longitude)
                                                ]
                                                : [-7.2575, 112.7521]
                                        }
                                        zoom={
                                            form.pickup_latitude && form.pickup_longitude
                                                ? 16
                                                : 13
                                        }
                                        scrollWheelZoom={false}
                                        className="z-0 h-[260px] w-full"
                                    >
                                        <TileLayer
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        />
                                        <MapViewport
                                            latitude={form.pickup_latitude}
                                            longitude={form.pickup_longitude}
                                        />
                                        <MapClickHandler onSelect={handleMapLocationSelect} />
                                        {form.pickup_latitude && form.pickup_longitude && (
                                            <Marker
                                                position={[
                                                    Number(form.pickup_latitude),
                                                    Number(form.pickup_longitude),
                                                ]}
                                                icon={pickupMarkerIcon}
                                            />
                                        )}
                                    </MapContainer>
                                </div>

                                {locationFeedback.text && (
                                    <p className={`mt-2 flex items-start gap-2 text-xs leading-relaxed ${locationFeedback.type === 'error'
                                        ? 'text-red-700'
                                        : locationFeedback.type === 'success'
                                            ? 'text-[#426B4D]'
                                            : 'text-[#806D65]'
                                        }`} role="status">
                                        {locationFeedback.type === 'success' ? (
                                            <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                                        ) : locationFeedback.type === 'error' ? (
                                            <MapPin size={14} className="mt-0.5 shrink-0" />
                                        ) : (
                                            <Navigation size={14} className="mt-0.5 shrink-0" />
                                        )}
                                        {locationFeedback.text}
                                    </p>
                                )}

                                <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-[#FCF2E6] p-3">
                                    <div>
                                        <p className="text-[10px] font-medium uppercase tracking-wide text-[#806D65]">Latitude</p>
                                        <p className="mt-1 break-all text-xs font-semibold text-[#361F1A]">
                                            {form.pickup_latitude || 'Belum ditentukan'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-medium uppercase tracking-wide text-[#806D65]">Longitude</p>
                                        <p className="mt-1 break-all text-xs font-semibold text-[#361F1A]">
                                            {form.pickup_longitude || 'Belum ditentukan'}
                                        </p>
                                    </div>
                                </div>
                                <p className="mt-2 text-xs text-[#806D65]">
                                    Alamat diisi secara manual. Koordinat diambil dari GPS atau titik yang dipilih langsung pada peta. Pastikan pin berada tepat di lokasi serah terima.
                                </p>
                            </div>

                            <div>
                                <label className={labelClass}>
                                    Catatan Khusus Titik Temu
                                </label>
                                <textarea
                                    className={inputClass}
                                    rows={3}
                                    value={form.pickup_note}
                                    onChange={(e) =>
                                        updateField('pickup_note', e.target.value)
                                    }
                                    placeholder="Contoh: Pintu belakang area barista, mudah parkir kendaraan roda dua atau mobil pick-up."
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className={labelClass}>
                                        <Clock size={14} className="mr-1 inline" />
                                        Jam Mulai Pengambilan
                                    </label>
                                    <input
                                        type="time"
                                        className={inputClass}
                                        value={form.pickup_time_from}
                                        onChange={(e) =>
                                            updateField(
                                                'pickup_time_from',
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        <Clock size={14} className="mr-1 inline" />
                                        Jam Selesai Pengambilan
                                    </label>
                                    <input
                                        type="time"
                                        className={inputClass}
                                        value={form.pickup_time_to}
                                        onChange={(e) =>
                                            updateField(
                                                'pickup_time_to',
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                </div>
                            </div>
                        </div>
                    </Section>

                    {error && (
                        <div
                            role="alert"
                            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                        >
                            {error}
                        </div>
                    )}

                    <div className="flex flex-col-reverse justify-end gap-3 pb-8 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => navigate('/seller/listings')}
                            disabled={loading}
                            className="rounded-xl bg-[#F1E7DA] px-8 py-3 text-sm font-semibold text-[#79564B] hover:bg-[#EADBCB] disabled:opacity-50"
                        >
                            Batal
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center justify-center gap-2 rounded-xl bg-[#4E342E] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#361F1A] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? (
                                <>
                                    <LoaderCircle size={17} className="animate-spin" />
                                    Menyimpan...
                                </>
                            ) : (
                                <>
                                    {isEditMode ? 'Simpan Perubahan' : 'Publikasikan Listing'}
                                    <span>→</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </main>

            <footer className="border-t border-[#EFE6DE] bg-[#FCF2E6] px-5 py-8">
                <div className="mx-auto flex max-w-[1000px] flex-col justify-between gap-5 sm:flex-row">
                    <div>
                        <div className="flex items-center gap-2 font-semibold">
                            <img
                                src="/images/ecobrew-logo.png"
                                alt=""
                                className="h-7 w-7 object-contain"
                            />
                            EcoBrew
                        </div>
                        <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#806D65]">
                            Platform pengelolaan ampas kopi untuk mendukung
                            pemanfaatan kembali dan ekonomi sirkular.
                        </p>
                    </div>

                    <div className="text-xs text-[#806D65]">
                        © {new Date().getFullYear()} EcoBrew. Seluruh hak cipta dilindungi.
                    </div>
                </div>
            </footer>
        </div>
    )
}
