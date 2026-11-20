import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute({
  children,
  allowedRoles = [],
  allowedStatuses = [],
}) {
  const { user, loading } = useAuth()

  // Tunggu pemeriksaan session
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ecobrew-bg">
        <p className="text-ecobrew-muted">
          Memeriksa akses akun...
        </p>
      </main>
    )
  }

  // Belum login
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Pemeriksaan role dan status
  const roleAllowed =
    allowedRoles.length === 0 ||
    allowedRoles.includes(user.role)

  const statusAllowed =
    allowedStatuses.length === 0 ||
    allowedStatuses.includes(user.account_status)

  if (!roleAllowed || !statusAllowed) {
    // Penjual yang belum aktif hanya boleh ke status akun
    if (
      user.role === 'seller' &&
      ['pending_approval', 'rejected'].includes(
        user.account_status
      )
    ) {
      return <Navigate to="/seller/status" replace />
    }

    // Halaman tujuan role lain belum dibuat
    return <Navigate to="/" replace />
  }

  return children
}

export default ProtectedRoute
