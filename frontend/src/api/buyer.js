import api from './client'

// Mengambil daftar listing marketplace Buyer
export const getBuyerListings = (params = {}) =>
    api.get('/api/v1/listings', { params })
        .then((res) => res.data)

// Mengambil detail listing berdasarkan ID
export const getBuyerListingDetail = (id) =>
    api.get(`/api/v1/listings/${id}`)
        .then((res) => res.data)

// Mengajukan permintaan pengambilan ampas kopi
export const createBuyerOrder = (listingId, data) =>
    api.post(`/api/v1/listings/${listingId}/orders`, data)
        .then((res) => res.data)

// Mengambil pilihan tujuan penggunaan dari database
export const getBuyerUsageProfiles = () =>
    api.get('/api/v1/usage-profiles')
        .then((res) => res.data)

// Mengambil daftar pesanan Buyer
export const getBuyerOrders = (params = {}) =>
    api.get('/api/v1/orders', { params })
        .then((res) => res.data)

 // Membatalkan pesanan Buyer
export const cancelBuyerOrder = (orderId, cancellationReason = '') =>
    api.post(`/api/v1/orders/${orderId}/cancel`, {
        cancellation_reason: cancellationReason,
    }).then((res) => res.data)

// Mengambil koordinat lokasi Buyer yang tersimpan
export const getBuyerLocation = () =>
    api.get('/api/v1/buyer/location')
        .then((res) => res.data)

// Menyimpan koordinat lokasi Buyer dari GPS browser
export const updateBuyerLocation = (latitude, longitude) =>
    api.put('/api/v1/buyer/location', {
        latitude,
        longitude,
    }).then((res) => res.data)

// Menghitung rekomendasi berdasarkan kriteria Buyer
export const getBuyerRecommendations = (data) =>
    api.post('/api/v1/recommendations', data)
        .then((res) => res.data)

// Mengambil profil, statistik, dan riwayat Buyer
export const getBuyerProfile = () =>
    api.get('/api/v1/buyer/profile')
        .then((res) => res.data)

// Memperbarui informasi profil Buyer,
// termasuk bio dan foto profil opsional
export const updateBuyerProfile = (data) => {
    const formData = new FormData()

    formData.append('_method', 'PUT')

    formData.append('name', data.name ?? '')

    if (data.phone !== undefined) {
        formData.append('phone', data.phone ?? '')
    }

    if (data.address !== undefined) {
        formData.append('address', data.address ?? '')
    }

    if (data.bio !== undefined) {
        formData.append('bio', data.bio ?? '')
    }

    if (data.photo instanceof File) {
        formData.append('photo', data.photo)
    }

    return api.post('/api/v1/buyer/profile', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    }).then((res) => res.data)
}

// Mengambil foto profil privat Buyer melalui Laravel.
// Respons Base64 dikonversi kembali menjadi Blob,
// agar kompatibel dengan halaman Profil dan Edit Profil.
export const getBuyerProfilePhoto = async () => {
    const response = await api.get(
        '/api/v1/buyer/profile/photo',
        {
            params: {
                format: 'base64',
            },
            responseType: 'json',
        }
    )

    const result = response.data
    const photo = result?.data

    if (!result?.success || !photo?.base64) {
        throw new Error('Data foto profil tidak tersedia.')
    }

    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
    ]

    if (!allowedTypes.includes(photo.mime_type)) {
        throw new Error('Format foto profil tidak didukung.')
    }

    const binary = atob(photo.base64)
    const bytes = new Uint8Array(binary.length)

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
    }

    return new Blob([bytes], {
        type: photo.mime_type,
    })
}

// Mengajukan perubahan email Buyer
// dan meminta kode OTP ke alamat email baru
export const requestBuyerEmailChange = (data) =>
    api.post('/api/v1/buyer/profile/email/request', {
        new_email: data.new_email,
        current_password: data.current_password,
    }).then((res) => res.data)

// Memverifikasi OTP dan menyimpan email baru Buyer
export const verifyBuyerEmailChange = (data) =>
    api.post('/api/v1/buyer/profile/email/verify', {
        new_email: data.new_email,
        current_password: data.current_password,
        otp: String(data.otp ?? '').trim(),
    }).then((res) => res.data)
