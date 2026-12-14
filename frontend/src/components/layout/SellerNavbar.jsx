
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import LogoutModal from '../../features/buyer/components/LogoutModal'

function SellerNavbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [error, setError] = useState('')

  // Membuka modal konfirmasi logout
  function openLogoutModal() {
    if (loggingOut) return

    setError('')
    setLogoutOpen(true)
  }

  // Membatalkan logout
  function closeLogoutModal() {
    if (loggingOut) return

    setLogoutOpen(false)
    setError('')
  }

  // Logout setelah pengguna memberikan konfirmasi
  async function handleLogout() {
    if (loggingOut) return

    setLoggingOut(true)
    setError('')

    try {
      await logout()

      setLogoutOpen(false)
      navigate('/login', { replace: true })
    } catch {
      setError('Gagal keluar. Silakan coba lagi.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <>
      <header className="border-b border-[#EFE6DE] bg-ecobrew-bg">
        <div className="mx-auto flex max-w-375-wrap items-center justify-between gap-4 px-4 py-4 sm:px-7 lg:px-10">

          {/* Logo */}
          <Link
            to="/seller/dashboard"
            className="flex shrink-0 items-center gap-2"
          >
            <img
              src="/images/ecobrew-logo.png"
              alt="Logo EcoBrew"
              className="h-9 w-9 object-contain"
            />
            <span className="text-xl font-bold text-ecobrew-primary">
              EcoBrew
            </span>
          </Link>

          {/* Menu navigasi seller */}
          <nav
            aria-label="Navigasi Penjual"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#F8F0E7] p-1 sm:order-2 sm:w-auto"
          >
            <NavLink
              to="/seller/dashboard"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-ecobrew-brown text-white'
                    : 'text-ecobrew-muted hover:bg-[#F1E5DA]'
                }`
              }
            >
              <span className="flex items-center gap-2">
                Dashboard
              </span>
            </NavLink>

            <NavLink
              to="/seller/listings"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-ecobrew-brown text-white'
                    : 'text-ecobrew-muted hover:bg-[#F1E5DA]'
                }`
              }
            >
              Listing Saya
            </NavLink>

            <NavLink
              to="/seller/orders"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-ecobrew-brown text-white'
                    : 'text-ecobrew-muted hover:bg-[#F1E5DA]'
                }`
              }
            >
              Pesanan
            </NavLink>

            <NavLink
              to="/seller/chat"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-ecobrew-brown text-white'
                    : 'text-ecobrew-muted hover:bg-[#F1E5DA]'
                }`
              }
            >
              Chat
            </NavLink>

            <NavLink
              to="/seller/profile"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-ecobrew-brown text-white'
                    : 'text-ecobrew-muted hover:bg-[#F1E5DA]'
                }`
              }
            >
              Profil
            </NavLink>
          </nav>

          {/* Akun dan Logout */}
          <div className="order-2 flex items-center gap-3 sm:order-3">
            <button
              type="button"
              onClick={openLogoutModal}
              disabled={loggingOut}
              aria-label="Keluar dari akun"
              title="Keluar"
              className="rounded-lg p-2 text-ecobrew-primary transition hover:bg-[#F1E5DA] disabled:opacity-50"
            >
              <LogOut size={20} />
            </button>

            <div className="hidden max-w-36 text-right lg:block">
              <p className="truncate text-xs font-semibold text-ecobrew-primary">
                {user?.name || 'Penjual EcoBrew'}
              </p>
              <p className="text-[10px] text-ecobrew-muted">
                Mitra Terverifikasi
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ecobrew-primary text-white">
              <UserRound size={18} />
            </div>
          </div>
        </div>
      </header>

      {/* Modal Konfirmasi Logout Seller */}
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

export default SellerNavbar
