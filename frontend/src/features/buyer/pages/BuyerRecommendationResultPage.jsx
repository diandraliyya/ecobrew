import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
    ArrowLeft, ArrowRight, CheckCircle2, Coffee, Droplet, Filter,
    Info, Leaf, MapPin, Package, SlidersHorizontal, Sparkles,
    Store, TriangleAlert, CalendarDays,
} from 'lucide-react'

const formatNumber = (value, digits = 2) => Number(value).toLocaleString('id-ID', { maximumFractionDigits: digits })
const purityLabel = { pure: 'Murni', mixed: 'Campuran', any: 'Semua' }
const moistureLabel = { wet: 'Basah', dry: 'Kering', any: 'Semua' }
const materialLabel = { paper_filter: 'Filter kertas', tissue: 'Tisu', plastic: 'Plastik', cup: 'Gelas', other: 'Lainnya' }
const weights = [ ['purity', 'Kemurnian', 30], ['moisture', 'Kelembapan', 25], ['freshness', 'Kesegaran', 20], ['distance', 'Jarak', 15], ['quantity', 'Volume', 10] ]
const reasonLabels = {
    WITHIN_RADIUS: 'Berada dalam radius pencarian.',
    WITHIN_AGE_LIMIT: 'Usia batch memenuhi batas kesegaran.',
    PURITY_MATCH: 'Karakter ampas cocok dengan kriteria kemurnian.',
    PURITY_MISMATCH: 'Karakter ampas kurang sesuai dengan kriteria kemurnian.',
    MOISTURE_MATCH: 'Kondisi kelembapan sesuai kebutuhan.',
    MOISTURE_MISMATCH: 'Kondisi kelembapan berbeda dari kebutuhan.',
    ENOUGH_QUANTITY: 'Stok batch mencukupi volume kebutuhan.',
    INSUFFICIENT_QUANTITY: 'Stok batch belum mencukupi volume kebutuhan.',
}
const formPath = '/buyer/recommendations'

function AdjustLink({ children = 'Sesuaikan Ulang Kriteria' }) {
    return <Link to={formPath} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#361F1A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#50362E]"><SlidersHorizontal size={16} />{children}</Link>
}

function ResultCard({ item, highest, profile, criteria }) {
    const [imageFailed, setImageFailed] = useState(false)
    const score = Number(item.score_percentage)
    const tone = score >= 90 ? 'bg-[#D4EED4] text-[#21472B]' : score >= 50 ? 'bg-[#FCE0D2] text-[#795548]' : 'bg-[#F1E5DF] text-[#795548]'
    const materials = Array.isArray(item.mixture_materials) ? item.mixture_materials : []
    const reasons = (Array.isArray(item.reason_codes) ? item.reason_codes : []).map(code => reasonLabels[code]).filter(Boolean)
    return (
        <article className="rounded-2xl border border-[#E8DED5] bg-white p-4 sm:p-6 shadow-sm">
            <div className="flex flex-col gap-5 md:flex-row">
                <div className="relative h-52 w-full shrink-0 overflow-hidden rounded-xl bg-[#F3E8DA] md:h-auto md:min-h-52 md:w-48 lg:w-52">
                    {item.primary_image_url && !imageFailed ? <img src={item.primary_image_url} alt={item.title} onError={() => setImageFailed(true)} className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 flex items-center justify-center text-[#A7897B]"><Coffee size={48} /></div>}
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-[#FFF8F2] px-2.5 py-1 text-xs font-semibold text-[#361F1A]"><MapPin size={13} />{formatNumber(item.distance_km, 3)} km</span>
                    <div className="absolute inset-x-2 bottom-2 rounded-md bg-[#361F1A]/80 px-2 py-1 text-center text-xs text-white">{item.seller_name}</div>
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${tone}`}><CheckCircle2 size={14} />{formatNumber(score)}% {item.match_label}</span>
                        {highest && <span className="rounded-full bg-[#F3E8DA] px-2.5 py-1 text-xs font-semibold">Skor Tertinggi</span>}
                        {!item.is_requestable && <span className="rounded-full bg-[#FDE9E3] px-2.5 py-1 text-xs text-[#A14336]">Stok tidak mencukupi</span>}
                    </div>
                    <div>
                        <h3 className="break-words text-lg font-bold text-[#361F1A] sm:text-xl">{item.title}</h3>
                        <p className="mt-1 flex items-center gap-2 text-sm text-[#795548]"><Store size={15} className="shrink-0" />{item.seller_name}</p>
                        <p className="mt-1 flex items-start gap-2 text-xs text-[#75635C]"><MapPin size={14} className="mt-0.5 shrink-0" />{item.pickup_address || 'Alamat belum tersedia'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E8DED5] bg-[#FCF6EF] p-3 text-center text-xs sm:grid-cols-4">
                        {[
                            ['Karakter', purityLabel[item.purity] || 'Tidak diketahui'],
                            ['Kondisi', moistureLabel[item.moisture_condition] || 'Tidak diketahui'],
                            ['Tersedia', `${formatNumber(item.available_kg)} kg`],
                            ['Usia batch', Number(item.age_days) === 0 ? 'Hari ini' : `${item.age_days} hari`],
                        ].map(([label, value]) => <div key={label}><p className="text-[#75635C]">{label}</p><p className="mt-1 font-semibold text-[#361F1A]">{value}</p></div>)}
                    </div>
                    {materials.length > 0 && <p className="text-xs text-[#75635C]">Bahan campuran: {materials.map(value => materialLabel[value] || value).join(', ')}</p>}
                    <p className="flex items-center gap-2 text-xs text-[#75635C]"><CalendarDays size={14} />Tanggal pengumpulan: {item.collected_on || 'Belum tersedia'}</p>
                    <div className="rounded-lg bg-[#F4EBDD] p-3">
                        <h4 className="flex items-center gap-1.5 text-xs font-bold text-[#21472B]"><Info size={15} />Alasan Rekomendasi</h4>
                        <p className="mt-1 text-sm leading-relaxed text-[#75635C]">{reasons.length ? reasons.join(' ') : 'Rincian alasan belum tersedia.'}</p>
                    </div>
                    <details className="rounded-lg border border-[#E8DED5] p-3 text-xs text-[#75635C]">
                        <summary className="cursor-pointer font-semibold text-[#361F1A]">Rincian perhitungan skor</summary>
                        <div className="mt-3 space-y-2">
                            {weights.map(([key, label, weight]) => {
                                const raw = item.score_breakdown?.[key]
                                if (raw == null || !Number.isFinite(Number(raw))) return null
                                const normalized = Math.max(0, Math.min(1, Number(raw)))
                                return <div key={key} className="grid grid-cols-[90px_1fr_80px] items-center gap-2"><span>{label}</span><div className="h-2 rounded-full bg-[#EADCD0]"><div className="h-full rounded-full bg-[#648B51]" style={{ width: `${normalized * 100}%` }} /></div><span className="text-right tabular-nums">{formatNumber(normalized * weight)} / {weight}</span></div>
                            })}
                            <p className="text-[11px]">Komponen ditampilkan dalam bentuk dibulatkan. Skor akhir mengikuti backend.</p>
                        </div>
                    </details>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEE5DE] pt-4 md:w-40 md:shrink-0 md:flex-col md:justify-center md:border-l md:border-t-0 md:pl-4 md:pt-0 md:text-center">
                    <div>
                        <p className="text-xs text-[#75635C]">Biaya Pengambilan</p>
                        <p className="text-xl font-bold text-[#21472B]">{item.contribution_scheme === 'free' ? 'Gratis' : `Rp ${formatNumber(item.price_per_kg, 0)}`}</p>
                        <p className="text-xs text-[#75635C]">{item.contribution_scheme === 'free' ? 'Donasi kedai' : 'per kg (harga listing saat ini)'}</p>
                    </div>
                    <Link
                        to={`/buyer/listings/${item.listing_id}`}
                        state={{
                            recommendedBatch: {
                                listing_id: item.listing_id,
                                listing_batch_id: item.listing_batch_id,
                                available_kg: item.available_kg,
                                collected_on: item.collected_on,
                                usage_profile_id: profile.id,
                                requested_quantity_kg: criteria.requested_quantity_kg,
                                // Snapshot hasil perhitungan backend untuk Detail Listing.
                                usage_profile_name: profile.name,
                                score_percentage: item.score_percentage,
                                match_label: item.match_label,
                                distance_km: item.distance_km,
                                radius_km: criteria.radius_km,
                                age_days: item.age_days,
                                reason_codes: item.reason_codes,
                                score_breakdown: item.score_breakdown,
                            },
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#361F1A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#50362E]"
                    >
                        Lihat Detail <ArrowRight size={15} />
                    </Link>
                </div>
            </div>
        </article>
    )
}

export default function BuyerRecommendationResultPage() {
    const { state } = useLocation()
    const result = state?.result
    const [sort, setSort] = useState('score')
    const [freeOnly, setFreeOnly] = useState(false)
    const [enoughOnly, setEnoughOnly] = useState(false)

    if (result?.success !== true || !Array.isArray(result.data) || !result.criteria) {
        return <main className="mx-auto max-w-5xl px-4 py-16 text-center"><Coffee className="mx-auto mb-4 text-[#795548]" size={40} /><h1 className="text-2xl font-bold text-[#361F1A]">Belum ada hasil rekomendasi</h1><p className="my-4 text-sm text-[#75635C]">Isi kriteria dan hitung rekomendasi terlebih dahulu.</p><AdjustLink>Isi Kriteria Rekomendasi</AdjustLink></main>
    }

    const criteria = result.criteria
    const profile = result.usage_profile || {}
    const original = result.data
    const highestScore = original.length ? Math.max(...original.map(item => Number(item.score_percentage))) : null
    const effectiveAge = result.meta?.max_age_days ?? criteria.max_age_days
    const visible = original.filter(item => (!freeOnly || item.contribution_scheme === 'free') && (!enoughOnly || item.is_requestable === true)).sort((a, b) => sort === 'distance' ? Number(a.distance_km) - Number(b.distance_km) || Number(b.score_percentage) - Number(a.score_percentage) : Number(b.score_percentage) - Number(a.score_percentage) || Number(a.distance_km) - Number(b.distance_km))
    const chips = [
        `Tujuan: ${profile.name || 'Tidak diketahui'}`,
        `Karakter: ${purityLabel[criteria.purity_preference] || criteria.purity_preference}`,
        `Kondisi: ${moistureLabel[criteria.moisture_preference] || criteria.moisture_preference}`,
        `Usia maks.: ${effectiveAge} hari`,
        `Radius: ${formatNumber(criteria.radius_km)} km`,
        `Kebutuhan: ${formatNumber(criteria.requested_quantity_kg)} kg`,
    ]

    return (
        <main className="min-h-screen bg-[#FFF8F2] px-4 py-10 sm:px-6 lg:py-14">
            <div className="mx-auto max-w-6xl space-y-6">
                <header>
                    <Link to={formPath} className="mb-4 inline-flex items-center gap-2 text-sm text-[#795548] hover:underline"><ArrowLeft size={16} />Kembali ke Kriteria</Link>
                    <h1 className="text-3xl font-bold tracking-tight text-[#361F1A] sm:text-4xl">Hasil Rekomendasi</h1>
                    <p className="mt-2 text-sm text-[#75635C]">Temukan listing ampas kopi yang sesuai dengan tujuan pemanfaatan dan lokasi penjemputanmu.</p>
                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#E8DED5] bg-[#F8F0E3] p-3 text-xs text-[#361F1A]">
                        <span className="inline-flex items-center gap-1 font-bold"><Filter size={14} />Parameter Aktif:</span>
                        {chips.map(chip => <span key={chip} className="rounded-full bg-[#EAE0D4] px-2.5 py-1">{chip}</span>)}
                    </div>
                </header>
                <section className="rounded-2xl border border-[#E8DED5] bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex items-center gap-3"><div className="rounded-lg bg-[#D4EED4] p-2.5 text-[#21472B]"><Leaf size={22} /></div><div><p className="text-[11px] font-bold text-[#21472B]">PANDUAN BAHAN BAKU</p><h2 className="font-bold text-[#361F1A]">{profile.name || 'Panduan pemanfaatan ampas kopi'}</h2></div></div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {[
                            [Leaf, 'Pemilahan', `Preferensi: ${purityLabel[criteria.purity_preference] || 'Semua'}. Periksa bahan campuran sebelum digunakan.`],
                            [Droplet, 'Kelembapan', `Preferensi: ${moistureLabel[criteria.moisture_preference] || 'Semua'}.`],
                            [CalendarDays, 'Kesegaran', `Batas usia efektif: ${effectiveAge} hari sejak batch dikumpulkan.`],
                            [TriangleAlert, 'Perhatian', 'Skor kecocokan bukan jaminan kualitas atau keamanan bahan.'],
                        ].map(([Icon, title, description]) => <div key={title} className="rounded-lg border border-[#E8DED5] bg-[#FCF6EF] p-3"><h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#361F1A]"><Icon size={15} />{title}</h3><p className="mt-1 text-xs leading-relaxed text-[#75635C]">{description}</p></div>)}
                    </div>
                    {profile.processing_tips && <p className="mt-4 rounded-lg bg-[#EAF3E7] p-3 text-sm text-[#315B36]"><strong>Tips pengolahan: </strong>{profile.processing_tips}</p>}
                </section>
                <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-xl font-bold text-[#361F1A]"><Sparkles size={22} />Daftar Rekomendasi Terpilih</h2><p className="text-xs text-[#75635C]">{visible.length} dari {original.length} kandidat batch</p></div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-[#E8DED5] bg-white p-3 text-sm text-[#361F1A]">
                        <label className="flex items-center gap-2">Urutkan <select value={sort} onChange={event => setSort(event.target.value)} className="rounded-md border border-[#E8DED5] bg-[#FFF8F2] px-3 py-2"><option value="score">Skor tertinggi</option><option value="distance">Jarak terdekat</option></select></label>
                        <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={freeOnly} onChange={event => setFreeOnly(event.target.checked)} className="accent-[#795548]" />Gratis saja</label>
                        <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={enoughOnly} onChange={event => setEnoughOnly(event.target.checked)} className="accent-[#795548]" />Stok mencukupi</label>
                    </div>
                    <p className="text-xs text-[#75635C]">Jarak adalah jarak garis lurus Haversine. Stok dan skor merupakan hasil pada saat pencarian; cek kembali sebelum mengajukan permintaan.</p>
                    {visible.length ? visible.map(item => <ResultCard key={`${item.listing_id}-${item.listing_batch_id}`} item={item} highest={Number(item.score_percentage) === highestScore} profile={profile} criteria={criteria} />) : <div className="rounded-2xl border border-[#E8DED5] bg-white px-5 py-12 text-center"><Package size={40} className="mx-auto mb-4 text-[#A7897B]" /><h3 className="text-xl font-bold text-[#361F1A]">{original.length ? 'Tidak ada kandidat sesuai filter hasil' : 'Belum ada ampas kopi yang sesuai'}</h3><p className="mx-auto mt-2 max-w-lg text-sm text-[#75635C]">{original.length ? 'Nonaktifkan filter hasil untuk melihat kandidat lainnya.' : 'Tidak ada batch yang lolos penyaringan. Periksa lokasi, radius, kesegaran, bahan campuran, dan stok.'}</p>{original.length > 0 && <button type="button" onClick={() => { setFreeOnly(false); setEnoughOnly(false) }} className="mt-4 text-sm font-semibold text-[#795548] underline">Reset filter hasil</button>}</div>}
                </section>
                <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E8DED5] bg-[#F4EBDD] p-5 sm:flex-row sm:items-center">
                    <div><h2 className="font-bold text-[#361F1A]">Belum menemukan ampas kopi yang pas?</h2><p className="mt-1 text-sm text-[#75635C]">Sesuaikan radius pencarian atau preferensi kebutuhanmu.</p></div><AdjustLink />
                </section>
            </div>
        </main>
    )
}
