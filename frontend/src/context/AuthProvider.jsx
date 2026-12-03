
import { useEffect, useState } from 'react'
import { AuthContext } from './AuthContext'
import api from '../services/api'

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Memeriksa session ketika aplikasi dibuka
  useEffect(() => {
    let active = true

    async function checkSession() {
      try {
        const response = await api.get('/api/v1/me')

        if (active) {
          setUser(response.data.data)
        }
      } catch {
        // Pengguna belum login atau session tidak tersedia
        if (active) {
          setUser(null)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    checkSession()

    return () => {
      active = false
    }
  }, [])

  // Login dengan Laravel Sanctum
  async function login(credentials) {
    await api.get('/sanctum/csrf-cookie')

    const response = await api.post(
      '/login',
      credentials
    )

    const loggedInUser = response.data.data

    setUser(loggedInUser)

    return loggedInUser
  }

  // Sinkronisasi nama Buyer setelah Edit Profil berhasil
  function syncBuyerProfile(updatedProfile) {
    setUser((previousUser) => {
      if (
        !previousUser ||
        previousUser.role !== 'buyer' ||
        !updatedProfile ||
        String(previousUser.id) !== String(updatedProfile.id) ||
        typeof updatedProfile.name !== 'string'
      ) {
        return previousUser
      }

      return {
        ...previousUser,
        name: updatedProfile.name,
      }
    })
  }

  // Logout dan menghapus session Laravel
  async function logout() {
    await api.post('/logout')

    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        syncBuyerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
