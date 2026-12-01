import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    Search,
    SlidersHorizontal,
    ChevronLeft,
    ChevronRight,
    CheckCheck,
    LoaderCircle,
    AlertCircle,
} from 'lucide-react'

import ListingCard from '../components/ListingCard'
import { getBuyerListings } from '../../../api/buyer'

const initialFilters = {
    purity: [],
    condition: [],
    scheme: 'semua',
    minStock: '',
}

const initialMeta = {
    current_page: 1,
    last_page: 1,
    per_page: 6,
    total: 0,
}

// Menyesuaikan data API dengan ListingCard
function formatListing(item) {
    return {
        id: item.id,
        title: item.title,
        seller: item.seller_name,
        location: item.pickup_address,

        purity: item.purity === 'pure'
            ? 'Murni'
            : 'Campuran',

        condition: item.moisture_condition === 'wet'
            ? 'Basah'
            : 'Kering',

        scheme: item.contribution_scheme === 'free'
            ? 'gratis'
            : 'berbayar',

        stock: Number(item.available_quantity_kg),
        price: Number(item.price_per_kg),
        image: item.primary_image_url || '',

        freshness: item.collected_on
            ? new Date(
                `${item.collected_on}T00:00:00+07:00`
            ).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'Asia/Jakarta',
            })
            : 'Tanggal belum tersedia',

        accumulationCycle: item.accumulation_cycle,
        nominalQuantity: Number(item.nominal_quantity_kg),

        raw: item,
    }
}

export default function BuyerHomePage() {
    const [search, setSearch] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')

    const [filters, setFilters] = useState(initialFilters)
    const [appliedFilters, setAppliedFilters] = useState(initialFilters)

    const [sortBy, setSortBy] = useState('latest')
    const [currentPage, setCurrentPage] = useState(1)

    const [listings, setListings] = useState([])
    const [meta, setMeta] = useState(initialMeta)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [retry, setRetry] = useState(0)

    // Menunda request saat pengguna mengetik
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim())
            setCurrentPage(1)
        }, 400)

        return () => clearTimeout(timer)
    }, [search])

    // Mengambil data dari Laravel API
    useEffect(() => {
        let cancelled = false

        async function fetchListings() {
            setLoading(true)
            setError('')

            try {
                const params = {
                    page: currentPage,
                    per_page: 6,
                    sort: sortBy,
                }

                if (debouncedSearch) {
                    params.search = debouncedSearch
                }

                if (appliedFilters.purity.length > 0) {
                    params.purity = appliedFilters.purity
                }

                if (appliedFilters.condition.length > 0) {
                    params.moisture_condition =
                        appliedFilters.condition
                }

                if (appliedFilters.scheme !== 'semua') {
                    params.contribution_scheme =
                        appliedFilters.scheme
                }

                if (appliedFilters.minStock !== '') {
                    params.min_quantity_kg =
                        appliedFilters.minStock
                }

                const response = await getBuyerListings(params)

                if (cancelled) return

                setListings(
                    (response.data || []).map(formatListing)
                )

                setMeta(response.meta || initialMeta)

            } catch (err) {
                if (cancelled) return

                console.error('Gagal mengambil listing:', err)

                setListings([])
                setMeta(initialMeta)

                if (err.response?.status === 401) {
                    setError(
                        'Sesi login berakhir. Silakan login kembali.'
                    )
                } else if (err.response?.status === 403) {
                    setError(
                        'Marketplace hanya tersedia untuk Buyer aktif.'
                    )
                } else {
                    setError(
                        'Gagal memuat ampas kopi. Silakan coba lagi.'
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

    }, [
        debouncedSearch,
        appliedFilters,
        sortBy,
        currentPage,
        retry,
    ])

    // Mengubah pilihan checkbox
    const toggleFilter = (category, value) => {
        setFilters((prev) => ({
            ...prev,

            [category]: prev[category].includes(value)
                ? prev[category].filter(
                    (item) => item !== value
                )
                : [...prev[category], value],
        }))
    }

    // Menerapkan filter
    const applyFilters = () => {
        setAppliedFilters({ ...filters })
        setCurrentPage(1)
    }

    // Mengatur ulang filter
    const resetFilters = () => {
        setFilters(initialFilters)
        setAppliedFilters(initialFilters)
        setSearch('')
        setDebouncedSearch('')
        setSortBy('latest')
        setCurrentPage(1)
    }

    return (
        <div className="max-w-[1560px] mx-auto px-5 md:px-10 py-5">

            {/* Hero Banner */}
            <section
                className="rounded-2xl px-6 md:px-10 py-9 mb-6"
                style={{
                    background:
                        'linear-gradient(110deg, #F3ECE2 20%, #E8ECDD 65%, #F8E1D5 100%)',
                }}
            >
                <h1 className="text-2xl md:text-3xl font-bold text-[#361F1A] mb-2">
                    Halo! Mau cari ampas kopi hari ini?
                </h1>

                <p className="text-sm md:text-base text-[#75635C] mb-6">
                    Temukan ampas kopi dari coffee shop dan penjual di sekitarmu.
                </p>

                {/* Search Bar */}
                <div className="flex items-center gap-3 bg-white rounded-xl p-1.5 pl-4 max-w-3xl shadow-sm">

                    <Search
                        size={20}
                        className="text-[#86736A] shrink-0"
                    />

                    <input
                        type="text"
                        aria-label="Cari ampas kopi"
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                        placeholder="Cari ampas kopi..."
                        className="flex-1 min-w-0 bg-transparent outline-none text-sm"
                    />

                    <Link
                        to="/buyer/recommendations"
                        className="flex items-center justify-center gap-2 bg-[#361F1A] hover:bg-[#4E342E] text-white rounded-lg px-4 py-3 text-sm font-medium transition-colors"
                    >
                        <Search size={16} />
                        Cari Rekomendasi
                    </Link>

                </div>
            </section>

            {/* Marketplace */}
            <section className="flex flex-col lg:flex-row items-start gap-6 mb-10">

                {/* Sidebar Filter */}
                <aside className="w-full lg:w-[260px] shrink-0 bg-white rounded-xl p-4 shadow-sm">

                    <div className="flex items-center justify-between mb-7">

                        <div className="flex items-center gap-2">
                            <SlidersHorizontal size={18} />

                            <h2 className="text-lg font-semibold">
                                Filter
                            </h2>
                        </div>

                        <button
                            type="button"
                            onClick={resetFilters}
                            className="text-xs text-[#8B6253] hover:underline cursor-pointer"
                        >
                            Atur Ulang
                        </button>

                    </div>

                    {/* Tingkat Pemilahan */}
                    <div className="mb-6">

                        <h3 className="text-sm font-semibold mb-3">
                            Tingkat Pemilahan
                        </h3>

                        {[
                            {
                                value: 'pure',
                                label: 'Murni (100% Bubuk Kopi)',
                            },
                            {
                                value: 'mixed',
                                label: 'Campuran',
                            },
                        ].map((item) => (

                            <label
                                key={item.value}
                                className="flex items-center gap-2 mb-3 text-sm text-[#75635C] cursor-pointer"
                            >
                                <input
                                    type="checkbox"
                                    checked={filters.purity.includes(
                                        item.value
                                    )}
                                    onChange={() =>
                                        toggleFilter(
                                            'purity',
                                            item.value
                                        )
                                    }
                                    className="w-4 h-4 accent-[#361F1A]"
                                />

                                {item.label}

                            </label>

                        ))}

                    </div>

                    {/* Kondisi Ampas */}
                    <div className="mb-6">

                        <h3 className="text-sm font-semibold mb-3">
                            Kondisi Ampas
                        </h3>

                        {[
                            {
                                value: 'wet',
                                label: 'Basah (Segar)',
                            },
                            {
                                value: 'dry',
                                label: 'Kering (Jemur / Oven)',
                            },
                        ].map((item) => (

                            <label
                                key={item.value}
                                className="flex items-center gap-2 mb-3 text-sm text-[#75635C] cursor-pointer"
                            >
                                <input
                                    type="checkbox"
                                    checked={filters.condition.includes(
                                        item.value
                                    )}
                                    onChange={() =>
                                        toggleFilter(
                                            'condition',
                                            item.value
                                        )
                                    }
                                    className="w-4 h-4 accent-[#361F1A]"
                                />

                                {item.label}

                            </label>

                        ))}

                    </div>

                    {/* Skema Pengambilan */}
                    <div className="mb-6">

                        <h3 className="text-sm font-semibold mb-3">
                            Skema Pengambilan
                        </h3>

                        {[
                            {
                                value: 'semua',
                                label: 'Semua Skema',
                            },
                            {
                                value: 'free',
                                label: 'Gratis (Donasi Kebaikan)',
                            },
                            {
                                value: 'paid',
                                label: 'Berbayar Ringan',
                            },
                        ].map((item) => (

                            <label
                                key={item.value}
                                className="flex items-center gap-2 mb-3 text-sm text-[#75635C] cursor-pointer"
                            >
                                <input
                                    type="radio"
                                    name="scheme"
                                    checked={
                                        filters.scheme === item.value
                                    }
                                    onChange={() =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            scheme: item.value,
                                        }))
                                    }
                                    className="w-4 h-4 accent-[#361F1A]"
                                />

                                {item.label}

                            </label>

                        ))}

                    </div>

                    {/* Volume Minimum */}
                    <div className="mb-6">

                        <h3 className="text-sm font-semibold mb-3">
                            Volume Minimum
                        </h3>

                        <div className="grid grid-cols-3 gap-2">

                            {[5, 10, 20].map((volume) => (

                                <button
                                    type="button"
                                    key={volume}
                                    aria-pressed={
                                        filters.minStock === volume
                                    }
                                    onClick={() =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            minStock:
                                                prev.minStock === volume
                                                    ? ''
                                                    : volume,
                                        }))
                                    }
                                    className={`rounded-lg py-2 text-xs font-medium cursor-pointer transition-colors ${
                                        filters.minStock === volume
                                            ? 'bg-[#4E342E] text-white'
                                            : 'bg-[#F5EBDD] text-[#361F1A]'
                                    }`}
                                >
                                    {volume} kg+
                                </button>

                            ))}

                        </div>
                    </div>

                    {/* Terapkan Filter */}
                    <button
                        type="button"
                        onClick={applyFilters}
                        className="w-full flex items-center justify-center gap-2 bg-[#361F1A] hover:bg-[#4E342E] text-white rounded-lg py-3 text-sm font-medium cursor-pointer transition-colors"
                    >
                        <CheckCheck size={17} />
                        Terapkan Filter
                    </button>

                </aside>

                {/* Daftar Ampas Kopi */}
                <div className="flex-1 w-full min-w-0">

                    <div className="flex flex-wrap items-center justify-between gap-4 mb-5">

                        <div>
                            <h2 className="text-2xl font-bold">
                                Ampas Kopi Tersedia
                            </h2>

                            <p className="text-sm text-[#75635C]">
                                {loading
                                    ? 'Memuat ampas kopi...'
                                    : error
                                        ? 'Data belum dapat dimuat'
                                        : `${meta.total} listing tersedia`}
                            </p>
                        </div>

                        {/* Urutkan Listing */}
                        <select
                            aria-label="Urutkan listing"
                            value={sortBy}
                            onChange={(e) => {
                                setSortBy(e.target.value)
                                setCurrentPage(1)
                            }}
                            className="bg-white border border-[#E8DED5] rounded-lg px-3 py-2 text-sm outline-none cursor-pointer"
                        >
                            <option value="latest">
                                Terbaru
                            </option>

                            <option value="price-low">
                                Harga Terendah
                            </option>

                            <option value="price-high">
                                Harga Tertinggi
                            </option>

                            <option value="stock">
                                Stok Terbanyak
                            </option>

                        </select>

                    </div>

                    {/* Loading State */}
                    {loading ? (

                        <div className="bg-white rounded-xl py-20 text-center">

                            <LoaderCircle
                                size={36}
                                className="animate-spin mx-auto mb-4 text-[#4E342E]"
                            />

                            <p className="text-sm text-[#75635C]">
                                Memuat data ampas kopi...
                            </p>

                        </div>

                    ) : error ? (

                        /* Error State */
                        <div className="bg-white rounded-xl py-16 px-5 text-center">

                            <AlertCircle
                                size={40}
                                className="mx-auto mb-4 text-red-500"
                            />

                            <h3 className="font-semibold mb-2">
                                Data gagal dimuat
                            </h3>

                            <p className="text-sm text-[#75635C] mb-5">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={() =>
                                    setRetry((prev) => prev + 1)
                                }
                                className="bg-[#361F1A] text-white rounded-lg px-5 py-2.5 text-sm cursor-pointer"
                            >
                                Coba Lagi
                            </button>

                        </div>

                    ) : listings.length === 0 ? (

                        /* Empty State */
                        <div className="bg-white rounded-xl py-16 px-5 text-center">

                            <Search
                                size={40}
                                className="mx-auto mb-4 text-[#A38B79]"
                            />

                            <h3 className="font-semibold mb-2">
                                Ampas kopi tidak ditemukan
                            </h3>

                            <p className="text-sm text-[#75635C] mb-5">
                                Belum ada listing yang sesuai dengan pencarian atau filter kamu.
                            </p>

                            <button
                                type="button"
                                onClick={resetFilters}
                                className="bg-[#361F1A] text-white rounded-lg px-5 py-2.5 text-sm cursor-pointer"
                            >
                                Atur Ulang Filter
                            </button>

                        </div>

                    ) : (

                        /* Grid Listing */
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

                            {listings.map((listing) => (

                                <ListingCard
                                    key={listing.id}
                                    listing={listing}
                                />

                            ))}

                        </div>

                    )}

                    {/* Pagination */}
                    {!loading && !error && meta.total > 0 && (

                        <div className="flex flex-wrap items-center justify-center gap-2 mt-9">

                            <button
                                type="button"
                                aria-label="Halaman sebelumnya"
                                disabled={currentPage <= 1}
                                onClick={() =>
                                    setCurrentPage((prev) => prev - 1)
                                }
                                className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#F5EBDD] cursor-pointer disabled:opacity-40"
                            >
                                <ChevronLeft size={19} />
                            </button>

                            {Array.from(
                                { length: meta.last_page },
                                (_, index) => index + 1
                            ).map((page) => (

                                <button
                                    type="button"
                                    key={page}
                                    aria-current={
                                        currentPage === page
                                            ? 'page'
                                            : undefined
                                    }
                                    onClick={() =>
                                        setCurrentPage(page)
                                    }
                                    className={`w-10 h-10 rounded-lg text-sm font-medium cursor-pointer ${
                                        currentPage === page
                                            ? 'bg-[#361F1A] text-white'
                                            : 'bg-[#F5EBDD] text-[#361F1A]'
                                    }`}
                                >
                                    {page}
                                </button>

                            ))}

                            <button
                                type="button"
                                aria-label="Halaman berikutnya"
                                disabled={
                                    currentPage >= meta.last_page
                                }
                                onClick={() =>
                                    setCurrentPage((prev) => prev + 1)
                                }
                                className="w-10 h-10 flex items-center justify-center rounded-lg bg-[#F5EBDD] cursor-pointer disabled:opacity-40"
                            >
                                <ChevronRight size={19} />
                            </button>

                        </div>

                    )}

                </div>
            </section>
        </div>
    )
}