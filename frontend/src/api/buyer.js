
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

// Mengambil profil dan statistik aktivitas Buyer
export const getBuyerProfile = () =>
    api.get('/api/v1/buyer/profile')
        .then((res) => res.data)

// Memperbarui informasi profil Buyer
export const updateBuyerProfile = (data) =>
    api.put('/api/v1/buyer/profile', data)
        .then((res) => res.data)
