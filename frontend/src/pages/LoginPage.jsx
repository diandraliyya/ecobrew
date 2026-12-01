import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    CheckCircle2,
    Eye,
    EyeOff,
    Leaf,
    LockKeyhole,
    Mail,
    Quote,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const inputClass =
    'login-field w-full rounded-xl border border-transparent bg-[#FFF3E8] py-3.5 pl-12 pr-12 text-base text-[#361F1A] outline-none transition focus:border-[#A7897B] focus:ring-2 focus:ring-[#A7897B]/20'

function LoginPage() {
    const [form, setForm] = useState({ email: '', password: '' })
    const [showPassword, setShowPassword] = useState(false)
    const [remember, setRemember] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const { user, loading: authLoading, login } = useAuth()
    const navigate = useNavigate()

    useEffect(() => {
        if (authLoading || !user) return

        // Admin aktif diarahkan ke Dashboard Admin
        if (
            user.role === 'admin' &&
            user.account_status === 'active'
        ) {
            navigate('/admin', { replace: true })
            return
        }

        // Seller yang belum disetujui
        if (
            user.role === 'seller' &&
            ['pending_approval', 'rejected'].includes(
                user.account_status
            )
        ) {
            navigate('/seller/status', { replace: true })
            return
        }

        // Seller aktif diarahkan ke Dashboard Penjual
        if (
            user.role === 'seller' &&
            user.account_status === 'active'
        ) {
            navigate('/seller/dashboard', { replace: true })
            return
        }

        // Buyer aktif diarahkan ke Beranda Buyer
        if (
            user.role === 'buyer' &&
            user.account_status === 'active'
        ) {
            navigate('/buyer', { replace: true })
            return
        }

    }, [user, authLoading, navigate])

    function handleChange(event) {
        const { name, value } = event.target
        setForm((previous) => ({ ...previous, [name]: value }))
        setError('')
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setLoading(true)
        setError('')

        try {
            // Login melalui AuthContext
            await login({
                email: form.email,
                password: form.password,
            })
        } catch (err) {
            const status = err.response?.status

            if (status === 422) {
                setError(
                    err.response?.data?.errors?.email?.[0] ||
                    'Email atau kata sandi tidak sesuai.',
                )
            } else if (status === 419) {
                setError('Sesi kedaluwarsa. Silakan coba masuk kembali.')
            } else if (status === 429) {
                setError('Terlalu banyak percobaan login. Coba lagi nanti.')
            } else {
                setError('Login gagal. Pastikan server Laravel berjalan.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-[#FFF8F2] font-sans text-[#361F1A]">

            {/* Navbar */}
            <header className="border-b border-[#F0E7DF] bg-[#FFF7EE]">
                <nav className="mx-auto flex h-20 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">

                    <Link
                        to="/"
                        className="flex items-center gap-3"
                        aria-label="EcoBrew - Beranda"
                    >
                        <img
                            src="/images/ecobrew-logo.png"
                            alt="Logo EcoBrew"
                            className="h-9 w-9 object-contain"
                        />

                        <span className="text-xl font-bold tracking-tight">
                            EcoBrew
                        </span>
                    </Link>

                    <div className="flex items-center gap-4 text-sm font-semibold sm:gap-7">
                        <Link
                            to="/"
                            className="hover:text-[#7C5B4F]"
                        >
                            Kembali
                        </Link>

                        <Link
                            to="/register"
                            className="inline-flex items-center gap-2 rounded-lg bg-[#F3E9E0] px-4 py-3 transition hover:bg-[#EADACE]"
                        >
                            Daftar Akun <ArrowRight size={16} />
                        </Link>
                    </div>

                </nav>
            </header>

            {/* Konten Utama */}
            <main className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-14">

                <section className="mx-auto grid w-full max-w-[1280px] overflow-hidden rounded-[26px] bg-white shadow-[0_10px_22px_rgba(54,31,26,0.12)] lg:min-h-[790px] lg:grid-cols-2">

                    {/* Panel kiri: form login */}
                    <div className="flex min-w-0 flex-col px-6 py-10 sm:px-10 lg:px-[58px] lg:py-[72px]">

                        <div>
                            <h1 className="text-3xl font-bold tracking-tight sm:text-[34px]">
                                Masuk ke EcoBrew
                            </h1>

                            <p className="mt-2 text-sm leading-relaxed text-[#504442] sm:text-base">
                                Masuk untuk melanjutkan dan mengakses akun EcoBrew-mu.
                            </p>
                        </div>

                        {user ? (

                            <div className="mt-16 text-center lg:mt-24">

                                <CheckCircle2
                                    size={52}
                                    className="mx-auto text-green-700"
                                />

                                <h2 className="mt-5 text-2xl font-bold">
                                    Login Berhasil!
                                </h2>

                                <p className="mt-3 text-[#504442]">
                                    Selamat datang, {user.name}.
                                </p>

                                <p className="mt-2 text-sm leading-relaxed text-[#504442]">
                                    {user.account_status === 'pending_approval'
                                        ? 'Akun Penjual Anda masih menunggu persetujuan Admin.'
                                        : user.account_status === 'rejected'
                                            ? 'Pendaftaran Penjual Anda belum disetujui.'
                                            : `Anda masuk sebagai ${
                                                user.role === 'seller'
                                                    ? 'Penjual'
                                                    : user.role === 'admin'
                                                        ? 'Admin'
                                                        : 'Pembeli'
                                            }.`}
                                </p>

                                <p className="mt-4 text-xs text-[#7C7069]">
                                    Dashboard sesuai role akan dihubungkan pada tahap berikutnya.
                                </p>

                                <Link
                                    to="/"
                                    className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#50362F] px-6 py-3 font-semibold text-white hover:bg-[#361F1A]"
                                >
                                    Kembali ke Beranda <ArrowRight size={17} />
                                </Link>

                            </div>

                        ) : (

                            <form
                                onSubmit={handleSubmit}
                                className="mt-9 space-y-5"
                            >

                                {/* Email */}
                                <div>
                                    <label
                                        htmlFor="login-email"
                                        className="mb-2 block text-sm font-semibold"
                                    >
                                        Alamat Email
                                    </label>

                                    <div className="relative">

                                        <Mail
                                            size={19}
                                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#BDA8A0]"
                                        />

                                        <input
                                            id="login-email"
                                            name="email"
                                            type="email"
                                            value={form.email}
                                            onChange={handleChange}
                                            placeholder="nama@email.com"
                                            autoComplete="email"
                                            required
                                            className={inputClass}
                                        />

                                    </div>
                                </div>

                                {/* Password */}
                                <div>

                                    <div className="mb-2 flex items-center justify-between gap-3">

                                        <label
                                            htmlFor="login-password"
                                            className="text-sm font-semibold"
                                        >
                                            Kata Sandi
                                        </label>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setError(
                                                    'Fitur Lupa Password belum tersedia pada tahap ini.'
                                                )
                                            }
                                            className="text-xs text-[#8B6253] hover:underline"
                                        >
                                            Lupa Password?
                                        </button>

                                    </div>

                                    <div className="relative">

                                        <LockKeyhole
                                            size={19}
                                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#BDA8A0]"
                                        />

                                        <input
                                            id="login-password"
                                            name="password"
                                            type={showPassword ? 'text' : 'password'}
                                            value={form.password}
                                            onChange={handleChange}
                                            placeholder="Masukkan kata sandi"
                                            autoComplete="current-password"
                                            required
                                            className={inputClass}
                                        />

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(
                                                    (previous) => !previous
                                                )
                                            }
                                            aria-label={
                                                showPassword
                                                    ? 'Sembunyikan kata sandi'
                                                    : 'Tampilkan kata sandi'
                                            }
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8E7A72]"
                                        >
                                            {showPassword
                                                ? <EyeOff size={19} />
                                                : <Eye size={19} />
                                            }
                                        </button>

                                    </div>
                                </div>

                                {/* Ingat Saya */}
                                <label className="flex cursor-pointer items-center gap-3 text-sm text-[#5F5550]">

                                    <input
                                        type="checkbox"
                                        checked={remember}
                                        onChange={(event) =>
                                            setRemember(event.target.checked)
                                        }
                                        className="h-4 w-4 accent-[#50362F]"
                                    />

                                    Ingat saya

                                </label>

                                {/* Pesan Error */}
                                {error && (
                                    <p
                                        role="alert"
                                        className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
                                    >
                                        {error}
                                    </p>
                                )}

                                {/* Tombol Login */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#50362F] px-5 py-3.5 font-semibold text-white shadow-sm transition hover:bg-[#361F1A] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {loading
                                        ? 'Memproses Login...'
                                        : <>Masuk <ArrowRight size={18} /></>
                                    }
                                </button>

                            </form>

                        )}

                        {/* Link Register */}
                        {!user && (

                            <div className="mt-14 rounded-xl bg-[#FFF8F2] px-4 py-3 text-center text-sm text-[#675A54] lg:mt-auto">

                                Belum punya akun?{' '}

                                <Link
                                    to="/register"
                                    className="inline-flex items-center gap-1 font-semibold text-[#361F1A] hover:underline"
                                >
                                    Daftar Sekarang <ArrowUpRight size={15} />
                                </Link>

                            </div>

                        )}

                    </div>

                    {/* Panel kanan: storytelling */}
                    <aside className="hidden flex-col justify-between gap-12 bg-gradient-to-b from-[#F8EEE2] to-[#F3E2D5] px-[58px] py-[58px] lg:flex">

                        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#361F1A]">

                            <Leaf
                                size={15}
                                className="text-[#55765A]"
                            />

                            100% Sirkularitas Ampas

                        </div>

                        <img
                            src="/images/login-hero.png"
                            alt="Kopi, ampas kopi, dan media tanam jamur: dari ampas ke kehidupan baru"
                            className="w-full rounded-[20px] object-cover shadow-md"
                        />

                        <div className="rounded-2xl bg-white/90 p-6 shadow-sm">

                            <div className="flex items-start gap-3">

                                <Quote
                                    size={22}
                                    className="mt-1 shrink-0 text-[#8B6253]"
                                />

                                <p className="text-lg font-medium italic leading-relaxed text-[#4E342E]">
                                    “Setiap seduhan punya nilai keberlanjutan.
                                    Bergabung dalam pergerakan ekonomi sirkular
                                    ampas kopi Indonesia.”
                                </p>

                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pl-9 text-xs text-[#675A54]">

                                <span>
                                    EcoBrew Impact Community
                                </span>

                                <span className="inline-flex items-center gap-1 text-[#456348]">
                                    <BadgeCheck size={15} />
                                    Terverifikasi Lestari
                                </span>

                            </div>

                        </div>

                    </aside>

                </section>

            </main>

        </div>
    )
}

export default LoginPage