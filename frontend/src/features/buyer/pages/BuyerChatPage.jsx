import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
    ArrowLeft, ArrowRight, Check, CheckCheck, Coffee, LoaderCircle,
    MessageSquare, RefreshCw, Search, Send, Store,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import {
    getBuyerConversations,
    getBuyerMessages,
    sendBuyerMessage,
    markBuyerMessagesRead,
} from '../../../api/buyerChat'

const POLL_MS = 10000
const sameId = (a, b) => String(a) === String(b)
const sellerName = (conversation) => conversation?.seller?.business_name || conversation?.seller?.name || 'Penjual'
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || 'P'
const dateOptions = { timeZone: 'Asia/Jakarta' }

function dayKey(value) {
    const date = new Date(value)
    return value && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('en-CA', dateOptions) : ''
}

function timeLabel(value) {
    const date = new Date(value)
    return value && !Number.isNaN(date.getTime())
        ? date.toLocaleTimeString('id-ID', { ...dateOptions, hour: '2-digit', minute: '2-digit' }) : ''
}

function conversationTime(value) {
    if (!dayKey(value)) return ''
    if (dayKey(value) === dayKey(new Date())) return timeLabel(value)
    return new Date(value).toLocaleDateString('id-ID', { ...dateOptions, day: 'numeric', month: 'short' })
}

function dateLabel(value) {
    if (!dayKey(value)) return ''
    const formatted = new Date(value).toLocaleDateString('id-ID', {
        ...dateOptions, day: 'numeric', month: 'long', year: 'numeric',
    })
    return dayKey(value) === dayKey(new Date()) ? `Hari ini • ${formatted}` : formatted
}

function errorMessage(error, fallback) {
    return error?.response?.data?.errors?.body?.[0] || error?.response?.data?.message || fallback
}

function mergeMessages(previous, incoming) {
    const byId = new Map(previous.map((message) => [String(message.id), message]))
    incoming.forEach((message) => byId.set(String(message.id), message))
    return [...byId.values()].sort((a, b) => Number(a.id) - Number(b.id))
}

function Avatar({ conversation, selected = false }) {
    return (
        <div className={`h-12 w-12 shrink-0 rounded-xl flex items-center justify-center font-bold ${selected ? 'bg-[#4B3029] text-white' : 'bg-[#E9DFD3] text-[#654B42]'}`}>
            {initials(sellerName(conversation))}
        </div>
    )
}

function ChatRoom({ conversation, buyerId, onBack, onChanged }) {
    const id = conversation.id
    const [room, setRoom] = useState(conversation)
    const [messages, setMessages] = useState([])
    const [draft, setDraft] = useState('')
    const [loading, setLoading] = useState(true)
    const [sending, setSending] = useState(false)
    const [loadingOlder, setLoadingOlder] = useState(false)
    const [page, setPage] = useState(1)
    const [lastPage, setLastPage] = useState(1)
    const hasOlder = page < lastPage
    const [loadError, setLoadError] = useState('')
    const [sendError, setSendError] = useState('')
    const [readError, setReadError] = useState('')
    const scrollRef = useRef(null)
    const alive = useRef(false)
    const fetching = useRef(false)
    const sendingRef = useRef(false)
    const olderRef = useRef(false)
    const readInFlight = useRef(false)
    const readThrough = useRef(0)
    const scrollMode = useRef(null)
    const latestMessages = useRef([])

    const markVisibleRead = useCallback(async () => {
        const panel = scrollRef.current
        // Jangan tandai pesan saat tab/ruang chat tidak terlihat.
        if (!panel || !panel.getClientRects().length || document.hidden || readInFlight.current) return
        if (panel.scrollHeight - panel.scrollTop - panel.clientHeight > 80) return
        const unread = latestMessages.current.filter((message) => !sameId(message.sender?.id, buyerId) && !message.read_at)
        const through = Math.max(0, ...unread.map((message) => Number(message.id)))
        if (!through || through <= readThrough.current) return
        readInFlight.current = true
        try {
            await markBuyerMessagesRead(id, through)
            if (!alive.current) return
            readThrough.current = through
            setReadError('')
            onChanged()
        } catch {
            if (alive.current) setReadError('Status dibaca belum berhasil diperbarui. Akan dicoba lagi.')
        } finally {
            readInFlight.current = false
        }
    }, [id, buyerId, onChanged])

    const refresh = useCallback(async () => {
        if (fetching.current || olderRef.current || document.hidden) return
        fetching.current = true
        try {
            const result = await getBuyerMessages(id, 1)
            if (!alive.current) return
            const incoming = result?.data?.messages
            if (!Array.isArray(incoming)) throw new Error('Respons pesan tidak sesuai.')
            if (result.data.conversation) setRoom(result.data.conversation)
            const panel = scrollRef.current
            const nearBottom = !panel || panel.scrollHeight - panel.scrollTop - panel.clientHeight < 100
            if (nearBottom) scrollMode.current = { type: 'bottom' }
            setMessages((previous) => mergeMessages(previous, incoming))
            setLastPage(Number(result.pagination?.last_page || 1))
            setLoadError('')
        } catch (error) {
            if (alive.current) setLoadError(errorMessage(error, 'Gagal mengambil pesan. Coba muat ulang.'))
        } finally {
            fetching.current = false
            if (alive.current) setLoading(false)
        }
    }, [id])

    useEffect(() => {
        alive.current = true
        refresh()
        const timer = window.setInterval(refresh, POLL_MS)
        const onVisible = () => { if (!document.hidden) refresh() }
        document.addEventListener('visibilitychange', onVisible)
        return () => {
            alive.current = false
            window.clearInterval(timer)
            document.removeEventListener('visibilitychange', onVisible)
        }
    }, [refresh])

    useEffect(() => {
        latestMessages.current = messages
        const panel = scrollRef.current
        const mode = scrollMode.current
        scrollMode.current = null
        if (panel && mode?.type === 'bottom') panel.scrollTop = panel.scrollHeight
        if (panel && mode?.type === 'older') panel.scrollTop = mode.top + panel.scrollHeight - mode.height
        markVisibleRead()
    }, [messages, loading, markVisibleRead])

    async function loadOlder() {
        if (olderRef.current || fetching.current || !hasOlder) return
        olderRef.current = true
        setLoadingOlder(true)
        try {
            const result = await getBuyerMessages(id, page + 1)
            if (!alive.current) return
            const incoming = result?.data?.messages
            if (!Array.isArray(incoming)) throw new Error('Respons pesan tidak sesuai.')
            const panel = scrollRef.current
            if (panel) scrollMode.current = { type: 'older', top: panel.scrollTop, height: panel.scrollHeight }
            setMessages((previous) => mergeMessages(previous, incoming))
            const current = Number(result.pagination?.current_page || page + 1)
            setPage(current)
            setLastPage(Number(result.pagination?.last_page || current))
            setLoadError('')
        } catch (error) {
            if (alive.current) setLoadError(errorMessage(error, 'Gagal memuat pesan lama.'))
        } finally {
            olderRef.current = false
            if (alive.current) setLoadingOlder(false)
        }
    }

    async function handleSend(event) {
        event.preventDefault()
        const body = draft.trim()
        if (!body || sendingRef.current || room.status === 'closed' || body.length > 5000) return
        sendingRef.current = true
        setSending(true)
        setSendError('')
        try {
            const sent = await sendBuyerMessage(id, body)
            if (!alive.current) return
            if (!sent?.id) throw new Error('Respons pesan tidak sesuai.')
            scrollMode.current = { type: 'bottom' }
            setMessages((previous) => mergeMessages(previous, [sent]))
            setDraft('')
            onChanged()
        } catch (error) {
            if (alive.current) setSendError(errorMessage(error, 'Pengiriman pesan gagal atau belum terkonfirmasi. Muat ulang sebelum mencoba lagi.'))
        } finally {
            sendingRef.current = false
            if (alive.current) setSending(false)
        }
    }

    const closed = room.status === 'closed'
    return (
        <section className="flex min-w-0 min-h-0 flex-col overflow-hidden rounded-2xl border border-[#E8DED5] bg-ecobrew-bg shadow-sm h-185 max-h-[82dvh]">
            <header className="flex items-center gap-3 bg-[#FAF0E3] px-4 py-4 sm:px-5 border-b border-[#E8DED5]">
                <button type="button" onClick={onBack} className="lg:hidden p-2 rounded-lg hover:bg-[#E9DFD3]" aria-label="Kembali ke daftar chat"><ArrowLeft size={20} /></button>
                <Avatar conversation={room} selected />
                <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-bold truncate">{sellerName(room)}</h2>
                    <p className="text-xs text-[#75635C]">{closed ? 'Percakapan ditutup' : 'Kedai mitra EcoBrew'}</p>
                </div>
                <button type="button" onClick={refresh} className="p-2 rounded-lg hover:bg-[#E9DFD3]" aria-label="Muat ulang pesan"><RefreshCw size={18} /></button>
            </header>
            <div className="px-4 py-3 border-b border-[#E8DED5] bg-[#FDF0EB]">
                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white border border-[#F0DCD3] p-3">
                    <div className="rounded-lg bg-[#FFD9CA] p-3 text-[#795548]"><Coffee size={21} /></div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#75635C]">Koordinasi listing</p>
                        <p className="text-sm font-bold wrap-break-word">{room.listing?.title || 'Listing ampas kopi'}</p>
                    </div>
                    {room.listing?.id && <Link to={`/buyer/listings/${room.listing.id}`} className="flex items-center gap-1 rounded-lg bg-ecobrew-primary px-3 py-2 text-xs font-semibold text-white">Detail Listing <ArrowRight size={14} /></Link>}
                    <Link to="/buyer/orders" className="text-xs font-semibold text-[#795548] underline">Pesanan Saya</Link>
                </div>
            </div>
            {loadError && <div role="alert" className="bg-[#FDEBE8] text-[#A14336] px-4 py-2 text-sm">{loadError} <button type="button" onClick={refresh} className="underline font-semibold">Coba lagi</button></div>}
            <div ref={scrollRef} onScroll={markVisibleRead} className="flex-1 overflow-y-auto min-h-0 px-4 py-4 sm:px-5 space-y-3">
                {loading ? <div className="flex h-full items-center justify-center gap-2 text-sm text-[#75635C]"><LoaderCircle className="animate-spin" size={20} /> Memuat pesan...</div> : <>
                    {hasOlder && <div className="text-center"><button type="button" onClick={loadOlder} disabled={loadingOlder} className="text-xs font-semibold text-[#795548] rounded-full border border-[#E8DED5] bg-white px-4 py-2 disabled:opacity-60">{loadingOlder ? 'Memuat...' : 'Muat pesan sebelumnya'}</button></div>}
                    {!messages.length && !loadError && <div className="flex h-full flex-col items-center justify-center text-center text-[#75635C] gap-2"><MessageSquare size={32} /><p className="font-semibold">Belum ada pesan</p><p className="text-sm">Mulai koordinasi dengan pihak kedai.</p></div>}
                    {messages.map((message, index) => {
                        const mine = sameId(message.sender?.id, buyerId)
                        const newDay = index === 0 || dayKey(messages[index - 1].created_at) !== dayKey(message.created_at)
                        return <div key={message.id}>
                            {newDay && <div className="flex justify-center my-3"><span className="bg-[#EFE5D9] text-[#75635C] rounded-full px-4 py-1 text-[11px]">{dateLabel(message.created_at)}</span></div>}
                            <div className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                                {!mine && <div className="flex items-center gap-2 mb-1 text-xs font-semibold"><span>{message.sender?.name || sellerName(room)}</span><span className="rounded bg-[#DDEFD9] px-2 py-0.5 text-[#315D36]">Kedai Mitra</span></div>}
                                <div className={`max-w-[88%] sm:max-w-[77%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap wrap-break-word shadow-sm ${mine ? 'bg-[#4B3029] text-white' : 'bg-white border border-[#EDE5DE] text-ecobrew-primary'}`}>{message.body}</div>
                                <div className="flex items-center gap-1 mt-1 text-[11px] text-[#86736A]">
                                    {timeLabel(message.created_at)} WIB
                                    {mine && (message.read_at ? <CheckCheck size={14} className="text-[#397B4D]" aria-label="Dibaca" /> : <Check size={14} aria-label="Terkirim" />)}
                                </div>
                            </div>
                        </div>
                    })}
                </>}
            </div>
            <footer className="bg-[#FAF0E3] border-t border-[#E8DED5] p-3 sm:p-4">
                {readError && <p role="status" className="text-xs text-[#795548] mb-2">{readError}</p>}
                {sendError && <p role="alert" className="text-xs text-[#A14336] mb-2">{sendError}</p>}
                {closed ? <p className="text-center text-sm text-[#75635C] py-2">Percakapan sudah ditutup. Riwayat pesan tetap tersedia.</p> : <form onSubmit={handleSend} className="flex gap-2 items-end">
                    <textarea rows={1} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={5000} disabled={sending} aria-label="Pesan" placeholder="Tulis pesan koordinasi dengan pihak kedai..." className="flex-1 min-w-0 min-h-11 max-h-32 resize-y rounded-xl border border-[#E8DED5] bg-white px-3 py-3 text-sm outline-none focus:border-[#795548]" />
                    <button type="submit" disabled={sending || !draft.trim()} className="flex items-center gap-2 rounded-xl bg-[#4B3029] text-white font-semibold text-sm px-4 py-3 disabled:opacity-50 disabled:cursor-not-allowed">{sending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />} Kirim</button>
                </form>}
            </footer>
        </section>
    )
}

export default function BuyerChatPage() {
    const { user } = useAuth()
    const [searchParams, setSearchParams] = useSearchParams()
    const selectedId = searchParams.get('conversation')
    const [conversations, setConversations] = useState([])
    const [query, setQuery] = useState('')
    const [unreadOnly, setUnreadOnly] = useState(false)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const alive = useRef(false)
    const fetching = useRef(false)

    const refresh = useCallback(async () => {
        if (fetching.current || document.hidden) return
        fetching.current = true
        try {
            const data = await getBuyerConversations()
            if (!alive.current) return
            if (!Array.isArray(data)) throw new Error('Respons percakapan tidak sesuai.')
            setConversations(data)
            setError('')
        } catch (err) {
            if (alive.current) setError(errorMessage(err, 'Gagal mengambil daftar percakapan.'))
        } finally {
            fetching.current = false
            if (alive.current) setLoading(false)
        }
    }, [])

    useEffect(() => {
        alive.current = true
        refresh()
        const timer = window.setInterval(refresh, POLL_MS)
        const onVisible = () => { if (!document.hidden) refresh() }
        document.addEventListener('visibilitychange', onVisible)
        return () => {
            alive.current = false
            window.clearInterval(timer)
            document.removeEventListener('visibilitychange', onVisible)
        }
    }, [refresh])

    function selectConversation(id) {
        const next = new URLSearchParams(searchParams)
        if (id) next.set('conversation', String(id))
        else next.delete('conversation')
        setSearchParams(next)
    }

    const active = conversations.find((item) => sameId(item.id, selectedId))
    const unread = conversations.filter((item) => Number(item.unread_count) > 0).length
    const term = query.trim().toLocaleLowerCase('id-ID')
    const filtered = conversations.filter((item) => (!unreadOnly || Number(item.unread_count) > 0) && [sellerName(item), item.listing?.title, item.last_message].some((value) => String(value || '').toLocaleLowerCase('id-ID').includes(term)))

    return (
        <div className="max-w-[1560px] mx-auto px-5 md:px-10 py-8 sm:py-12 lg:py-16">
            <div className="grid lg:grid-cols-[minmax(260px,1fr)_minmax(0,2.05fr)] gap-5">
                <aside className={`${active ? 'hidden lg:flex' : 'flex'} flex-col min-w-0 h-185 max-h-[82dvh] rounded-2xl border border-[#E8DED5] bg-white overflow-hidden shadow-sm`}>
                    <div className="bg-[#FAF0E3] border-b border-[#E8DED5] p-4">
                        <div className="flex items-center justify-between gap-2 mb-4">
                            <h1 className="flex items-center gap-2 font-bold text-lg"><MessageSquare size={20} /> Pesan & Koordinasi</h1>
                            <button type="button" onClick={refresh} aria-label="Muat ulang percakapan" className="p-2 rounded-lg hover:bg-[#E9DFD3]"><RefreshCw size={17} /></button>
                        </div>
                        <div className="flex items-center gap-2 bg-white rounded-lg border border-[#E8DED5] px-3 py-2">
                            <Search size={17} className="text-[#86736A] shrink-0" />
                            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari percakapan kedai..." aria-label="Cari percakapan" className="w-full min-w-0 text-sm outline-none" />
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3 text-xs">
                            <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)} className={`px-3 py-1.5 rounded-full font-medium ${!unreadOnly ? 'bg-[#4B3029] text-white' : 'bg-[#F1E7DA] text-[#654B42]'}`}>Semua ({conversations.length})</button>
                            <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)} className={`px-3 py-1.5 rounded-full font-medium ${unreadOnly ? 'bg-[#4B3029] text-white' : 'bg-[#F1E7DA] text-[#654B42]'}`}>Belum Dibaca ({unread})</button>
                        </div>
                    </div>
                    {error && <p role="alert" className="p-3 bg-[#FDEBE8] text-sm text-[#A14336]">{error} <button type="button" className="underline" onClick={refresh}>Coba lagi</button></p>}
                    <div className="flex-1 min-h-0 overflow-y-auto">
                        {loading ? <p className="flex items-center justify-center gap-2 py-10 text-sm text-[#75635C]"><LoaderCircle size={19} className="animate-spin" /> Memuat percakapan...</p> : filtered.length ? filtered.map((item) => {
                            const selected = sameId(item.id, selectedId)
                            return <button type="button" key={item.id} onClick={() => selectConversation(item.id)} aria-current={selected ? 'true' : undefined} className={`flex items-center gap-3 w-full text-left px-3 py-4 border-b border-[#F2EAE2] border-l-4 ${selected ? 'border-l-[#4B3029] bg-[#FDF0EB]' : 'border-l-transparent hover:bg-ecobrew-bg'}`}>
                                <Avatar conversation={item} selected={selected} />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2"><p className="font-bold text-sm truncate">{sellerName(item)}</p><span className="text-[10px] text-[#86736A] shrink-0">{conversationTime(item.last_message_at)}</span></div>
                                    <p className="text-xs truncate text-[#795548] mt-0.5">{item.listing?.title || 'Listing ampas kopi'}</p>
                                    <div className="flex items-center gap-2"><p className={`text-sm flex-1 truncate ${Number(item.unread_count) ? 'font-semibold text-ecobrew-primary' : 'text-[#86736A]'}`}>{item.last_message || 'Belum ada pesan'}</p>{Number(item.unread_count) > 0 && <span className="bg-[#4B3029] text-white text-[10px] px-2 py-0.5 rounded-full">{item.unread_count}</span>}</div>
                                </div>
                            </button>
                        }) : !error && <div className="p-6 text-center text-[#75635C]"><MessageSquare size={28} className="mx-auto mb-3" /><p className="text-sm font-semibold">{conversations.length ? 'Tidak ada percakapan yang cocok' : 'Belum ada percakapan'}</p>{!conversations.length && <Link to="/buyer" className="inline-block mt-3 text-sm font-semibold underline">Jelajahi listing</Link>}</div>}
                    </div>
                </aside>
                {active ? <ChatRoom key={active.id} conversation={active} buyerId={user?.id} onBack={() => selectConversation(null)} onChanged={refresh} /> : <section className="hidden lg:flex min-w-0 h-185 max-h-[82dvh] items-center justify-center flex-col rounded-2xl border border-[#E8DED5] bg-[#FAF0E3] p-6 text-center text-[#75635C] gap-3">
                    <Store size={40} className="text-[#795548]" />
                    <h2 className="font-bold text-ecobrew-primary text-lg">{selectedId && !loading ? 'Percakapan belum tersedia' : 'Pilih percakapan'}</h2>
                    <p className="text-sm">Pilih kedai pada daftar untuk melihat pesan dan melakukan koordinasi.</p>
                </section>}
            </div>
        </div>
    )
}
