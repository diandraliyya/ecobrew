
import api from './client'

const BASE_URL = '/api/v1/buyer/conversations'

// 1. Mengambil daftar percakapan milik Buyer
export async function getBuyerConversations() {
    const response = await api.get(BASE_URL)

    return response.data.data
}

// 2. Memulai atau membuka percakapan dengan Seller
// berdasarkan listing yang dipilih
export async function startBuyerConversation(listingId) {
    const response = await api.post(BASE_URL, {
        listing_id: listingId,
    })

    return response.data.data
}

// 3. Mengambil riwayat pesan percakapan
export async function getBuyerMessages(conversationId, page = 1) {
    const response = await api.get(
        `${BASE_URL}/${conversationId}/messages`,
        {
            params: { page },
        }
    )

    return response.data
}

// 4. Mengirim pesan sebagai Buyer
export async function sendBuyerMessage(conversationId, body) {
    const response = await api.post(
        `${BASE_URL}/${conversationId}/messages`,
        {
            body: body.trim(),
        }
    )

    return response.data.data
}

// 5. Menandai pesan Seller sebagai sudah dibaca
export async function markBuyerMessagesRead(
    conversationId,
    throughMessageId
) {
    const response = await api.patch(
        `${BASE_URL}/${conversationId}/read`,
        {
            through_message_id: throughMessageId,
        }
    )

    return response.data.data
}
