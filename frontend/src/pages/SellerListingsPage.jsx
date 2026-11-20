import {
    Plus,
    CircleCheck,
    Archive,
    Layers3,
    Coffee,
    Leaf,
    ArrowUpDown,
} from 'lucide-react'

import SellerNavbar from '../components/layout/SellerNavbar'
import { useEffect, useState } from 'react'
import api from '../services/api'

function SellerListingsPage() {
    const [summary, setSummary] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let cancelled = false

        async function fetchListingSummary() {
            try {
                const response = await api.get('/api/v1/seller/listings')

                if (!cancelled) {
                    setSummary(response.data.meta.summary)
                }
            } catch {
                if (!cancelled) {
                    setError('Gagal memuat statistik listing.')
                }
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        fetchListingSummary()

        return () => {
            cancelled = true
        }
    }, [])
    return (
        <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">

            {/* Navbar Dashboard Penjual */}
            <SellerNavbar />

            <main className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-8 sm:px-7 lg:px-10">

                {/* Header Halaman */}
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                            Listing Saya
                        </h1>

                        <p className="mt-2 max-w-2xl text-sm leading-7 text-[#504442] sm:text-base">
                            Kelola ampas kopi yang kamu tawarkan di EcoBrew
                            untuk didistribusikan ke mitra pengolah dan pegiat kompos.
                        </p>
                    </div>

                    <button
                        type="button"
                        disabled
                        title="Fitur Tambah Listing akan diaktifkan setelah API tersedia"
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#4E342E] px-5 py-3 text-sm font-semibold text-white opacity-65"
                    >
                        <Plus size={18} />
                        Tambah Listing
                    </button>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                {/* Statistik Listing */}
                <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-3">

                    {/* Listing Aktif */}
                    <div className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(54,31,26,0.04)]">
                        <div className="flex items-start justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#504442]">
                                Listing Aktif
                            </p>

                            <span className="rounded-lg bg-[#E9F4EA] p-2 text-[#47664C]">
                                <CircleCheck size={20} />
                            </span>
                        </div>

                        <p className="mt-5 text-4xl font-bold">
                            {loading ? '…' : (summary?.active ?? '—')}
                        </p>

                        <p className="mt-2 text-sm text-[#504442]">
                            Listing tersedia untuk pembeli
                        </p>
                    </div>

                    {/* Tidak Aktif */}
                    <div className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(54,31,26,0.04)]">
                        <div className="flex items-start justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#504442]">
                                Tidak Aktif / Habis
                            </p>

                            <span className="rounded-lg bg-[#EEE9E1] p-2 text-[#74685B]">
                                <Archive size={20} />
                            </span>
                        </div>

                        <p className="mt-5 text-4xl font-bold">
                            {loading ? '…' : (summary?.unavailable ?? '—')}
                        </p>

                        <p className="mt-2 text-sm text-[#504442]">
                            Listing tidak tersedia
                        </p>
                    </div>

                    {/* Total Listing */}
                    <div className="rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(54,31,26,0.04)]">
                        <div className="flex items-start justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#504442]">
                                Total Listing
                            </p>

                            <span className="rounded-lg bg-[#FBECE5] p-2 text-[#A16A55]">
                                <Layers3 size={20} />
                            </span>
                        </div>

                        <p className="mt-5 text-4xl font-bold">
                            {loading ? '…' : (summary?.total ?? '—')}
                        </p>

                        <p className="mt-2 text-sm text-[#504442]">
                            Keseluruhan listing
                        </p>
                    </div>
                </div>

                {/* Filter dan Pengurutan */}
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                    <div className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#F5ECE2] p-1">
                        <button
                            type="button"
                            disabled
                            className="whitespace-nowrap rounded-lg bg-[#4E342E] px-4 py-2 text-xs font-semibold text-white sm:text-sm"
                        >
                            Semua
                        </button>

                        <button
                            type="button"
                            disabled
                            className="whitespace-nowrap rounded-lg px-4 py-2 text-xs font-medium text-[#504442] sm:text-sm"
                        >
                            Aktif
                        </button>

                        <button
                            type="button"
                            disabled
                            className="whitespace-nowrap rounded-lg px-4 py-2 text-xs font-medium text-[#504442] sm:text-sm"
                        >
                            Habis / Nonaktif
                        </button>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-[#504442]">
                        <ArrowUpDown size={16} />
                        <span>Terbaru diperbarui</span>
                    </div>
                </div>


                {/* Area daftar listing */}
                <section
                    aria-live="polite"
                    className="rounded-2xl bg-white px-6 py-14 text-center shadow-[0_4px_20px_rgba(54,31,26,0.04)] sm:py-20"
                >
                    {loading ? (
                        <p className="text-sm text-[#504442] sm:text-base">
                            Memuat data listing EcoBrew...
                        </p>
                    ) : error ? (
                        <div>
                            <h2 className="text-xl font-bold text-[#361F1A]">
                                Listing Tidak Dapat Dimuat
                            </h2>
                            <p className="mt-3 text-sm text-[#504442]">
                                Periksa koneksi atau coba muat ulang halaman.
                            </p>
                        </div>
                    ) : summary?.total === 0 ? (
                        <>
                            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[#F9EFE4]">
                                <Coffee
                                    size={38}
                                    className="text-[#4E342E]"
                                />
                            </div>

                            <h2 className="mt-6 text-xl font-bold text-[#361F1A] sm:text-2xl">
                                Belum Ada Listing
                            </h2>

                            <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-[#504442] sm:text-base">
                                Kamu belum memiliki penawaran ampas kopi di EcoBrew.
                                Setelah menambahkan listing, informasi produk
                                dan ketersediaan stok akan ditampilkan di sini.
                            </p>
                        </>
                    ) : (
                        <>
                            <h2 className="text-xl font-bold text-[#361F1A]">
                                {summary.total} Listing Ditemukan
                            </h2>

                            <p className="mt-3 text-sm text-[#504442]">
                                Data listing berhasil dimuat.
                                Kartu produk akan ditampilkan setelah
                                komponen daftar listing diimplementasikan.
                            </p>
                        </>
                    )}
                </section>

                {/* Tips Pengemasan */}
                <section className="mt-9 flex flex-col gap-4 rounded-2xl bg-[#FAF0E5] p-5 sm:flex-row sm:items-start sm:p-7">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E9E7D9]">
                        <Leaf size={23} className="text-[#47664C]" />
                    </div>

                    <div>
                        <h3 className="font-semibold text-[#361F1A]">
                            Tips Pengemasan Ramah Lingkungan
                        </h3>

                        <p className="mt-2 text-sm leading-7 text-[#504442]">
                            Simpan ampas dalam ember atau wadah tertutup food-grade agar terhindar dari kontaminasi serangga dan air hujan sebelum diambil oleh
                            pembeli. Ini menjaga kadar nutrisi ampas tetap optimal untuk pengolahan berikutnya.
                        </p>
                    </div>
                </section>

            </main>

            {/* Footer */}
            <footer className="border-t border-[#EFE6DE] bg-[#FAF1E7]">
                <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-5 px-4 py-8 sm:px-7 md:flex-row lg:px-10">
                    <div>
                        <p className="text-lg font-bold">
                            EcoBrew
                        </p>

                        <p className="mt-2 max-w-sm text-sm leading-6 text-[#504442]">
                            Platform pengelolaan ampas kopi untuk mendukung
                            pemanfaatan kembali dan ekonomi sirkular.
                        </p>
                    </div>

                    <p className="text-xs text-[#504442]">
                        © 2026 EcoBrew. Seluruh hak cipta dilindungi.
                    </p>
                </div>
            </footer>

        </div>
    )
}

export default SellerListingsPage
