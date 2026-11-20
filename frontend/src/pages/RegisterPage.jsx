import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import {
    HandHeart,
    Store,
    Check,
    CheckCircle2,
    ArrowRight,
} from 'lucide-react'


const fields = [
    {
        name: 'name',
        label: 'Nama Lengkap',
        type: 'text',
        required: true,
        autoComplete: 'name',
        full: true,
    },
    {
        name: 'email',
        label: 'Alamat Email',
        type: 'email',
        required: true,
        autoComplete: 'email',
        full: true,
    },
    {
        name: 'password',
        label: 'Kata Sandi',
        type: 'password',
        required: true,
        autoComplete: 'new-password',
    },
    {
        name: 'phone',
        label: 'Nomor Telepon / WhatsApp',
        type: 'tel',
        autoComplete: 'tel',
    },
    {
        name: 'address',
        label: 'Alamat Lengkap Operasional',
        type: 'text',
        autoComplete: 'street-address',
        full: true,
    },
]

function RegisterPage() {
    const [form, setForm] = useState({
        role: 'buyer',
        name: '',
        email: '',
        password: '',
        phone: '',
        address: '',
    })

    const [errors, setErrors] = useState({})
    const [message, setMessage] = useState('')
    const [success, setSuccess] = useState(null)
    const [loading, setLoading] = useState(false)

    const inputClass =
        'w-full min-w-0 rounded-xl border border-[#E8E3DF] bg-white px-4 py-3 text-base text-[#361F1A] shadow-[0_1px_4px_rgba(54,31,26,0.06)] outline-none transition-colors focus:border-[#4E342E] focus:ring-2 focus:ring-[#4E342E]/10'
    function changeField(event) {
        const { name, value } = event.target

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }))

        setErrors((previous) => ({
            ...previous,
            [name]: undefined,
        }))
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setLoading(true)
        setErrors({})
        setMessage('')
        setSuccess(null)

        try {
            // Ambil cookie CSRF dari Laravel Sanctum
            await api.get('/sanctum/csrf-cookie')

            // Kirim data ke endpoint Laravel
            const response = await api.post('/register', form)

            // Simpan hasil registrasi
            setSuccess(response.data.data)
        } catch (error) {
            if (error.response?.status === 422) {
                setErrors(error.response.data.errors || {})
                setMessage('Periksa kembali data pendaftaran.')
            } else {
                setMessage(
                    error.response?.data?.message ||
                    'Registrasi gagal. Periksa koneksi ke Laravel.'
                )
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="min-h-screen bg-ecobrew-bg px-3 py-8 sm:px-5 sm:py-10 lg:px-8 lg:py-16">
            <div className="mx-auto w-full max-w-5xl">

                {/* Header */}
                <div className="mb-10 text-center">
                    <h1 className="text-3xl font-bold tracking-tight text-ecobrew-ink md:text-4xl">
                        Daftar Akun EcoBrew
                    </h1>

                    <p className="mt-3 text-base text-ecobrew-muted md:text-lg">
                        Bergabung bersama gerakan ekonomi sirkular
                        ampas kopi Indonesia.
                    </p>
                </div>

                {/* Card pendaftaran */}
                <div className="rounded-2xl bg-white p-4 shadow-lg shadow-black/5 sm:p-6 lg:p-9">

                    {success ? (
                        <div className="py-12 text-center">
                            <div className="mb-4 flex justify-center">
                                <CheckCircle2 size={48} className="text-green-700" />
                            </div>

                            <h2 className="text-2xl font-bold text-ecobrew-primary">
                                Registrasi Berhasil!
                            </h2>

                            <p className="mt-3 text-ecobrew-muted">
                                Selamat datang, {success.name}.
                            </p>

                            <p className="mt-2 text-sm text-ecobrew-muted">
                                {success.account_status === 'pending_approval'
                                    ? 'Akun Penjual Anda menunggu persetujuan Admin.'
                                    : 'Akun Pembeli Anda sudah aktif.'}
                            </p>

                            <Link
                                to="/login"
                                className="mt-6 inline-block rounded-xl bg-ecobrew-primary px-8 py-3 font-semibold text-white"
                            >
                                Ke Halaman Masuk
                            </Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit}>

                            {/* Pilih Peran */}
                            <h2 className="mb-4 text-lg font-semibold text-ecobrew-ink">
                                Pilih Peran Anda
                            </h2>

                            <div className="mb-7 grid grid-cols-1 gap-3 md:mb-8 md:grid-cols-2 md:gap-4">
                                {[
                                    {
                                        value: 'buyer',
                                        title: 'Saya Pembeli',
                                        icon: HandHeart,
                                        description:
                                            'Untuk petani, UMKM, pengrajin kompos, budidaya jamur, dan komunitas yang membutuhkan ampas kopi.',
                                    },
                                    {
                                        value: 'seller',
                                        title: 'Saya Penjual',
                                        icon: Store,
                                        description:
                                            'Untuk pemilik kedai kopi, kafe, atau restoran yang ingin menyalurkan ampas kopi.',
                                    },
                                ].map((role) => {
                                    const selected = form.role === role.value

                                    return (
                                        <button
                                            key={role.value}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() =>
                                                setForm((previous) => ({
                                                    ...previous,
                                                    role: role.value,
                                                }))
                                            }
                                            className={`relative h-full min-w-0 rounded-2xl border-2 p-4 text-left transition sm:p-5 ${selected
                                                ? 'border-ecobrew-primary bg-[#FFF0EA]'
                                                : 'border-transparent bg-[#F7F0E6] hover:border-[#C9B8AD]'
                                                }`}
                                        >
                                            <div className="mb-3 flex items-center justify-between">
                                                <span className="text-2xl">
                                                    <role.icon
                                                        size={24}
                                                        strokeWidth={2.2}
                                                        aria-hidden="true"
                                                    />
                                                </span>

                                                <span
                                                    className={`flex h-6 w-6 items-center justify-center rounded-full ${selected
                                                        ? 'bg-ecobrew-primary text-white'
                                                        : 'bg-[#E7DFD6]'
                                                        }`}
                                                >
                                                    {selected && <Check size={15} strokeWidth={3} />}
                                                </span>
                                            </div>

                                            <h3 className="mb-2 text-xl font-bold text-ecobrew-ink">
                                                {role.title}
                                            </h3>

                                            <p className="text-sm leading-relaxed text-ecobrew-muted">
                                                {role.description}
                                            </p>
                                        </button>
                                    )
                                })}
                            </div>

                            {/* Form Inputs */}
                            <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 md:gap-y-5">
                                {fields.map((field) => (
                                    <div
                                        key={field.name}
                                        className={field.full ? 'md:col-span-2' : ''}
                                    >
                                        <label
                                            htmlFor={field.name}
                                            className="mb-2 block text-sm font-semibold text-ecobrew-muted"
                                        >
                                            {field.label}
                                            {field.required ? ' *' : ''}
                                        </label>

                                        <input
                                            id={field.name}
                                            name={field.name}
                                            type={field.type}
                                            value={form[field.name]}
                                            onChange={changeField}
                                            autoComplete={field.autoComplete}
                                            required={field.required}
                                            minLength={field.name === 'password' ? 8 : undefined}
                                            className={inputClass}
                                            aria-invalid={Boolean(errors[field.name])}
                                        />

                                        {errors[field.name] && (
                                            <p className="mt-1 text-xs text-red-600">
                                                {errors[field.name][0]}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Error Message */}
                            {message && (
                                <div
                                    role="alert"
                                    className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                                >
                                    {message}
                                </div>
                            )}

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="mt-8 w-full rounded-xl bg-ecobrew-primary px-6 py-4 font-semibold text-white shadow-md transition hover:bg-ecobrew-brown disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading ? (
                                    'Memproses Pendaftaran...'
                                ) : (
                                    <span className="inline-flex items-center gap-2">
                                        Daftar Sekarang
                                        <ArrowRight size={18} strokeWidth={2} />
                                    </span>
                                )}
                            </button>

                            {/* Link Login */}
                            <p className="mt-5 text-center text-ecobrew-muted">
                                Sudah memiliki akun?{' '}
                                <Link
                                    to="/login"
                                    className="font-semibold text-ecobrew-primary underline"
                                >
                                    Masuk
                                </Link>
                            </p>
                        </form>
                    )}
                </div>
            </div>
        </main>
    )
}

export default RegisterPage
