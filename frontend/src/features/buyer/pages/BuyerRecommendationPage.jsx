import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    Leaf, SlidersHorizontal, CheckCircle2, Circle, ArrowLeft,
    ArrowRight, Minus, Plus, Scale, LoaderCircle, AlertCircle,
} from 'lucide-react'
import BuyerLocationPicker from '../components/BuyerLocationPicker'
import { getBuyerUsageProfiles, getBuyerRecommendations } from '../../../api/buyer'

const ageOptions = [0, 1, 3, 7]
const ageLabels = ['Hari ini', '1 Hari', '3 Hari', '7 Hari']
const radiusOptions = [1, 5, 15, 25]
const weightColors = {
    green: 'bg-[#C5EAC7] text-[#315B36]',
    peach: 'bg-[#FFCDBA] text-[#945C49]',
    pink: 'bg-[#FFD6CE] text-[#89574F]',
    brown: 'bg-[#EADCD0] text-[#795548]',
}

function CriteriaSection({ letter, title, description, weight, color = 'brown', children }) {
    return (
        <section className="rounded-xl border border-[#E8DED5] bg-[#F8F0E3] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                    <span className={`w-6 h-6 flex items-center justify-center rounded-md text-xs font-bold ${weightColors[color]}`}>{letter}</span>
                    <h3 className="text-sm font-bold text-[#361F1A]">{title}</h3>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${weightColors[color]}`}>Bobot {weight}%</span>
            </div>
            <p className="text-xs text-[#75635C] leading-relaxed mb-3">{description}</p>
            {children}
        </section>
    )
}

function ChoiceButton({ title, description, selected, onClick }) {
    return (
        <button type="button" aria-pressed={selected} onClick={onClick}
            className={`relative w-full text-left rounded-lg border p-3 pr-9 transition-all cursor-pointer ${selected ? 'border-[#361F1A] bg-white ring-1 ring-[#361F1A]' : 'border-[#E4D6CA] hover:bg-white/60'}`}>
            <p className="text-sm font-semibold text-[#361F1A]">{title}</p>
            <p className="text-xs text-[#75635C] mt-1 leading-relaxed">{description}</p>
            <span className="absolute top-3 right-3">
                {selected ? <CheckCircle2 size={17} className="text-[#361F1A]" /> : <Circle size={17} className="text-[#CDBAAF]" />}
            </span>
        </button>
    )
}

export default function BuyerRecommendationPage() {
    const navigate = useNavigate()
    const [purity, setPurity] = useState('pure')
    const [moisture, setMoisture] = useState('wet')
    const [ageIndex, setAgeIndex] = useState(1)
    const [radiusIndex, setRadiusIndex] = useState(1)
    const [quantity, setQuantity] = useState(10)
    const [location, setLocation] = useState(null)
    const [usageProfiles, setUsageProfiles] = useState([])
    const [purpose, setPurpose] = useState('')
    const [usageLoading, setUsageLoading] = useState(true)
    const [usageError, setUsageError] = useState('')
    const [retry, setRetry] = useState(0)
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState('')

    const maxAgeDays = ageOptions[ageIndex]
    const radiusKm = radiusOptions[radiusIndex]
    const hasLocation = location !== null
        && Number.isFinite(location.latitude)
        && Number.isFinite(location.longitude)
        && Math.abs(location.latitude) <= 90
        && Math.abs(location.longitude) <= 180

    useEffect(() => {
        let cancelled = false
        async function fetchUsageProfiles() {
            setUsageLoading(true)
            setUsageError('')
            try {
                const response = await getBuyerUsageProfiles()
                if (!cancelled) setUsageProfiles(Array.isArray(response.data) ? response.data : [])
            } catch (err) {
                if (!cancelled) setUsageError(err.response?.data?.message || 'Gagal memuat tujuan penggunaan.')
            } finally {
                if (!cancelled) setUsageLoading(false)
            }
        }
        fetchUsageProfiles()
        return () => { cancelled = true }
    }, [retry])

    function changeQuantity(amount) {
        setQuantity(previous => Math.min(99999999.99, Math.max(0.01, Number((Number(previous || 0) + amount).toFixed(2)))))
    }

    // Kirim kriteria dan koordinat ke Laravel, bukan menghitung skor dummy.
    async function handleSubmit(event) {
        event.preventDefault()
        if (submitting) return
        setSubmitError('')

        if (!purpose || !usageProfiles.some(profile => profile.slug === purpose)) {
            setSubmitError('Pilih tujuan penggunaan terlebih dahulu.')
            return
        }
        if (!hasLocation) {
            setSubmitError('Tentukan lokasi menggunakan Deteksi GPS terlebih dahulu.')
            return
        }
        const requested = Number(quantity)
        if (!Number.isFinite(requested) || requested < 0.01 || requested > 99999999.99 || !/^\d+(\.\d{1,2})?$/.test(String(quantity))) {
            setSubmitError('Masukkan volume yang valid, minimal 0,01 kg dan maksimal dua angka desimal.')
            return
        }

        setSubmitting(true)
        try {
            const response = await getBuyerRecommendations({
                usage_profile_slug: purpose,
                purity_preference: purity,
                moisture_preference: moisture,
                max_age_days: maxAgeDays,
                requested_quantity_kg: String(quantity),
                radius_km: radiusKm,
                latitude: location.latitude,
                longitude: location.longitude,
            })
            if (response?.success !== true || !Array.isArray(response.data) || !response.criteria) {
                throw new Error('Format respons rekomendasi tidak sesuai.')
            }
            // Koordinat Buyer tidak perlu disalin ke riwayat navigasi.
            const publicCriteria = { ...response.criteria }
            delete publicCriteria.latitude
            delete publicCriteria.longitude

            navigate('/buyer/recommendations/results', {
                state: { result: { ...response, criteria: publicCriteria } },
            })
        } catch (err) {
            const validationErrors = err.response?.data?.errors
            const firstError = validationErrors ? Object.values(validationErrors).flat()[0] : null
            setSubmitError(firstError || (err.response?.status === 401
                ? 'Sesi login berakhir. Silakan login kembali.'
                : err.response?.status === 419
                    ? 'Sesi keamanan kedaluwarsa. Muat ulang halaman lalu coba lagi.'
                    : err.response?.data?.message || err.message || 'Gagal menghitung rekomendasi.'))
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen bg-[#FFF8F2] px-4 sm:px-6 py-12 sm:py-16">
            <section className="max-w-2xl mx-auto text-center mb-10">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FCE6DC] px-4 py-1.5 mb-4">
                    <Leaf size={14} className="text-[#21472B]" />
                    <span className="text-[11px] font-semibold tracking-wide text-[#795548]">ALGORITMA SIRKULAR ECOBREW</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#361F1A]">Temukan Ampas Kopi yang Sesuai Kebutuhanmu</h1>
                <p className="max-w-xl mx-auto mt-4 text-sm sm:text-base text-[#75635C] leading-relaxed">Masukkan spesifikasi kebutuhanmu dan biarkan sistem mencocokkannya secara presisi dengan ampas segar dari mitra kedai kopi terverifikasi.</p>
            </section>
            <form onSubmit={handleSubmit} className="max-w-[850px] mx-auto rounded-2xl bg-white border border-[#F1E8DF] shadow-sm p-5 sm:p-8 lg:p-10">
                <div className="flex items-center gap-3 pb-5 border-b border-[#EEE6DE] mb-6">
                    <div className="w-11 h-11 shrink-0 rounded-xl bg-[#C5EAC7] flex items-center justify-center text-[#21472B]"><SlidersHorizontal size={22} /></div>
                    <div>
                        <p className="text-[11px] font-bold tracking-wide text-[#21472B]">5 PARAMETER ALGORITMA REKOMENDASI</p>
                        <h2 className="text-base sm:text-xl font-bold text-[#361F1A]">Kriteria Input Rekomendasi Multi-Kriteria</h2>
                    </div>
                </div>
                <fieldset disabled={submitting} className="space-y-4 min-w-0 disabled:opacity-75">
                    <section className="rounded-xl border border-[#E8DED5] bg-[#F8F0E3] p-4 sm:p-5">
                        <label htmlFor="usage-purpose" className="text-sm font-bold text-[#361F1A]">Tujuan Penggunaan <span className="text-red-600">*</span></label>
                        <p className="mt-1 mb-3 text-xs text-[#75635C]">Pilih tujuan pemanfaatan ampas kopi sesuai kebutuhanmu.</p>
                        {usageLoading ? (
                            <div className="flex items-center gap-2 text-sm text-[#75635C]"><LoaderCircle size={17} className="animate-spin" />Memuat tujuan penggunaan...</div>
                        ) : usageError ? (
                            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                <div className="flex gap-2"><AlertCircle size={18} className="shrink-0" />{usageError}</div>
                                <button type="button" onClick={() => setRetry(previous => previous + 1)} className="mt-2 underline font-semibold">Coba lagi</button>
                            </div>
                        ) : (
                            <select id="usage-purpose" value={purpose} onChange={event => setPurpose(event.target.value)} required className="w-full rounded-lg border border-[#E4D6CA] bg-white px-4 py-3 text-sm text-[#361F1A] outline-none focus:border-[#795548]">
                                <option value="">{usageProfiles.length ? 'Pilih tujuan penggunaan' : 'Belum ada tujuan penggunaan'}</option>
                                {usageProfiles.map(profile => <option key={profile.id} value={profile.slug}>{profile.name}</option>)}
                            </select>
                        )}
                    </section>
                    <CriteriaSection letter="P" title="Pemilahan Kemurnian" description="Tingkat kebersihan ampas dari residu lain saat proses pembuangan di kedai." weight={30} color="green">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <ChoiceButton title="Murni" description="Tanpa residu sirup, susu, atau filter." selected={purity === 'pure'} onClick={() => setPurity('pure')} />
                            <ChoiceButton title="Campuran" description="Boleh tercampur residu organik atau kertas." selected={purity === 'mixed'} onClick={() => setPurity('mixed')} />
                        </div>
                    </CriteriaSection>
                    <CriteriaSection letter="K" title="Kondisi & Kadar Air" description="Kelembapan ampas untuk kebutuhan ekstraksi, jamur, atau pembuatan briket." weight={25} color="peach">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <ChoiceButton title="Basah (Wet Puck)" description="Segar langsung dari portafilter (lembap)." selected={moisture === 'wet'} onClick={() => setMoisture('wet')} />
                            <ChoiceButton title="Kering (Air-Dried)" description="Sudah diangin-anginkan atau dikeringkan." selected={moisture === 'dry'} onClick={() => setMoisture('dry')} />
                        </div>
                    </CriteriaSection>
                    <CriteriaSection letter="F" title="Kesegaran / Waktu Simpan" description="Batas usia ampas sejak tanggal pengumpulan batch." weight={20} color="pink">
                        <div className="flex justify-between items-center gap-3 mb-3">
                            <label htmlFor="freshness" className="text-xs text-[#75635C]">Usia maksimal</label>
                            <span className="bg-white rounded-lg border border-[#E8DED5] px-3 py-1.5 text-xs font-semibold">{maxAgeDays === 0 ? 'Hari ini' : `Maksimal ${maxAgeDays} hari`}</span>
                        </div>
                        <input id="freshness" type="range" min="0" max="3" step="1" value={ageIndex} onChange={event => setAgeIndex(Number(event.target.value))} aria-valuetext={ageLabels[ageIndex]} className="w-full accent-[#795548] cursor-pointer" />
                        <div className="flex justify-between gap-2 mt-2 text-[11px] text-[#75635C]">{ageLabels.map(label => <span key={label}>{label}</span>)}</div>
                    </CriteriaSection>
                    <CriteriaSection letter="J" title="Jarak Penjemputan Maksimal" description="Radius pencarian dari koordinat lokasi Buyer ke titik pengambilan Seller." weight={15}>
                        <div className="flex justify-between items-center gap-3 mb-3">
                            <label htmlFor="radius" className="text-xs text-[#75635C]">Radius penjemputan</label>
                            <span className="rounded-lg bg-white border border-[#E8DED5] px-3 py-1.5 text-xs font-semibold">Maks. {radiusKm} km</span>
                        </div>
                        <input id="radius" type="range" min="0" max="3" step="1" value={radiusIndex} onChange={event => setRadiusIndex(Number(event.target.value))} aria-valuetext={`${radiusKm} km`} className="w-full accent-[#795548] cursor-pointer" />
                        <div className="flex justify-between gap-2 mt-2 text-[11px] text-[#75635C]">{radiusOptions.map(radius => <span key={radius}>{radius} km</span>)}</div>
                        <p className="mt-3 text-[11px] text-[#86736A]">Jarak dihitung secara garis lurus, bukan jarak perjalanan kendaraan.</p>
                    </CriteriaSection>
                    <CriteriaSection letter="V" title="Volume Kebutuhan (kg)" description="Kuantitas ampas kopi yang dibutuhkan dari mitra kedai." weight={10}>
                        <div className="flex items-center gap-2">
                            <button type="button" aria-label="Kurangi jumlah" onClick={() => changeQuantity(-1)} className="h-12 w-10 shrink-0 rounded-xl bg-white border border-[#E8DED5] flex items-center justify-center hover:bg-[#EADCD0]"><Minus size={18} /></button>
                            <div className="flex-1 min-w-0 h-12 flex items-center gap-2 rounded-xl bg-white border border-[#E8DED5] px-3">
                                <Scale size={19} className="shrink-0 text-[#795548]" />
                                <input type="number" aria-label="Volume kebutuhan dalam kilogram" min="0.01" max="99999999.99" step="0.01" required value={quantity} onChange={event => setQuantity(event.target.value)} className="w-full min-w-0 text-center text-sm font-bold bg-transparent outline-none" />
                                <span className="text-xs font-semibold">KG</span>
                            </div>
                            <button type="button" aria-label="Tambah jumlah" onClick={() => changeQuantity(1)} className="h-12 w-10 shrink-0 rounded-xl bg-white border border-[#E8DED5] flex items-center justify-center hover:bg-[#EADCD0]"><Plus size={18} /></button>
                        </div>
                    </CriteriaSection>
                    <BuyerLocationPicker onLocationChange={setLocation} />
                </fieldset>
                <div role="status" className="mt-5 rounded-lg bg-[#F8F0E3] p-3 text-xs text-[#75635C]">
                    {hasLocation ? 'Koordinat lokasi sudah tersedia untuk perhitungan jarak.' : 'Tentukan lokasi terlebih dahulu menggunakan Deteksi GPS.'}
                </div>
                {submitError && <div role="alert" className="mt-4 flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18} className="shrink-0" />{submitError}</div>}
                <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-4 mt-7">
                    <Link to="/buyer" className="inline-flex items-center gap-2 text-sm font-medium text-[#75635C] hover:text-[#361F1A]"><ArrowLeft size={17} /> Kembali ke Beranda</Link>
                    <button type="submit" disabled={submitting || usageLoading || !!usageError || !purpose || !hasLocation} className="w-full sm:w-auto flex items-center justify-center gap-3 rounded-xl bg-[#361F1A] text-white px-7 py-3.5 text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed">
                        {submitting ? <><LoaderCircle size={18} className="animate-spin" /> Menghitung rekomendasi...</> : <>Hitung Rekomendasi Terpilih <ArrowRight size={18} /></>}
                    </button>
                </div>
            </form>
        </div>
    )
}
