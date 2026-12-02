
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

        