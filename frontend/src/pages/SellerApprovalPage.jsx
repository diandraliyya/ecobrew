import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
    Clock3,
    CircleX,
    LogOut,
    ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function SellerApprovalPage() {
    const { user, loading, logout } = useAuth()
    const navigate = useNavigate()

    const [loggingOut, setLoggingOut] = useState(false)
    const [error, setError] = useState('')

    // Tunggu pemeriksaan session selesai
    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-ecobrew-bg">
                <p className="text-ecobrew-muted">
                    Memeriksa status akun...
                </p>
            </main>
        )
    }

    // Pengguna belum login
    if (!user) {
        return <Navigate to="/login" replace />
    }

    // Halaman ini khusus seller yang belum aktif
    if (user.role !== 'seller' ||
        !['pending_approval', 'rejected'].includes(user.account_status)) {
        return <Navigate to="/" replace />
    }

    const rejected = user.account_status === 'rejected'

    async function handleLogout() {
        setLoggingOut(true)
        setError('')

        try {
            await logout()
            navigate('/login', { replace: true })
        } catch {
            setError('Gagal keluar dari akun. Silakan coba lagi.')
        } finally {
            setLoggingOut(false)
        }
    }

    return (
        <main className="min-h-screen bg-ecobrew-bg">

            {/* Navbar - ukuran sama dengan halaman Login */}
            <header className="border-b border-[#F0E7DF] bg-[#FFF7EE]">
                <nav className="mx-auto flex h-20 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">

                    {/* Logo EcoBrew */}
                    <div className="flex items-center gap-3">
                        <img
                            src="/images/ecobrew-logo.png"
                            alt="Logo EcoBrew"
                            className="h-9 w-9 object-contain"
                        />

                        <span className="text-xl font-bold tracking-tight text-[#361F1A]">
                            EcoBrew
                        </span>
                    </div>

                    {/* Tombol Logout */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#F3E9E0] px-4 py-3 text-sm font-semibold text-[#361F1A] transition hover:bg-[#EADACE] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <LogOut size={18} />
                        {loggingOut ? 'Keluar...' : 'Keluar'}
                    </button>

                </nav>
            </header>

            {/* Konten utama */}
            <section className="mx-auto flex max-w-3xl flex-col items-center px-4 py-12 sm:px-6 sm:py-20">
                <div className="w-full rounded-3xl bg-white px-6 py-12 text-center shadow-[0_8px_30px_rgba(54,31,26,0.06)] sm:px-12 sm:py-16">

                    <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF3E8]">
                        {rejected ? (
                            <CircleX
                                size={40}
                                className="text-[#A34C42]"
                            />
                        ) : (
                            <Clock3
                                size={40}
                                className="text-ecobrew-brown"
                            />
                        )}
                    </div>

                    <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-ecobrew-muted">
                        Status Akun Penjual
                    </p>

                    <h1 className="text-2xl font-bold text-ecobrew-primary sm:text-3xl">
                        {rejected
                            ? 'Pendaftaran Belum Disetujui'
                            : 'Menunggu Persetujuan Admin'}
                    </h1>

                    <p className="mt-5 text-base leading-8 text-ecobrew-muted">
                        Halo, <strong>{user.name}</strong>!
                    </p>

                    <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-ecobrew-muted sm:text-base">
                        {rejected
                            ? 'Pendaftaran akun Penjual Anda belum disetujui. Silakan hubungi Admin EcoBrew untuk informasi lebih lanjut.'
                            : 'Registrasi akun Penjual Anda berhasil. Admin EcoBrew sedang memeriksa informasi usaha, titik koordinat lokasi, dan surat pernyataan bertanda tangan sebelum fitur Penjual dapat digunakan.'}
                    </p>

                    <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[#E8E3DF] bg-[#FFF8F2] p-5 text-left">
                        <div className="flex items-start gap-3">
                            <ShieldCheck
                                size={22}
                                className="mt-1 shrink-0 text-ecobrew-brown"
                            />

                            <div>
                                <h2 className="font-semibold text-ecobrew-primary">
                                    Informasi Akun
                                </h2>

                                <p className="mt-2 break-words text-sm text-ecobrew-muted">
                                    Email: {user.email}
                                </p>

                                <p className="mt-2 text-sm text-ecobrew-muted">
                                    Status: {rejected
                                        ? 'Belum disetujui'
                                        : 'Menunggu persetujuan'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <p className="mt-8 text-xs leading-6 text-ecobrew-muted">
                        Muat ulang halaman untuk memeriksa
                        apakah status akun sudah diperbarui.
                    </p>

                    {error && (
                        <p role="alert" className="mt-5 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                </div>
            </section>
        </main>
    )
}

export default SellerApprovalPage
