import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
    Mail,
    LockKeyhole,
    ShieldCheck,
    X,
    LoaderCircle,
} from 'lucide-react'
import { updateBuyerEmail } from '../../../api/buyer'

const fieldClass =
    'w-full rounded-lg border border-[#E7D8C8] bg-[#F3EBDD] px-3 py-3 text-sm text-[#361F1A] outline-none focus:ring-2 focus:ring-[#A7897B] disabled:opacity-60'

const primaryClass =
    'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#361F1A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#4E342E] disabled:cursor-not-allowed disabled:opacity-50'

function errorMessage(error) {
    const data = error.response?.data
    const fieldError = Object.values(data?.errors || {}).flat()[0]

    return fieldError || data?.message || 'Permintaan gagal. Silakan coba kembali.'
}

export default function BuyerEmailChangeModal({
    currentEmail,
    onClose,
    onSuccess,
}) {
    const dialogRef = useRef(null)
    const busyRef = useRef(false)

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const dialog = dialogRef.current

        if (dialog && !dialog.open) {
            dialog.showModal()
        }

        return () => {
            if (dialog?.open) dialog.close()
        }
    }, [])

    function closeModal() {
        if (busyRef.current) return

        setEmail('')
        setPassword('')
        setError('')
        onClose()
    }

    async function handleSubmit(event) {
        event.preventDefault()

        if (busyRef.current) return

        const newEmail = email.trim().toLowerCase()

        if (!newEmail || !password) {
            setError('Isi email baru dan password saat ini.')
            return
        }

        busyRef.current = true
        setBusy(true)
        setError('')

        let updated = null

        try {
            const result = await updateBuyerEmail({
                new_email: newEmail,
                current_password: password,
            })

            if (!result?.success || !result.data?.email) {
                setError(
                    result?.message || 'Gagal memperbarui alamat email.'
                )
                return
            }

            updated = result.data
        } catch (err) {
            setError(errorMessage(err))
        } finally {
            busyRef.current = false
            setBusy(false)
        }

        if (updated) {
            setEmail('')
            setPassword('')
            onSuccess(updated)
        }
    }

    return createPortal(
        <dialog
            ref={dialogRef}
            aria-labelledby="buyer-email-title"
            onCancel={(event) => {
                event.preventDefault()
                closeModal()
            }}
            className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[#E7D8C8] bg-white p-5 text-[#361F1A] shadow-xl backdrop:bg-black/40 sm:p-7"
        >
            <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                    <h2
                        id="buyer-email-title"
                        className="text-xl font-bold"
                    >
                        Ubah Alamat Email
                    </h2>

                    <p className="mt-1 text-sm text-[#75635C]">
                        Masukkan email baru dan konfirmasi menggunakan
                        password akun saat ini.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={closeModal}
                    disabled={busy}
                    aria-label="Tutup"
                    className="rounded-lg p-2 hover:bg-[#F3EBDD] disabled:opacity-50"
                >
                    <X size={20} />
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-lg bg-[#F3EBDD] p-3 text-sm break-all">
                    <p className="mb-1 text-xs text-[#75635C]">
                        Email saat ini
                    </p>
                    {currentEmail || '—'}
                </div>

                <label className="block space-y-2 text-sm font-medium">
                    <span className="flex items-center gap-2">
                        <Mail size={16} />
                        Email baru
                    </span>

                    <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        disabled={busy}
                        autoComplete="email"
                        required
                        maxLength={255}
                        className={fieldClass}
                        placeholder="Masukkan email baru"
                    />
                </label>

                <label className="block space-y-2 text-sm font-medium">
                    <span className="flex items-center gap-2">
                        <LockKeyhole size={16} />
                        Password saat ini
                    </span>

                    <input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        disabled={busy}
                        autoComplete="current-password"
                        required
                        maxLength={255}
                        className={fieldClass}
                        placeholder="Masukkan password akun"
                    />
                </label>

                <p className="rounded-lg bg-[#F3EBDD] p-3 text-xs leading-relaxed text-[#795548]">
                    Email baru akan langsung disimpan setelah password
                    berhasil dikonfirmasi. Status email menjadi belum
                    terverifikasi.
                </p>

                {error && (
                    <p
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                    >
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={busy || !email.trim() || !password}
                    className={primaryClass}
                >
                    {busy ? (
                        <LoaderCircle size={17} className="animate-spin" />
                    ) : (
                        <ShieldCheck size={17} />
                    )}

                    {busy ? 'Menyimpan...' : 'Simpan Email Baru'}
                </button>

                <button
                    type="button"
                    disabled={busy}
                    onClick={closeModal}
                    className="w-full rounded-lg border border-[#E7D8C8] py-2.5 text-sm hover:bg-[#F3EBDD] disabled:opacity-50"
                >
                    Batal
                </button>
            </form>
        </dialog>,
        document.body
    )
}
