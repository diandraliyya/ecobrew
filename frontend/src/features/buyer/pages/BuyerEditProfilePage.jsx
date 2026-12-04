import { useEffect, useRef, useState } from 'react'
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
    Camera,
    Pencil,
} from 'lucide-react'
import { getBuyerProfile, updateBuyerProfile, getBuyerProfilePhoto } from '../../../api/buyer'
import { useAuth } from '../../../context/AuthContext'
import BuyerEmailChangeModal from '../components/BuyerEmailChangeModal'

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
    const { syncBuyerProfile } = useAuth()
    const [profile, setProfile] = useState(null)
    const [form, setForm] = useState({ name: '', phone: '', address: '', bio: '' })
    const photoInputRef = useRef(null)
    const [selectedPhoto, setSelectedPhoto] = useState(null)
    const [photoSrc, setPhotoSrc] = useState('')
    const [photoLoading, setPhotoLoading] = useState(false)
    const [photoLoadError, setPhotoLoadError] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [loadError, setLoadError] = useState('')
    const [saveError, setSaveError] = useState('')
    const [errors, setErrors] = useState({})
    const [retry, setRetry] = useState(0)
    const [emailModalOpen, setEmailModalOpen] = useState(false)
    const [emailNotice, setEmailNotice] = useState('')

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
                    bio: data.bio || '',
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

    // Gunakan blob URL agar foto private tetap diakses melalui API yang terautentikasi.
    // URL lokal dibersihkan saat foto berubah atau halaman ditutup.
    useEffect(() => {
        let cancelled = false
        let objectUrl = null

        setPhotoSrc('')
        setPhotoLoadError('')
        setPhotoLoading(false)

        if (selectedPhoto) {
            objectUrl = URL.createObjectURL(selectedPhoto)
            setPhotoSrc(objectUrl)
        } else if (profile?.has_photo) {
            setPhotoLoading(true)
            getBuyerProfilePhoto()
                .then((blob) => {
                    if (cancelled) return
                    objectUrl = URL.createObjectURL(blob)
                    setPhotoSrc(objectUrl)
                })
                .catch(() => {
                    if (!cancelled) {
                        setPhotoLoadError('Foto tersimpan belum dapat dimuat. Kamu tetap bisa memilih foto baru.')
                    }
                })
                .finally(() => {
                    if (!cancelled) setPhotoLoading(false)
                })
        }

        return () => {
            cancelled = true
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [profile, selectedPhoto])

    function handlePhotoChange(event) {
        const file = event.target.files?.[0]
        // Memungkinkan file yang sama dipilih ulang.
        event.target.value = ''
        if (!file || saving) return

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
        const validType = allowedTypes.includes(file.type)
        const validSize = file.size > 0 && file.size <= 2 * 1024 * 1024

        setSaveError('')
        if (!validType || !validSize) {
            setErrors((previous) => ({
                ...previous,
                photo: [!validType
                    ? 'Gunakan foto JPG, PNG, atau WebP.'
                    : 'Foto harus berisi gambar dan berukuran maksimal 2 MB.'],
            }))
            return
        }

        setErrors((previous) => ({ ...previous, photo: undefined }))
        setSelectedPhoto(file)
    }

    function cancelPhotoSelection() {
        setSelectedPhoto(null)
        setErrors((previous) => ({ ...previous, photo: undefined }))
        setSaveError('')
    }

    function changeField(field, value) {
        setForm((previous) => ({ ...previous, [field]: value }))
        setErrors((previous) => ({ ...previous, [field]: undefined }))
        setSaveError('')
    }

    // Email disimpan melalui endpoint OTP tersendiri, bukan form profil.
    // Jangan reset form atau foto baru yang belum disimpan.
    function handleEmailChanged(updated) {
        setProfile((previous) => previous ? {
            ...previous,
            email: updated.email,
            email_verified: updated.email_verified === true,
        } : previous)
        setEmailModalOpen(false)
        setEmailNotice(updated.demo_mode
            ? 'Email akun dummy berhasil diubah untuk pengujian lokal. Email belum terverifikasi sungguhan.'
            : 'Email baru berhasil diverifikasi dan disimpan.')
    }

    async function handleSubmit(event) {
        event.preventDefault()
        if (saving || emailModalOpen || !profile) return
        setErrors({})
        setSaveError('')

        const payload = {
            name: form.name.trim(),
            phone: form.phone.trim() || null,
            address: form.address.trim() || null,
            bio: form.bio.trim() || null,
            ...(selectedPhoto ? { photo: selectedPhoto } : {}),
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
            // Sinkronkan nama dari respons backend setelah berhasil disimpan.
            if (typeof syncBuyerProfile === 'function') {
                syncBuyerProfile(response.data)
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
                        : status === 419
                            ? 'Sesi keamanan berakhir. Muat ulang halaman dan coba lagi.'
                            : status === 413
                                ? 'Ukuran unggahan terlalu besar. Pilih foto yang lebih kecil.'
                                : status === 502
                                    ? 'Foto profil gagal diunggah ke Storage. Silakan coba lagi.'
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
                <p className="mt-2 text-sm sm:text-base text-[#75635C]">Perbarui identitas, bio, dan informasi kontak Anda.</p>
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
                        <div className="rounded-xl bg-[#F3EBDD] p-4 sm:p-5 mb-6">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-[#361F1A] text-white flex items-center justify-center text-2xl font-bold shrink-0">
                                    {photoSrc ? (
                                        <img
                                            src={photoSrc}
                                            alt={selectedPhoto ? 'Preview foto profil baru' : 'Foto profil Buyer'}
                                            className="w-full h-full object-cover"
                                            onError={() => {
                                                setPhotoSrc('')
                                                setPhotoLoadError('Gambar tidak dapat ditampilkan. Silakan pilih foto lain.')
                                            }}
                                        />
                                    ) : photoLoading ? (
                                        <LoaderCircle size={24} className="animate-spin" aria-label="Memuat foto profil" />
                                    ) : (
                                        <span aria-hidden="true">{getInitials(form.name)}</span>
                                    )}
                                </div>
                                <div className="flex-1 min-w-[160px]">
                                    <h3 className="font-semibold">Foto Profil</h3>
                                    <p className="mt-1 text-xs sm:text-sm text-[#75635C]">JPG, PNG, atau WebP. Maksimal 2 MB.</p>
                                    {selectedPhoto && (
                                        <p className="mt-2 text-xs text-[#315B36] break-all">
                                            Foto baru: {selectedPhoto.name} — belum disimpan
                                        </p>
                                    )}
                                </div>
                                <input
                                    ref={photoInputRef}
                                    id="buyer-photo"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                                    onChange={handlePhotoChange}
                                    disabled={saving}
                                    className="hidden"
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => photoInputRef.current?.click()}
                                        disabled={saving}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#361F1A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#4E342E] disabled:opacity-60 cursor-pointer"
                                    >
                                        <Camera size={16} aria-hidden="true" /> Ubah Foto
                                    </button>
                                    {selectedPhoto && (
                                        <button
                                            type="button"
                                            onClick={cancelPhotoSelection}
                                            disabled={saving}
                                            className="px-3 py-2 text-xs text-[#795548] hover:underline disabled:opacity-60 cursor-pointer"
                                        >
                                            Batalkan Foto Baru
                                        </button>
                                    )}
                                </div>
                            </div>
                            <FieldError errors={errors} field="photo" />
                            {photoLoadError && (
                                <p role="status" className="mt-2 text-xs text-[#795548]">{photoLoadError}</p>
                            )}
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
                            <div>
                                <div className="flex justify-between gap-2 mb-1.5">
                                    <label htmlFor="buyer-bio" className="text-sm font-semibold">Bio</label>
                                    <span className="text-xs text-[#75635C]">{form.bio.length}/200 karakter</span>
                                </div>
                                <textarea
                                    id="buyer-bio"
                                    rows={3}
                                    value={form.bio}
                                    onChange={(e) => changeField('bio', e.target.value)}
                                    maxLength={200}
                                    disabled={saving}
                                    aria-invalid={Boolean(errors.bio)}
                                    placeholder="Ceritakan bagaimana Anda memanfaatkan ampas kopi..."
                                    className={`${fieldClass} resize-y`}
                                />
                                <FieldError errors={errors} field="bio" />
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
                                <button
                                    type="button"
                                    onClick={() => { setEmailNotice(''); setEmailModalOpen(true) }}
                                    disabled={saving}
                                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#795548] underline underline-offset-2 disabled:opacity-60"
                                >
                                    <Pencil size={14} aria-hidden="true" /> Ubah Email
                                </button>
                                <p className="mt-1 text-xs text-[#75635C]">Email baru harus diverifikasi. Perubahan email disimpan terpisah dari informasi profil lainnya.</p>
                                {emailNotice && (
                                    <p role="status" className="mt-2 rounded-lg bg-[#EFF8EF] p-3 text-xs leading-relaxed text-[#315B36]">{emailNotice}</p>
                                )}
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

            {emailModalOpen && profile && (
                <BuyerEmailChangeModal
                    currentEmail={profile.email}
                    onClose={() => setEmailModalOpen(false)}
                    onSuccess={handleEmailChanged}
                />
            )}
        </div>
    )
}
