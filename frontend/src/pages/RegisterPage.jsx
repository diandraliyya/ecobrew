import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import AuthNavbar from '../components/layout/AuthNavbar'
import {
    ArrowRight,
    Check,
    CheckCircle2,
    Download,
    Eye,
    EyeOff,
    FileText,
    HandHeart,
    LocateFixed,
    MapPin,
    Store,
    UploadCloud,
    X,
} from 'lucide-react'

const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024
const TEMPLATE_PATH = '/documents/surat-pernyataan-keaslian-usaha-ecobrew.pdf'

const accountFields = [
    {
        name: 'name',
        label: 'Nama Lengkap',
        type: 'text',
        required: true,
        autoComplete: 'name',
        full: true,
        placeholder: 'Contoh: Budi Santoso',
        sellerPlaceholder: 'Contoh: Siti Rahma',
    },
    {
        name: 'email',
        label: 'Alamat Email',
        type: 'email',
        required: true,
        autoComplete: 'email',
        full: true,
        placeholder: 'Contoh: budi@pertanianorganik.id',
        sellerPlaceholder: 'Contoh: halo@kopisenja.id',
    },
    {
        name: 'password',
        label: 'Kata Sandi',
        type: 'password',
        required: true,
        autoComplete: 'new-password',
        placeholder: 'Minimal 8 karakter',
        sellerPlaceholder: 'Minimal 8 karakter',
    },
    {
        name: 'phone',
        label: 'Nomor Telepon / WhatsApp',
        type: 'tel',
        requiredForSeller: true,
        autoComplete: 'tel',
        placeholder: 'Contoh: 0812-3456-7890',
        sellerPlaceholder: 'Contoh: 0812-3456-7890',
    },
]

const inputClass =
    'w-full min-w-0 rounded-xl border border-[#E8E3DF] bg-white px-4 py-3 text-base text-[#361F1A] shadow-[0_1px_4px_rgba(54,31,26,0.06)] outline-none transition-colors focus:border-[#4E342E] focus:ring-2 focus:ring-[#4E342E]/10'

function FieldError({ error }) {
    if (!error) return null
    return <p className="mt-1 text-xs text-red-600">{error[0]}</p>
}

function RegisterPage() {
    const [form, setForm] = useState({
        role: 'buyer',
        name: '',
        email: '',
        password: '',
        phone: '',
        address: '',
        business_name: '',
        business_description: '',
        business_address: '',
        business_latitude: '',
        business_longitude: '',
    })
    const [documentFile, setDocumentFile] = useState(null)
    const [errors, setErrors] = useState({})
    const [message, setMessage] = useState('')
    const [success, setSuccess] = useState(null)
    const [loading, setLoading] = useState(false)
    const [locating, setLocating] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const documentInputRef = useRef(null)

    function changeField(event) {
        const { name, value } = event.target
        setForm((previous) => ({ ...previous, [name]: value }))
        setErrors((previous) => ({ ...previous, [name]: undefined }))
        setMessage('')
    }

    function changeRole(role) {
        setForm((previous) => ({ ...previous, role }))
        setErrors({})
        setMessage('')
        setDocumentFile(null)
    }

    function handleDocumentChange(event) {
        const file = event.target.files?.[0] ?? null
        setErrors((previous) => ({ ...previous, verification_document: undefined }))
        setMessage('')

        if (!file) {
            setDocumentFile(null)
            return
        }

        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']
        if (!allowedTypes.includes(file.type)) {
            setDocumentFile(null)
            setErrors((previous) => ({
                ...previous,
                verification_document: ['Gunakan dokumen PDF, JPG, atau PNG.'],
            }))
            event.target.value = ''
            return
        }

        if (file.size > MAX_DOCUMENT_SIZE) {
            setDocumentFile(null)
            setErrors((previous) => ({
                ...previous,
                verification_document: ['Ukuran dokumen maksimal 5 MB.'],
            }))
            event.target.value = ''
            return
        }

        setDocumentFile(file)
    }

    function useCurrentLocation() {
        if (!navigator.geolocation) {
            setMessage('Browser ini belum mendukung pengambilan lokasi otomatis. Isi koordinat secara manual.')
            return
        }

        setLocating(true)
        setMessage('')
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setForm((previous) => ({
                    ...previous,
                    business_latitude: coords.latitude.toFixed(7),
                    business_longitude: coords.longitude.toFixed(7),
                }))
                setErrors((previous) => ({
                    ...previous,
                    business_latitude: undefined,
                    business_longitude: undefined,
                }))
                setLocating(false)
            },
            (error) => {
                const text = error.code === error.PERMISSION_DENIED
                    ? 'Izin lokasi tidak diberikan. Kamu tetap bisa mengisi koordinat secara manual.'
                    : 'Lokasi belum berhasil diambil. Coba lagi atau isi koordinat secara manual.'
                setMessage(text)
                setLocating(false)
            },
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
        )
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setLoading(true)
        setErrors({})
        setMessage('')
        setSuccess(null)

        try {
            const payload = new FormData()
            Object.entries(form).forEach(([key, value]) => {
                if (value !== '' && value !== null && value !== undefined) {
                    payload.append(key, value)
                }
            })

            if (form.role === 'seller' && documentFile) {
                payload.append('verification_document', documentFile)
            }

            await api.get('/sanctum/csrf-cookie')
            const response = await api.post('/register', payload)
            setSuccess(response.data.data)
        } catch (error) {
            if (error.response?.status === 422) {
                setErrors(error.response.data.errors || {})
                setMessage('Periksa kembali data pendaftaran yang kamu isi.')
            } else {
                setMessage(
                    error.response?.data?.message ||
                    'Registrasi gagal. Periksa koneksi dan konfigurasi Laravel.'
                )
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-ecobrew-bg">
            <AuthNavbar page="register" />

            <main className="bg-ecobrew-bg px-3 py-8 sm:px-5 sm:py-10 lg:px-8 lg:py-16">
                <div className="mx-auto w-full max-w-5xl">
                    <div className="mb-10 text-center">
                        <h1 className="text-3xl font-bold tracking-tight text-ecobrew-ink md:text-4xl">
                            Daftar Akun EcoBrew
                        </h1>
                        <p className="mt-3 text-base text-ecobrew-muted md:text-lg">
                            Bergabung bersama gerakan ekonomi sirkular ampas kopi Indonesia.
                        </p>
                    </div>

                    <div className="rounded-2xl bg-white p-4 shadow-lg shadow-black/5 sm:p-6 lg:p-9">
                        {success ? (
                            <div className="py-12 text-center">
                                <div className="mb-4 flex justify-center">
                                    <CheckCircle2 size={48} className="text-green-700" />
                                </div>
                                <h2 className="text-2xl font-bold text-ecobrew-primary">
                                    Registrasi Berhasil!
                                </h2>
                                <p className="mt-3 text-ecobrew-muted">Selamat datang, {success.name}.</p>
                                <p className="mt-2 text-sm text-ecobrew-muted">
                                    {success.account_status === 'pending_approval'
                                        ? 'Pengajuan akun Penjual dan dokumenmu berhasil dikirim. Silakan masuk untuk memantau proses verifikasi Admin.'
                                        : 'Akun Pembeli kamu sudah aktif.'}
                                </p>
                                <Link
                                    to="/login"
                                    className="mt-6 inline-block rounded-xl bg-ecobrew-primary px-8 py-3 font-semibold text-white"
                                >
                                    Ke Halaman Masuk
                                </Link>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} encType="multipart/form-data">
                                <h2 className="mb-4 text-lg font-semibold text-ecobrew-ink">Pilih Peran Anda</h2>
                                <div className="mb-8 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
                                    {[
                                        {
                                            value: 'buyer',
                                            title: 'Saya Pembeli',
                                            icon: HandHeart,
                                            description: 'Untuk petani, UMKM, pengrajin kompos, budidaya jamur, dan komunitas yang membutuhkan ampas kopi.',
                                        },
                                        {
                                            value: 'seller',
                                            title: 'Saya Penjual',
                                            icon: Store,
                                            description: 'Untuk pemilik kedai kopi, kafe, atau restoran yang ingin menyalurkan ampas kopi.',
                                        },
                                    ].map((role) => {
                                        const selected = form.role === role.value
                                        const RoleIcon = role.icon

                                        return (
                                            <button
                                                key={role.value}
                                                type="button"
                                                aria-pressed={selected}
                                                onClick={() => changeRole(role.value)}
                                                className={`relative h-full min-w-0 rounded-2xl border-2 p-4 text-left transition sm:p-5 ${selected
                                                    ? 'border-ecobrew-primary bg-[#FFF0EA]'
                                                    : 'border-transparent bg-[#F7F0E6] hover:border-[#C9B8AD]'
                                                    }`}
                                            >
                                                <div className="mb-3 flex items-center justify-between">
                                                    <RoleIcon size={24} strokeWidth={2.2} aria-hidden="true" />
                                                    <span className={`flex h-6 w-6 items-center justify-center rounded-full ${selected ? 'bg-ecobrew-primary text-white' : 'bg-[#E7DFD6]'}`}>
                                                        {selected && <Check size={15} strokeWidth={3} />}
                                                    </span>
                                                </div>
                                                <h3 className="mb-2 text-xl font-bold text-ecobrew-ink">{role.title}</h3>
                                                <p className="text-sm leading-relaxed text-ecobrew-muted">{role.description}</p>
                                            </button>
                                        )
                                    })}
                                </div>

                                <section>
                                    <h2 className="mb-4 text-lg font-semibold text-ecobrew-ink">Informasi Akun</h2>
                                    <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 md:gap-y-5">
                                        {accountFields.map((field) => (
                                            <div key={field.name} className={field.full ? 'md:col-span-2' : ''}>
                                                <label htmlFor={field.name} className="mb-2 block text-sm font-semibold text-ecobrew-muted">
                                                    {field.name === 'name' && form.role === 'seller'
                                                        ? 'Nama Lengkap Penanggung Jawab'
                                                        : field.label}
                                                    {field.required || (form.role === 'seller' && field.requiredForSeller) ? ' *' : ''}
                                                </label>
                                                <div className={field.name === 'password' ? 'relative' : undefined}>
                                                    <input
                                                        id={field.name}
                                                        name={field.name}
                                                        type={field.name === 'password' && showPassword ? 'text' : field.type}
                                                        value={form[field.name]}
                                                        onChange={changeField}
                                                        autoComplete={field.autoComplete}
                                                        required={field.required || (form.role === 'seller' && field.requiredForSeller)}
                                                        minLength={field.name === 'password' ? 8 : undefined}
                                                        placeholder={form.role === 'seller'
                                                            ? (field.sellerPlaceholder || field.placeholder)
                                                            : field.placeholder}
                                                        className={inputClass}
                                                        style={field.name === 'password' ? { paddingRight: '3rem' } : undefined}
                                                        aria-invalid={Boolean(errors[field.name])}
                                                    />

                                                    {field.name === 'password' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword((previous) => !previous)}
                                                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                                            title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                                            className="absolute inset-y-0 right-0 flex items-center justify-center px-4 text-[#8A7770] transition hover:text-[#4E342E]"
                                                        >
                                                            {showPassword
                                                                ? <EyeOff size={19} />
                                                                : <Eye size={19} />}
                                                        </button>
                                                    )}
                                                </div>
                                                <FieldError error={errors[field.name]} />
                                            </div>
                                        ))}
                                        {form.role === 'buyer' && (
                                            <div className="md:col-span-2">
                                                <label htmlFor="address" className="mb-2 block text-sm font-semibold text-ecobrew-muted">Alamat (opsional)</label>
                                                <textarea
                                                    id="address"
                                                    name="address"
                                                    rows={3}
                                                    value={form.address}
                                                    onChange={changeField}
                                                    className={inputClass}
                                                    placeholder="Contoh: Jl. Rungkut Asri No. 12, Surabaya"
                                                />
                                                <FieldError error={errors.address} />
                                            </div>
                                        )}
                                    </div>
                                </section>

                                {form.role === 'seller' && (
                                    <div className="mt-9 space-y-9">
                                        <section>
                                            <div className="mb-4">
                                                <h2 className="text-lg font-semibold text-ecobrew-ink">Informasi Usaha</h2>
                                                <p className="mt-1 text-sm text-ecobrew-muted">Informasi ini digunakan Admin untuk memeriksa keberadaan dan lokasi usaha.</p>
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                <div className="md:col-span-2">
                                                    <label htmlFor="business_name" className="mb-2 block text-sm font-semibold text-ecobrew-muted">Nama Usaha *</label>
                                                    <input id="business_name" name="business_name" value={form.business_name} onChange={changeField} required className={inputClass} placeholder="Contoh: Kedai Kopi Lestari" />
                                                    <FieldError error={errors.business_name} />
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label htmlFor="business_description" className="mb-2 block text-sm font-semibold text-ecobrew-muted">Deskripsi Usaha (opsional)</label>
                                                    <textarea id="business_description" name="business_description" rows={3} value={form.business_description} onChange={changeField} className={inputClass} placeholder="Ceritakan singkat jenis usaha dan kegiatan operasionalnya." />
                                                    <FieldError error={errors.business_description} />
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label htmlFor="business_address" className="mb-2 block text-sm font-semibold text-ecobrew-muted">Alamat Lengkap Usaha *</label>
                                                    <textarea id="business_address" name="business_address" rows={3} value={form.business_address} onChange={changeField} required className={inputClass} placeholder="Nama jalan, nomor, kelurahan, kecamatan, kota, dan kode pos." />
                                                    <FieldError error={errors.business_address} />
                                                </div>
                                            </div>
                                        </section>

                                        <section>
                                            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                <div>
                                                    <h2 className="text-lg font-semibold text-ecobrew-ink">Titik Koordinat Lokasi Usaha</h2>
                                                    <p className="mt-1 text-sm text-ecobrew-muted">Pastikan pin atau koordinat menunjukkan lokasi usaha yang sebenarnya.</p>
                                                </div>
                                                <button type="button" onClick={useCurrentLocation} disabled={locating} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#D8C8BE] px-4 py-2.5 text-sm font-semibold text-ecobrew-primary transition hover:bg-[#FFF8F2] disabled:opacity-60 sm:self-auto">
                                                    <LocateFixed size={17} />
                                                    {locating ? 'Mengambil lokasi...' : 'Gunakan Lokasi Saya'}
                                                </button>
                                            </div>
                                            <div className="mb-4 flex items-start gap-3 rounded-xl bg-[#FFF8F2] p-4 text-sm text-ecobrew-muted">
                                                <MapPin size={19} className="mt-0.5 shrink-0 text-ecobrew-primary" />
                                                <p>Izinkan akses lokasi jika perangkat berada di tempat usaha. Jika tidak, isi koordinat secara manual berdasarkan titik lokasi usaha.</p>
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div>
                                                    <label htmlFor="business_latitude" className="mb-2 block text-sm font-semibold text-ecobrew-muted">Latitude *</label>
                                                    <input id="business_latitude" name="business_latitude" type="number" step="0.0000001" min="-90" max="90" required value={form.business_latitude} onChange={changeField} className={inputClass} placeholder="-7.2575" />
                                                    <FieldError error={errors.business_latitude} />
                                                </div>
                                                <div>
                                                    <label htmlFor="business_longitude" className="mb-2 block text-sm font-semibold text-ecobrew-muted">Longitude *</label>
                                                    <input id="business_longitude" name="business_longitude" type="number" step="0.0000001" min="-180" max="180" required value={form.business_longitude} onChange={changeField} className={inputClass} placeholder="112.7521" />
                                                    <FieldError error={errors.business_longitude} />
                                                </div>
                                            </div>
                                            {form.business_latitude && form.business_longitude && (
                                                <a className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-ecobrew-primary underline" href={`https://www.google.com/maps?q=${encodeURIComponent(`${form.business_latitude},${form.business_longitude}`)}`} target="_blank" rel="noreferrer">
                                                    Periksa titik di Google Maps
                                                </a>
                                            )}
                                        </section>

                                        <section>
                                            <div className="mb-4">
                                                <h2 className="text-lg font-semibold text-ecobrew-ink">Surat Pernyataan Keberadaan Usaha</h2>
                                                <p className="mt-1 text-sm text-ecobrew-muted">Unduh template, lengkapi identitas usaha, cetak dan tanda tangani, lalu unggah kembali dokumennya.</p>
                                            </div>
                                            <div className="rounded-2xl border border-[#E8E3DF] bg-[#FFF9F4] p-4 sm:p-5">
                                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                    <div className="flex items-start gap-3">
                                                        <div className="rounded-xl bg-white p-3 text-ecobrew-primary"><FileText size={24} /></div>
                                                        <div>
                                                            <p className="font-semibold text-ecobrew-ink">Template Surat Pernyataan EcoBrew</p>
                                                            <p className="mt-1 text-xs text-ecobrew-muted">PDF · Isi dan tanda tangani sebelum diunggah</p>
                                                        </div>
                                                    </div>
                                                    <a href={TEMPLATE_PATH} download className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8C8BE] bg-white px-4 py-2.5 text-sm font-semibold text-ecobrew-primary hover:bg-[#FFF8F2]">
                                                        <Download size={16} /> Unduh Template
                                                    </a>
                                                </div>
                                                <div className="mt-5 border-t border-[#E8E3DF] pt-5">
                                                    <label htmlFor="verification_document" className="mb-2 block text-sm font-semibold text-ecobrew-muted">Unggah Surat Bertanda Tangan *</label>
                                                    <input ref={documentInputRef} id="verification_document" name="verification_document" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={handleDocumentChange} required className="block w-full cursor-pointer rounded-xl border border-[#E8E3DF] bg-white text-sm text-ecobrew-muted file:mr-4 file:border-0 file:bg-[#F1E7DE] file:px-4 file:py-3 file:font-semibold file:text-ecobrew-primary hover:file:bg-[#E9DCD0]" />
                                                    <p className="mt-2 text-xs text-ecobrew-muted">Format PDF/JPG/PNG, ukuran maksimal 5 MB. Pastikan seluruh isi dan tanda tangan terlihat jelas.</p>
                                                    <FieldError error={errors.verification_document} />
                                                    {documentFile && (
                                                        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white p-3 text-sm">
                                                            <span className="flex min-w-0 items-center gap-2 text-ecobrew-ink"><UploadCloud size={17} className="shrink-0" /><span className="truncate">{documentFile.name}</span></span>
                                                            <button type="button" aria-label="Hapus dokumen terpilih" onClick={() => { setDocumentFile(null); if (documentInputRef.current) documentInputRef.current.value = ''; }} className="rounded-lg p-1 text-red-600 hover:bg-red-50"><X size={17} /></button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </section>
                                    </div>
                                )}

                                {message && (
                                    <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{message}</div>
                                )}

                                <button type="submit" disabled={loading || (form.role === 'seller' && !documentFile)} className="mt-8 w-full rounded-xl bg-ecobrew-primary px-6 py-4 font-semibold text-white shadow-md transition hover:bg-ecobrew-brown disabled:cursor-not-allowed disabled:opacity-60">
                                    {loading ? 'Memproses Pendaftaran...' : (
                                        <span className="inline-flex items-center gap-2">{form.role === 'seller' ? 'Kirim Pengajuan Penjual' : 'Daftar Sekarang'}<ArrowRight size={18} strokeWidth={2} /></span>
                                    )}
                                </button>

                                <p className="mt-5 text-center text-ecobrew-muted">
                                    Sudah memiliki akun?{' '}
                                    <Link to="/login" className="font-semibold text-ecobrew-primary underline">Masuk</Link>
                                </p>
                            </form>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}

export default RegisterPage
