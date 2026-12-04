import { useCallback, useEffect, useRef, useState } from 'react'
import {
    MessageCircle,
    Send,
    RefreshCw,
    UserRound,
    Store,
    Check,
    CheckCheck,
} from 'lucide-react'

import SellerNavbar from '../components/layout/SellerNavbar'
import { useAuth } from '../context/AuthContext'

import {
    getSellerConversations,
    getSellerMessages,
    sendSellerMessage,
    markSellerMessagesRead,
} from '../api/sellerChat'

// =====================================
// HELPER
// =====================================

function getInitials(name = 'Pembeli') {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0])
        .join('')
        .toUpperCase() || 'P'
}

function formatConversationTime(value) {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    const now = new Date()

    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    const yesterday = new Date()
    yesterday.setDate(now.getDate() - 1)

    if (date.toDateString() === yesterday.toDateString()) {
        return 'Kemarin'
    }

    return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
    })
}

function formatMessageTime(value) {
    if (!value) return ''

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return ''

    return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    }) + ' WIB'
}

function getErrorMessage(error, fallback) {
    return (
        error?.response?.data?.errors?.body?.[0] ||
        error?.response?.data?.message ||
        fallback
    )
}

// =====================================
// SELLER CHAT PAGE
// =====================================

function SellerChatPage() {
    const { user } = useAuth()

    const [conversations, setConversations] = useState([])
    const [activeConversationId, setActiveConversationId] = useState(null)

    const [messages, setMessages] = useState([])
    const [messageInput, setMessageInput] = useState('')

    const [loadingConversations, setLoadingConversations] = useState(true)
    const [loadingMessages, setLoadingMessages] = useState(false)
    const [sending, setSending] = useState(false)
    const [refreshing, setRefreshing] = useState(false)

    const [pageError, setPageError] = useState('')
    const [messageError, setMessageError] = useState('')

    const messageEndRef = useRef(null)

    const activeConversation = conversations.find(
        (conversation) =>
            Number(conversation.id) === Number(activeConversationId)
    )

    const conversationClosed =
        activeConversation?.status === 'closed'

    // =====================================
    // MENGAMBIL DAFTAR PERCAKAPAN
    // =====================================

    const loadConversations = useCallback(async (silent = false) => {
        if (!silent) {
            setLoadingConversations(true)
        }

        setPageError('')

        try {
            const data = await getSellerConversations()

            const items = Array.isArray(data) ? data : []

            setConversations(items)

            setActiveConversationId((current) => {
                if (
                    current &&
                    items.some(
                        (item) => Number(item.id) === Number(current)
                    )
                ) {
                    return current
                }

                return items[0]?.id ?? null
            })
        } catch (error) {
            setPageError(
                getErrorMessage(
                    error,
                    'Gagal mengambil daftar percakapan.'
                )
            )
        } finally {
            setLoadingConversations(false)
        }
    }, [])

    useEffect(() => {
        loadConversations()
    }, [loadConversations])

    // =====================================
    // MENGAMBIL RIWAYAT PESAN
    // =====================================

    useEffect(() => {
        if (!activeConversationId) {
            setMessages([])
            setLoadingMessages(false)
            return
        }

        let cancelled = false

        async function loadMessages() {
            setMessages([])
            setLoadingMessages(true)
            setMessageError('')

            try {
                const response = await getSellerMessages(
                    activeConversationId
                )

                if (cancelled) return

                const fetchedMessages =
                    response?.data?.messages || []

                setMessages(fetchedMessages)

                // Tandai pesan Pembeli sebagai sudah dibaca.
                try {
                    await markSellerMessagesRead(
                        activeConversationId
                    )

                    if (!cancelled) {
                        setConversations((current) =>
                            current.map((conversation) =>
                                Number(conversation.id) ===
                                Number(activeConversationId)
                                    ? {
                                        ...conversation,
                                        unread_count: 0,
                                    }
                                    : conversation
                            )
                        )
                    }
                } catch {
                    // Kegagalan status baca tidak menghapus
                    // riwayat pesan yang sudah berhasil dimuat.
                }
            } catch (error) {
                if (!cancelled) {
                    setMessageError(
                        getErrorMessage(
                            error,
                            'Gagal mengambil riwayat pesan.'
                        )
                    )
                }
            } finally {
                if (!cancelled) {
                    setLoadingMessages(false)
                }
            }
        }

        loadMessages()

        return () => {
            cancelled = true
        }
    }, [activeConversationId])

    // =====================================
    // AUTO SCROLL PESAN TERBARU
    // =====================================

    useEffect(() => {
        messageEndRef.current?.scrollIntoView({
            behavior: 'smooth',
        })
    }, [messages, activeConversationId])

    // =====================================
    // KIRIM PESAN
    // =====================================

    async function handleSendMessage(event) {
        event.preventDefault()

        const body = messageInput.trim()

        if (
            !body ||
            !activeConversationId ||
            sending ||
            conversationClosed
        ) {
            return
        }

        setSending(true)
        setMessageError('')

        try {
            const sentMessage = await sendSellerMessage(
                activeConversationId,
                body
            )

            setMessages((current) => [
                ...current,
                sentMessage,
            ])

            setMessageInput('')

            // Perbarui preview pesan terakhir.
            setConversations((current) =>
                current
                    .map((conversation) =>
                        Number(conversation.id) ===
                        Number(activeConversationId)
                            ? {
                                ...conversation,
                                last_message: sentMessage.body,
                                last_message_at: sentMessage.created_at,
                                messages_count:
                                    Number(conversation.messages_count || 0) + 1,
                                unread_count: 0,
                            }
                            : conversation
                    )
                    .sort(
                        (a, b) =>
                            new Date(b.last_message_at || 0) -
                            new Date(a.last_message_at || 0)
                    )
            )
        } catch (error) {
            setMessageError(
                getErrorMessage(
                    error,
                    'Pesan gagal dikirim. Silakan coba lagi.'
                )
            )
        } finally {
            setSending(false)
        }
    }

    // =====================================
    // REFRESH
    // =====================================

    async function handleRefresh() {
        setRefreshing(true)

        try {
            await loadConversations(true)
        } finally {
            setRefreshing(false)
        }
    }

    // =====================================
    // RENDER
    // =====================================

    return (
        <div className="min-h-screen bg-[#FFF8F2]">
            <SellerNavbar />

            <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:px-10">

                {/* PAGE HEADER */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="mb-2 text-sm text-[#A3988C]">
                            Penjual / Chat
                        </p>

                        <h1 className="text-3xl font-bold text-[#3B211C]">
                            Chat
                        </h1>

                        <p className="mt-1 text-sm text-[#968A80]">
                            Komunikasikan kebutuhan dan koordinasi
                            penjemputan ampas kopi dengan Pembeli.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="flex items-center gap-2 rounded-xl border border-[#E9DFD5] bg-white px-4 py-2.5 text-sm font-medium text-[#6A554B] transition hover:bg-[#F8F0E7] disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? 'animate-spin' : ''}
                        />
                        Perbarui
                    </button>
                </div>

                {pageError && (
                    <div
                        role="alert"
                        className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                    >
                        {pageError}
                    </div>
                )}

                {/* CHAT LAYOUT */}
                <section className="grid grid-cols-1 gap-4 lg:h-[680px] lg:grid-cols-[360px_minmax(0,1fr)]">

                    {/* =====================================
                        LEFT: CONVERSATION LIST
                    ====================================== */}

                    <aside className="flex h-[300px] flex-col overflow-hidden rounded-2xl border border-[#EFE6DE] bg-white shadow-sm lg:h-full">

                        <div className="border-b border-[#F0E9E2] px-5 py-4">
                            <div className="flex items-center justify-between">
                                <h2 className="font-bold text-[#3B211C]">
                                    Pesan Masuk
                                </h2>

                                <span className="rounded-full bg-[#F7EFE6] px-2.5 py-1 text-xs font-semibold text-[#725A4E]">
                                    {conversations.length} Percakapan
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto">

                            {loadingConversations ? (
                                <div className="p-6 text-center text-sm text-[#A3988C]">
                                    Memuat percakapan...
                                </div>
                            ) : conversations.length === 0 ? (
                                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#F7EFE6] text-[#8B7463]">
                                        <MessageCircle size={25} />
                                    </div>

                                    <p className="font-semibold text-[#4B352D]">
                                        Belum ada percakapan
                                    </p>

                                    <p className="mt-1 text-xs leading-5 text-[#A3988C]">
                                        Pesan dari Pembeli akan muncul
                                        di sini.
                                    </p>
                                </div>
                            ) : (
                                conversations.map((conversation) => {
                                    const isActive =
                                        Number(conversation.id) ===
                                        Number(activeConversationId)

                                    return (
                                        <button
                                            key={conversation.id}
                                            type="button"
                                            onClick={() =>
                                                setActiveConversationId(
                                                    conversation.id
                                                )
                                            }
                                            className={`flex w-full items-start gap-3 border-b border-[#F4EEE8] px-4 py-4 text-left transition hover:bg-[#FAF5EF] ${
                                                isActive
                                                    ? 'border-l-4 border-l-[#4E342E] bg-[#F8F0E7]'
                                                    : 'border-l-4 border-l-transparent'
                                            }`}
                                        >
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EDE0D2] font-semibold text-[#725747]">
                                                {getInitials(
                                                    conversation.buyer?.name
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="truncate font-semibold text-[#3B211C]">
                                                        {conversation.buyer?.name || 'Pembeli'}
                                                    </p>

                                                    <span className="shrink-0 text-[11px] text-[#9A8D82]">
                                                        {formatConversationTime(
                                                            conversation.last_message_at
                                                        )}
                                                    </span>
                                                </div>

                                                <p className="mt-1 truncate text-xs text-[#9A8D82]">
                                                    {conversation.listing?.title || 'Listing'}
                                                </p>

                                                <div className="mt-1 flex items-center justify-between gap-2">
                                                    <p className="truncate text-xs text-[#82766E]">
                                                        {conversation.last_message || 'Belum ada pesan'}
                                                    </p>

                                                    {Number(conversation.unread_count) > 0 && (
                                                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#4E342E] px-1.5 text-[10px] font-bold text-white">
                                                            {conversation.unread_count}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </button>
                                    )
                                })
                            )}
                        </div>
                    </aside>

                    {/* =====================================
                        RIGHT: CHAT WINDOW
                    ====================================== */}

                    <section className="flex h-[620px] min-w-0 flex-col overflow-hidden rounded-2xl border border-[#EFE6DE] bg-white shadow-sm lg:h-full">

                        {activeConversation ? (
                            <>
                                {/* CHAT HEADER */}

                                <div className="flex items-center gap-3 border-b border-[#F0E9E2] px-5 py-4">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EDE0D2] font-semibold text-[#725747]">
                                        {getInitials(
                                            activeConversation.buyer?.name
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h2 className="truncate font-bold text-[#3B211C]">
                                            {activeConversation.buyer?.name}
                                        </h2>

                                        <p className="truncate text-xs text-[#968A80]">
                                            {activeConversation.listing?.title}
                                        </p>
                                    </div>

                                    <span
                                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                                            conversationClosed
                                                ? 'bg-gray-100 text-gray-500'
                                                : 'bg-[#EDF4E9] text-[#657A5C]'
                                        }`}
                                    >
                                        {conversationClosed ? 'Ditutup' : 'Aktif'}
                                    </span>
                                </div>

                                {/* LISTING INFORMATION */}

                                <div className="mx-5 mt-4 flex items-center gap-3 rounded-xl border border-[#F0E4D8] bg-[#F8EFE5] p-4">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2DCD0] text-[#805B48]">
                                        <Store size={21} />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-xs text-[#9A8270]">
                                            Percakapan terkait listing
                                        </p>

                                        <p className="truncate text-sm font-semibold text-[#49332B]">
                                            {activeConversation.listing?.title}
                                        </p>
                                    </div>
                                </div>

                                {/* MESSAGE HISTORY */}

                                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">

                                    {loadingMessages ? (
                                        <div className="py-10 text-center text-sm text-[#A3988C]">
                                            Memuat riwayat pesan...
                                        </div>
                                    ) : messageError && messages.length === 0 ? (
                                        <div
                                            role="alert"
                                            className="py-10 text-center text-sm text-red-600"
                                        >
                                            {messageError}
                                        </div>
                                    ) : messages.length === 0 ? (
                                        <div className="flex h-full flex-col items-center justify-center text-center">
                                            <MessageCircle
                                                size={35}
                                                className="mb-3 text-[#C7B8A8]"
                                            />

                                            <p className="font-semibold text-[#59443A]">
                                                Belum ada pesan
                                            </p>

                                            <p className="mt-1 text-xs text-[#A3988C]">
                                                Mulai percakapan dengan Pembeli.
                                            </p>
                                        </div>
                                    ) : (
                                        messages.map((message) => {
                                            const isOwnMessage =
                                                String(message.sender?.id) ===
                                                String(user?.id)

                                            return (
                                                <div
                                                    key={message.id}
                                                    className={`flex items-end gap-2 ${
                                                        isOwnMessage
                                                            ? 'justify-end'
                                                            : 'justify-start'
                                                    }`}
                                                >
                                                    {!isOwnMessage && (
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EDE0D2] text-xs font-semibold text-[#725747]">
                                                            {getInitials(
                                                                message.sender?.name
                                                            )}
                                                        </div>
                                                    )}

                                                    <div
                                                        className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                                                            isOwnMessage
                                                                ? 'rounded-br-md bg-[#4E342E] text-white'
                                                                : 'rounded-bl-md bg-[#F8EFE5] text-[#3B211C]'
                                                        }`}
                                                    >
                                                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                                                            {message.body}
                                                        </p>

                                                        <div
                                                            className={`mt-2 flex items-center justify-end gap-1 text-[10px] ${
                                                                isOwnMessage
                                                                    ? 'text-[#E4D3CA]'
                                                                    : 'text-[#9A8D82]'
                                                            }`}
                                                        >
                                                            {formatMessageTime(
                                                                message.created_at
                                                            )}

                                                            {isOwnMessage && (
                                                                message.read_at
                                                                    ? <CheckCheck size={13} />
                                                                    : <Check size={13} />
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    )}

                                    <div ref={messageEndRef} />
                                </div>

                                {/* ERROR SENDING MESSAGE */}

                                {messageError && messages.length > 0 && (
                                    <p
                                        role="alert"
                                        className="px-5 pb-2 text-xs text-red-600"
                                    >
                                        {messageError}
                                    </p>
                                )}

                                {/* MESSAGE INPUT */}

                                <form
                                    onSubmit={handleSendMessage}
                                    className="flex items-center gap-3 border-t border-[#F0E9E2] p-4"
                                >
                                    <input
                                        type="text"
                                        value={messageInput}
                                        onChange={(event) =>
                                            setMessageInput(event.target.value)
                                        }
                                        maxLength={5000}
                                        disabled={conversationClosed || sending}
                                        placeholder={
                                            conversationClosed
                                                ? 'Percakapan sudah ditutup.'
                                                : 'Ketik pesan koordinasi penjemputan ampas kopi...'
                                        }
                                        className="min-w-0 flex-1 rounded-xl border border-transparent bg-[#F8EFE5] px-4 py-3 text-sm text-[#3B211C] outline-none transition placeholder:text-[#A3988C] focus:border-[#B69A84] disabled:cursor-not-allowed disabled:opacity-60"
                                    />

                                    <button
                                        type="submit"
                                        disabled={
                                            !messageInput.trim() ||
                                            sending ||
                                            conversationClosed
                                        }
                                        className="flex shrink-0 items-center gap-2 rounded-xl bg-[#4E342E] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3B2823] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <span>
                                            {sending ? 'Mengirim...' : 'Kirim'}
                                        </span>

                                        <Send size={16} />
                                    </button>
                                </form>
                            </>
                        ) : (
                            /* EMPTY CHAT WINDOW */

                            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#F7EFE6] text-[#927764]">
                                    <UserRound size={35} />
                                </div>

                                <h2 className="text-lg font-bold text-[#3B211C]">
                                    Pilih Percakapan
                                </h2>

                                <p className="mt-2 max-w-sm text-sm leading-6 text-[#A3988C]">
                                    Pilih salah satu percakapan di sebelah
                                    kiri untuk melihat riwayat pesan dan
                                    berkomunikasi dengan Pembeli.
                                </p>
                            </div>
                        )}
                    </section>
                </section>
            </main>

            {/* FOOTER */}

            <footer className="mt-10 border-t border-[#EFE6DE] bg-[#F9EFE2]">
                <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8 lg:px-10">
                    <div>
                        <p className="font-bold text-[#3B211C]">
                            EcoBrew
                        </p>

                        <p className="mt-1 text-xs text-[#82766E]">
                            Platform pengelolaan ampas kopi untuk
                            mendukung ekonomi sirkular.
                        </p>
                    </div>

                    <p className="text-xs text-[#82766E]">
                        © 2025 EcoBrew. Seluruh hak cipta dilindungi.
                    </p>
                </div>
            </footer>
        </div>
    )
}

export default SellerChatPage
