import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    AlertCircle,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    LoaderCircle,
    Mail,
    MapPin,
    PackageCheck,
    Pencil,
    Phone,
    RefreshCw,
    Store,
} from 'lucide-react'

import SellerNavbar from '../components/layout/SellerNavbar'
import api from '../services/api'

// ==========================================
// HELPER
// ==========================================

function formatTime(value) {
    return value ? String(value).slice(0, 5) : '--:--'
}

function formatQuantity(value) {
    return Number(value || 0).toLocaleString('id-ID', {
        maximumFractionDigits: 2,
    })
}

// ==========================================
// KOMPONEN INFORMASI
// ==========================================

function InfoItem({ icon: Icon, label, children }) {
    return (
        <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5EDE3] text-[#795B49]">
                <Icon size={19} />
            </div>

            <div className="min-w-0">
                <p className="text-xs text-[#A18F82]">
                    {label}
                </p>

                <div className="mt-1 text-sm font-medium leading-6 text-[#514039]">
                    {children}
                </div>
            </div>
        </div>
    )
}

// ==========================================
// HALAMAN PROFIL PENJUAL
// ==========================================

function SellerProfilePage() {
    const [user, setUser] = useState(null)
    const [profile, setProfile] = useState(null)

    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [profileError, setProfileError] = useState('')

    // Mengambil data profil saja.
    // Statistik sudah dipindahkan ke Dashboard Penjual.
    const loadProfile = useCallback(async () => {
        setRefreshing(true)
        setProfileError('')

        try {
            const response = await api.get(
                '/api/v1/seller/profile'
            )

            const data = response.data.data

            setUser(data.user)
            setProfile(data.profile)

        } catch (error) {
            setProfileError(
                error.response?.data?.message ||
                'Gagal mengambil informasi profil usaha.'
            )
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }, [])

    useEffect(() => {
        loadProfile()
    }, [loadProfile])

    // =====================================
    // LOADING
    // =====================================

    if (loading) {
        return (
            <div className="min-h-screen bg-[#FFF8F2]">
                <SellerNavbar />

                <div className="flex min-h-[60vh] flex-col items-center justify-center">
                    <LoaderCircle
                        size={36}
                        className="animate-spin text-[#795B49]"
                    />

                    <p className="mt-4 text-sm text-[#95867B]">
                        Memuat profil kedai...
                    </p>
                </div>
            </div>
        )
    }

    const operatingDays = Array.isArray(profile?.operating_days)
        ? profile.operating_days
        : []

    // =====================================
    // MAIN PAGE
    // =====================================

    return (
        <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">
            <SellerNavbar />

            <main className="mx-auto w-full max-w-[1200px] px-4 pb-12 pt-8 sm:px-7 lg:px-10">

                {/* HEADER */}
                <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="mb-2 text-xs text-[#A18F82]">
                            Penjual / Profil
                        </p>

                        <h1 className="text-2xl font-bold sm:text-3xl">
                            Profil Kedai
                        </h1>

                        <p className="mt-2 text-sm text-[#95867B]">
                            Kelola informasi dan identitas usaha Anda di EcoBrew.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadProfile}
                        disabled={refreshing}
                        className="flex items-center gap-2 rounded-xl border border-[#E9DED4] bg-white px-4 py-2.5 text-sm font-semibold text-[#705B4D] transition hover:bg-[#F8F0E7] disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? 'animate-spin' : ''}
                        />
                        Perbarui
                    </button>
                </div>

                {/* ERROR */}
                {profileError && (
                    <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
                        <div className="flex items-start gap-3 text-sm text-red-700">
                            <AlertCircle size={19} />
                            <span>{profileError}</span>
                        </div>

                        <button
                            type="button"
                            onClick={loadProfile}
                            className="mt-3 text-sm font-semibold text-red-700 underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                {!profileError && profile && (
                    <>

                        {/* IDENTITAS KEDAI */}
                        <section className="overflow-hidden rounded-2xl border border-[#EFE6DE] bg-white shadow-sm">
                            <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-7 lg:gap-8">

                                {/* FOTO USAHA */}
                                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#EFE6DE] bg-[#F5EDE3] sm:h-28 sm:w-28">
                                    {profile.cover_image_url ? (
                                        <img
                                            src={profile.cover_image_url}
                                            alt={profile.business_name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <Store
                                            size={38}
                                            className="text-[#947762]"
                                        />
                                    )}
                                </div>

                                {/* IDENTITAS DAN INFORMASI USAHA */}
                                <div className="min-w-0 flex-1">

                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-xl font-bold text-[#361F1A] sm:text-2xl">
                                            {profile.business_name || 'Nama Usaha'}
                                        </h2>

                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2E7] px-3 py-1 text-[11px] font-semibold text-[#47664C]">
                                            <CheckCircle2 size={13} />
                                            Terverifikasi
                                        </span>
                                    </div>

                                    <p className="mt-1 text-sm leading-6 text-[#8D7C70]">
                                        {profile.description || 'Belum ada deskripsi usaha.'}
                                    </p>

                                    {/* KONTAK */}
                                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#76665D]">
                                        <span className="flex items-center gap-2">
                                            <Mail size={16} />
                                            {user?.email || '-'}
                                        </span>

                                        <span className="flex items-center gap-2">
                                            <Phone size={16} />
                                            {user?.phone || '-'}
                                        </span>
                                    </div>

                                    {/* ALAMAT DAN OPERASIONAL */}
                                    <div className="mt-2 space-y-2 text-sm text-[#76665D]">

                                        <div className="flex items-start gap-2">
                                            <MapPin
                                                size={16}
                                                className="mt-0.5 shrink-0"
                                            />

                                            <span>
                                                {profile.business_address || 'Alamat belum diatur'}
                                            </span>
                                        </div>

                                        <div className="flex items-start gap-2">
                                            <Clock3
                                                size={16}
                                                className="mt-0.5 shrink-0"
                                            />

                                            <span>
                                                {operatingDays.length > 0
                                                    ? operatingDays.join(', ')
                                                    : 'Hari operasional belum diatur'}

                                                {profile.opens_at && profile.closes_at && (
                                                    <>
                                                        {', '}
                                                        {formatTime(profile.opens_at)}
                                                        {' – '}
                                                        {formatTime(profile.closes_at)}
                                                        {' WIB'}
                                                    </>
                                                )}
                                            </span>
                                        </div>

                                    </div>
                                </div>

                                {/* EDIT PROFIL */}
                                <Link
                                    to="/seller/profile/edit"
                                    className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#4E342E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#36221D] sm:self-center"
                                >
                                    <Pencil size={16} />
                                    Edit Profil Kedai
                                </Link>

                            </div>
                        </section>

                        {/* INFORMASI PENGUMPULAN */}
                        <section className="mt-8 rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm sm:p-6">

                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EDE3] text-[#795B49]">
                                    <CalendarDays size={20} />
                                </div>

                                <div>
                                    <h3 className="font-bold text-[#361F1A]">
                                        Informasi Pengumpulan Ampas
                                    </h3>

                                    <p className="mt-1 text-xs text-[#95867B]">
                                        Jadwal dan ketentuan pengumpulan yang ditetapkan kedai.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

                                <InfoItem
                                    icon={Clock3}
                                    label="Waktu Pengumpulan"
                                >
                                    {formatTime(profile.collection_start_time)}
                                    {' – '}
                                    {formatTime(profile.collection_end_time)}
                                </InfoItem>

                                <InfoItem
                                    icon={Building2}
                                    label="Rata-rata Ampas per Hari"
                                >
                                    {profile.average_daily_kg
                                        ? `${formatQuantity(profile.average_daily_kg)} kg`
                                        : '-'}
                                </InfoItem>

                                <InfoItem
                                    icon={PackageCheck}
                                    label="Jenis Wadah"
                                >
                                    {profile.container_type || '-'}
                                </InfoItem>

                            </div>
                        </section>

                    </>
                )}

            </main>
        </div>
    )
}

export default SellerProfilePage
