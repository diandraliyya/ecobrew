import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    ArrowLeft,
    UserRound,
    Mail,
    Phone,
    MapPin,
    Leaf,
    CheckCircle2,
    AlertCircle,
    LoaderCircle,
    Shield,
} from 'lucide-react'
import { getBuyerProfile, updateBuyerProfile } from '../../../api/buyer'

const fieldClass = 'w-full min-w-0 rounded-lg border border-transparent bg-[#F3EBDD] px-3 py-3 text-sm text-[#361F1A] outline-none focus:border-[#795548] focus:ring-2 focus:ring-[#E7D8C8] disabled:opacity-70'

function getInitials(name) {
    return String(name || '').trim().split(/\s+/).filter(Boolean)
        .slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'B'
}

function FieldError({ errors, field }) {
    const message = errors[field]
    if (!message) return null
    return <p className="mt-1.5 text-xs text-red-700" role="alert">{Array.isArray(message) ? message[0] : message}</p>
}

function SectionTitle({ number, children }) {
    return (
        <h2 className="flex items-center gap-2 mb-6 text-lg sm:text-xl font-bold text-[#361F1A]">
            <span className="rounded-lg bg-[#F3EBDD] px-2 py-1 text-sm">{number}</span>
            {children}
        </h2>
    )
}

export default function BuyerEditProfilePage() {
    const navigate = useNavigate()
    const [profile, setProfile] = useState(null)
    const [form, setForm] = useState({ name: '', phone: '', address: '' })
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [loadError, setLoadError] = useState('')
    const [saveError, setSaveError] = useState('')
    const [errors, setErrors] = useState({})
    const [retry, setRetry] = useState(0)

    useEffect(() => {
        let cancelled = false

        async function loadProfile() {
            setLoading(true)
            setLoadError('')
            try {
                const response = await getBuyerProfile()
                if (cancelled) return
                if (!response?.success || !response.data) {
                    throw new Error('Respons profil tidak lengkap.')
                }
                const data = response.data
                setProfile(data)
                setForm({
                    name: data.name || '',
                    phone: data.phone || '',
                    address: data.address || '',
                })
            } catch (err) {
                if (!cancelled) {
                    const status = err.response?.status
                    setLoadError(status === 401
                        ? 'Sesi login berakhir. Silakan masuk kembali.'
                        : status === 403
                            ? 'Halaman ini hanya tersedia untuk Buyer aktif.'
                            : status >= 500
                                ? 'Server gagal memuat profil. Silakan coba lagi.'
                                : err.response?.data?.message || err.message || 'Gagal memuat profil.')
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }

        loadProfile()
        return () => { cancelled = true }
    }, [retry])

    function changeField(field, value) {
        setForm((previous) => ({ ...previous, [field]: value }))
        setErrors((previous) => ({ ...previous, [field]: undefined }))
        setSaveError('')
    }

    async function handleSubmit(event) {
        event.preventDefault()
        if (saving || !profile) return
        setErrors({})
        setSaveError('')

        const payload = {
            name: form.name.trim(),
            phone: form.phone.trim() || null,
            address: form.address.trim() || null,
        }
        if (!payload.name) {
            setErrors({ name: ['Nama lengkap wajib diisi.'] })
            return
        }

        setSaving(true)
        try {
            const response = await updateBuyerProfile(payload)
            if (!response?.success) {
                throw new Error(response?.message || 'Gagal menyimpan profil.')
            }
            // Halaman profil akan mengambil ulang data terbaru dari API.
            navigate('/buyer/profile', { replace: true })
        } catch (err) {
            const status = err.response?.status
            if (status === 422) {
                setErrors(err.response?.data?.errors || {})
                setSaveError('Periksa kembali informasi yang kamu masukkan.')
            } else {
                setSaveError(status === 401
                    ? 'Sesi login berakhir. Silakan masuk kembali.'
                    : status === 403
                        ? 'Kamu tidak memiliki akses untuk memperbarui profil ini.'
                        : status >= 500
                            ? 'Server gagal menyimpan profil. Silakan coba lagi.'
                            : err.response?.data?.message || err.message || 'Gagal menyimpan profil.')
            }
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 lg:px-10 py-8 sm:py-12 text-[#361F1A]">
            <Link to="/buyer/profile" className="inline-flex items-center gap-2 text-sm text-[#795548] hover:underline mb-6">
                <ArrowLeft size={17} aria-hidden="true" /> Kembali ke Profil Saya
            </Link>
            <header className="mb-7">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Edit Profil Saya</h1>
                <p className="mt-2 text-sm sm:text-base text-[#75635C]">Perbarui identitas dan informasi kontak Anda.</p>
            </header>

            {loading && (
                <div role="status" className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-[#795548]">
                    <LoaderCircle size={34} className="animate-spin" aria-hidden="true" />
                    <p className="text-sm">Memuat profil Buyer...</p>
                </div>
            )}
            {!loading && loadError && (
                <section role="alert" className="rounded-2xl border border-[#EBD7D2] bg-white p-8 text-center">
                    <AlertCircle size={30} className="mx-auto mb-3 text-red-700" aria-hidden="true" />
                    <h2 className="font-bold">Profil gagal dimuat</h2>
                    <p className="mt-2 text-sm text-[#75635C]">{loadError}</p>
                    <button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-5 rounded-xl bg-[#4E342E] text-white px-5 py-3 text-sm font-semibold cursor-pointer">Coba Lagi</button>
                </section>
            )}

            {!loading && !loadError && profile && (
                <form onSubmit={handleSubmit} aria-busy={saving} className="space-y-6">
                    <section className="rounded-2xl border border-[#F1E8DF] bg-white shadow-sm p-5 sm:p-7">
                        <SectionTitle number="01">Identitas Profil</SectionTitle>
                        <div className="rounded-xl bg-[#F3EBDD] p-4 sm:p-5 flex flex-wrap items-center gap-4 mb-6">
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#361F1A] text-white flex items-center justify-center text-2xl font-bold shrink-0" aria-hidden="true">
                                {getInitials(form.name)}
                            </div>
                            <div className="flex-1 min-w-[160px]">
                                <h3 className="font-semibold">Avatar Profil</h3>
                                <p className="mt-1 text-xs sm:text-sm text-[#75635C]">Inisial dibuat otomatis dari nama lengkap.</p>
                            </div>
                        </div>
                        <div className="space-y-5">
                            <div>
                                <div className="flex justify-between gap-2 mb-1.5">
                                    <label htmlFor="buyer-name" className="text-sm font-semibold">Nama Lengkap</label>
                                    <span className="text-xs text-[#795548]">*Wajib</span>
                                </div>
                                <div className="relative">
                                    <UserRound size={17} className="absolute left-3 top-3.5 text-[#795548]" aria-hidden="true" />
                                    <input id="buyer-name" autoComplete="name" type="text" value={form.name} onChange={(e) => changeField('name', e.target.value)} required maxLength={120} disabled={saving} aria-invalid={Boolean(errors.name)} className={`${fieldClass} pl-10`} />
                                </div>
                                <FieldError errors={errors} field="name" />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-1.5">Peran</label>
                                <div className="flex items-center gap-2 rounded-lg bg-[#F3EDE5] px-3 py-3 text-sm">
                                    <Leaf size={17} className="text-[#315B36] shrink-0" aria-hidden="true" />
                                    <span className="flex-1">Pemanfaat Sirkular (Buyer)</span>
                                    <span className="text-xs italic text-[#75635C]">Tidak dapat diubah</span>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-[#F1E8DF] bg-white shadow-sm p-5 sm:p-7">
                        <SectionTitle number="02">Informasi Kontak</SectionTitle>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div>
                                <div className="flex flex-wrap justify-between gap-1 mb-1.5">
                                    <label htmlFor="buyer-email" className="text-sm font-semibold">Email</label>
                                    <span className={`flex items-center gap-1 text-xs ${profile.email_verified ? 'text-[#315B36]' : 'text-[#75635C]'}`}>
                                        {profile.email_verified && <CheckCircle2 size={13} aria-hidden="true" />}
                                        {profile.email_verified ? 'Terverifikasi' : 'Belum terverifikasi'}
                                    </span>
                                </div>
                                <div className="relative">
                                    <Mail size={17} className="absolute left-3 top-3.5 text-[#795548]" aria-hidden="true" />
                                    <input id="buyer-email" type="email" value={profile.email || ''} readOnly className={`${fieldClass} pl-10 text-[#75635C]`} />
                                </div>
                                <p className="mt-1 text-xs text-[#75635C]">Email akun tidak dapat diubah dari halaman ini.</p>
                            </div>
                            <div>
                                <label htmlFor="buyer-phone" className="block mb-1.5 text-sm font-semibold">Nomor WA / Kontak</label>
                                <div className="relative">
                                    <Phone size={17} className="absolute left-3 top-3.5 text-[#795548]" aria-hidden="true" />
                                    <input id="buyer-phone" type="tel" autoComplete="tel" placeholder="Contoh: 081234567890" value={form.phone} onChange={(e) => changeField('phone', e.target.value)} maxLength={30} disabled={saving} aria-invalid={Boolean(errors.phone)} className={`${fieldClass} pl-10`} />
                                </div>
                                <FieldError errors={errors} field="phone" />
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="buyer-address" className="block mb-1.5 text-sm font-semibold">Alamat Penerimaan & Pengolahan</label>
                                <textarea id="buyer-address" autoComplete="street-address" rows={3} value={form.address} onChange={(e) => changeField('address', e.target.value)} maxLength={1000} disabled={saving} aria-invalid={Boolean(errors.address)} placeholder="Masukkan alamat lengkap" className={`${fieldClass} resize-y`} />
                                <FieldError errors={errors} field="address" />
                                <div className="flex items-start gap-2 mt-3 text-xs leading-relaxed text-[#75635C]">
                                    <MapPin size={16} className="shrink-0 text-[#795548]" aria-hidden="true" />
                                    <p>Perubahan alamat tidak otomatis mengubah koordinat GPS. Untuk memperbarui titik pencarian, gunakan Deteksi GPS di halaman <Link to="/buyer/recommendations" className="font-semibold underline">Rekomendasi</Link>.</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {saveError && (
                        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-2 text-sm text-red-700">
                            <AlertCircle size={18} className="shrink-0" aria-hidden="true" /> {saveError}
                        </div>
                    )}
                    <div className="rounded-2xl bg-[#F6EFE7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-2 text-xs text-[#75635C] leading-relaxed max-w-md">
                            <Shield size={20} className="shrink-0 text-[#315B36]" aria-hidden="true" />
                            <p><strong className="text-[#361F1A]">Informasi akun:</strong> Pastikan nama dan kontak yang kamu masukkan benar untuk memudahkan koordinasi pengambilan.</p>
                        </div>
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                            <button type="button" onClick={() => navigate('/buyer/profile')} disabled={saving} className="rounded-xl bg-[#F3EBDD] px-5 py-3 text-sm font-medium hover:bg-[#EADFD3] disabled:opacity-60 cursor-pointer">Batal</button>
                            <button type="submit" disabled={saving} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-[#361F1A] text-white px-5 py-3 text-sm font-semibold shadow-sm hover:bg-[#4E342E] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap">
                                {saving ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
                                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </div>
                </form>
            )}
        </div>
    )
}
