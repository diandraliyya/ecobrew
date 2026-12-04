import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
    LogOut,
    UserRound,
    Menu,
    X,
    Home,
    Sparkles,
    ShoppingBag,
    MessageSquare,
} from 'lucide-react'

import { useAuth } from '../../../context/AuthContext'
import LogoutModal from './LogoutModal'
import { getBuyerProfile, getBuyerProfilePhoto } from '../../../api/buyer'

const navigation = [
    {
        label: 'Beranda',
        path: '/buyer',
        end: true,
        icon: Home,
    },
    {
        label: 'Rekomendasi',
        path: '/buyer/recommendations',
        icon: Sparkles,
    },
    {
        label: 'Pesanan',
        path: '/buyer/orders',
        icon: ShoppingBag,
    },
    {
        label: 'Chat',
        path: '/buyer/chat',
        icon: MessageSquare,
    },
    {
        label: 'Profil',
        path: '/buyer/profile',
        icon: UserRound,
    },
]

export default function BuyerNavbar() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const buyerId = user?.role === 'buyer' ? user.id : null
    const editingProfile = pathname === '/buyer/profile/edit'
    const [avatar, setAvatar] = useState(null)

    // Muat foto saat akun berubah dan setelah keluar dari Edit Profil.
    // Satu object URL dipakai untuk seluruh avatar desktop dan mobile.
    useEffect(() => {
        let cancelled = false
        let objectUrl = null

        setAvatar(null)

        async function loadAvatar() {
            try {
                const result = await getBuyerProfile()
                if (cancelled || !result?.data?.has_photo) return

                const blob = await getBuyerProfilePhoto()
                if (cancelled) return

                objectUrl = URL.createObjectURL(blob)
                setAvatar({ buyerId, src: objectUrl })
            } catch {
                // Jika foto belum tersedia, ikon akun tetap ditampilkan.
                if (!cancelled) setAvatar(null)
            }
        }

        if (buyerId != null) loadAvatar()

        return () => {
            cancelled = true
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [buyerId, editingProfile])

    const photoSrc = avatar?.buyerId === buyerId ? avatar?.src : null

    const renderAvatar = (iconSize) => photoSrc ? (
        <img
            src={photoSrc}
            alt=""
            className="w-full h-full object-cover rounded-full"
            onError={() => setAvatar(null)}
        />
    ) : (
        <UserRound size={iconSize} aria-hidden="true" />
    )

    const [menuOpen, setMenuOpen] = useState(false)
    const [logoutOpen, setLogoutOpen] = useState(false)
    const [loggingOut, setLoggingOut] = useState(false)
    const [error, setError] = useState('')

    // Membuka modal konfirmasi logout
    const openLogoutModal = () => {
        setError('')
        setMenuOpen(false)
        setLogoutOpen(true)
    }

    // Membatalkan logout
    const closeLogoutModal = () => {
        if (loggingOut) return

        setLogoutOpen(false)
        setError('')
    }

    // Logout setelah pengguna memberikan konfirmasi
    const handleLogout = async () => {
        if (loggingOut) return

        setLoggingOut(true)
        setError('')

        try {
            await logout()

            setLogoutOpen(false)
            setMenuOpen(false)

            navigate('/login', { replace: true })

        } catch {
            setError('Gagal keluar. Silakan coba lagi.')

        } finally {
            setLoggingOut(false)
        }
    }

    return (
        <>
            <header className="w-full bg-ecobrew-bg text-ecobrew-primary">

                <div className="max-w-[1560px] mx-auto px-4 lg:px-10 py-3 lg:py-4">

                    <div className="flex items-center justify-between gap-2">

                        {/* Logo EcoBrew */}
                        <Link
                            to="/buyer"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2 lg:gap-3 shrink-0"
                        >
                            <img
                                src="/images/ecobrew-logo.png"
                                alt="Logo EcoBrew"
                                className="w-8 h-8 lg:w-10 lg:h-10 object-contain"
                            />

                            <span className="text-lg lg:text-xl font-semibold">
                                EcoBrew
                            </span>
                        </Link>

                        {/* Navigasi Desktop */}
                        <nav className="hidden lg:flex items-center gap-1 p-1.5 bg-[#FAF0E3] rounded-2xl">

                            {navigation.map((item) => (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    end={item.end}
                                    className={({ isActive }) =>
                                        `px-4 xl:px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                                            isActive
                                                ? 'bg-ecobrew-brown text-white'
                                                : 'text-[#594843] hover:bg-[#EADFD3]'
                                        }`
                                    }
                                >
                                    {item.label}
                                </NavLink>
                            ))}

                        </nav>

                        {/* Akun Desktop */}
                        <div className="hidden lg:flex items-center gap-3">

                            {/* Logout Desktop */}
                            <button
                                type="button"
                                onClick={openLogoutModal}
                                disabled={loggingOut}
                                title="Keluar"
                                aria-label="Keluar"
                                className="p-2 rounded-lg hover:bg-[#EADFD3] transition-colors cursor-pointer disabled:opacity-50"
                            >
                                <LogOut size={22} />
                            </button>

                            {/* Profil Desktop */}
                            <Link
                                to="/buyer/profile"
                                className="flex items-center gap-3 bg-[#FAF0E3] rounded-full pl-4 pr-1.5 py-1.5"
                            >
                                <div className="text-right min-w-0">

                                    <p className="text-sm font-semibold max-w-30 truncate">
                                        {user?.name || 'Pembeli EcoBrew'}
                                    </p>

                                    <p className="text-xs text-[#75635C]">
                                        Pembeli
                                    </p>

                                </div>

                                <div className="w-10 h-10 rounded-full bg-ecobrew-primary text-white flex items-center justify-center shrink-0">
                                    {renderAvatar(20)}
                                </div>
                            </Link>

                        </div>

                        {/* Tombol Mobile */}
                        <div className="flex lg:hidden items-center gap-1.5 shrink-0">

                            {/* Logout Mobile */}
                            <button
                                type="button"
                                onClick={openLogoutModal}
                                disabled={loggingOut}
                                title="Keluar"
                                aria-label="Keluar"
                                className="w-9 h-9 flex items-center justify-center rounded-lg text-ecobrew-primary hover:bg-[#EADFD3] transition-colors cursor-pointer disabled:opacity-50"
                            >
                                <LogOut size={20} />
                            </button>

                            {/* Profil Mobile */}
                            <Link
                                to="/buyer/profile"
                                onClick={() => setMenuOpen(false)}
                                aria-label="Buka profil"
                                className="w-9 h-9 rounded-full bg-ecobrew-primary text-white flex items-center justify-center"
                            >
                                {renderAvatar(18)}
                            </Link>

                            {/* Hamburger Menu */}
                            <button
                                type="button"
                                onClick={() =>
                                    setMenuOpen((prev) => !prev)
                                }
                                aria-label={
                                    menuOpen
                                        ? 'Tutup menu'
                                        : 'Buka menu'
                                }
                                aria-expanded={menuOpen}
                                aria-controls="buyer-mobile-menu"
                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#FAF0E3] hover:bg-[#EADFD3] cursor-pointer transition-colors"
                            >
                                {menuOpen
                                    ? <X size={23} />
                                    : <Menu size={23} />
                                }
                            </button>

                        </div>

                    </div>

                    {/* Dropdown Menu Mobile */}
                    {menuOpen && (

                        <div
                            id="buyer-mobile-menu"
                            className="lg:hidden mt-4 bg-white border border-[#E8DED5] rounded-2xl p-3 shadow-sm"
                        >

                            {/* Informasi Akun */}
                            <div className="flex items-center gap-3 px-3 py-3 mb-2 bg-[#FAF0E3] rounded-xl">

                                <div className="w-10 h-10 rounded-full bg-ecobrew-primary text-white flex items-center justify-center shrink-0">
                                    {renderAvatar(20)}
                                </div>

                                <div className="min-w-0">

                                    <p className="text-sm font-semibold truncate">
                                        {user?.name || 'Pembeli EcoBrew'}
                                    </p>

                                    <p className="text-xs text-[#75635C]">
                                        Pembeli
                                    </p>

                                </div>

                            </div>

                            {/* Navigasi Mobile */}
                            <nav className="flex flex-col gap-1">

                                {navigation.map((item) => {
                                    const Icon = item.icon

                                    return (
                                        <NavLink
                                            key={item.path}
                                            to={item.path}
                                            end={item.end}
                                            onClick={() =>
                                                setMenuOpen(false)
                                            }
                                            className={({ isActive }) =>
                                                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                                                    isActive
                                                        ? 'bg-ecobrew-brown text-white'
                                                        : 'text-[#594843] hover:bg-[#FAF0E3]'
                                                }`
                                            }
                                        >
                                            <Icon size={18} />
                                            {item.label}
                                        </NavLink>
                                    )
                                })}

                            </nav>

                            {/* Logout dalam Hamburger Menu */}
                            <div className="border-t border-[#E8DED5] mt-3 pt-3">

                                <button
                                    type="button"
                                    onClick={openLogoutModal}
                                    disabled={loggingOut}
                                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-[#A14336] hover:bg-[#FFF0EA] cursor-pointer disabled:opacity-50"
                                >
                                    <LogOut size={18} />
                                    Keluar
                                </button>

                            </div>

                        </div>

                    )}

                </div>

            </header>

            {/* Modal Konfirmasi Logout */}
            <LogoutModal
                isOpen={logoutOpen}
                onClose={closeLogoutModal}
                onConfirm={handleLogout}
                loading={loggingOut}
                error={error}
            />

        </>
    )
}