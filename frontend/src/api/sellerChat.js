import api from './client'

const BASE_URL = '/api/v1/seller/conversations'

// 1. Mengambil daftar percakapan milik Penjual
export async function getSellerConversations() {
    const response = await api.get(BASE_URL)

    return response.data.data
}

// 2. Mengambil riwayat pesan percakapan
export async function getSellerMessages(conversationId, page = 1) {
    const response = await api.get(
        `${BASE_URL}/${conversationId}/messages`,
        {
            params: { page },
        }
    )

    return response.data
}

// 3. Mengirim pesan sebagai Penjual
export async function sendSellerMessage(conversationId, body) {
    const response = await api.post(
        `${BASE_URL}/${conversationId}/messages`,
        { body }
    )

    return response.data.data
}

// 4. Menandai pesan Pembeli sebagai sudah dibaca
export async function markSellerMessagesRead(conversationId) {
    const response = await api.patch(
        `${BASE_URL}/${conversationId}/read`
    )

    return response.data.data
}
