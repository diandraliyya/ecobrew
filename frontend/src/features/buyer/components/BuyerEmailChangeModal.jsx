import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Mail, LockKeyhole, Send, ShieldCheck, X, LoaderCircle } from 'lucide-react'
import { requestBuyerEmailChange, verifyBuyerEmailChange } from '../../../api/buyer'

const fieldClass = 'w-full rounded-lg border border-[#E7D8C8] bg-[#F3EBDD] px-3 py-3 text-sm text-[#361F1A] outline-none focus:ring-2 focus:ring-[#A7897B] disabled:opacity-60'
const primaryClass = 'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#361F1A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#4E342E] disabled:cursor-not-allowed disabled:opacity-50'

function errorMessage(error) {
    const data = error.response?.data
    const fieldError = Object.values(data?.errors || {}).flat()[0]
    return fieldError || data?.message || 'Permintaan gagal. Silakan coba kembali.'
}

// Render hanya ketika modal terbuka. Parent menutup modal melalui onClose.
// onSuccess menerima data akun terbaru setelah verifikasi berhasil.
export default function BuyerEmailChangeModal({ currentEmail, onClose, onSuccess }) {
    const dialogRef = useRef(null)
    const busyRef = useRef(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [otp, setOtp] = useState('')
    const [challenge, setChallenge] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [now, setNow] = useState(Date.now)

    useEffect(() => {
        const dialog = dialogRef.current
        if (dialog && !dialog.open) dialog.showModal()
        return () => { if (dialog?.open) dialog.close() }
    }, [])

    useEffect(() => {
        if (!challenge) return
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
    }, [challenge])

    const resendSeconds = challenge
        ? Math.max(0, Math.ceil((challenge.resendAt - now) / 1000)) : 0
    const expiresSeconds = challenge
        ? Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000)) : 0

    function closeModal() {
        if (busyRef.current) return
        setPassword('')
        setOtp('')
        onClose()
    }

    async function requestCode() {
        if (busyRef.current || resendSeconds > 0) return
        const newEmail = (challenge?.email || email).trim().toLowerCase()
        if (!newEmail || !password) {
            setError('Isi email baru dan password saat ini.')
            return
        }
        busyRef.current = true
        setBusy(true)
        setError('')
        setNotice('')
        try {
            const result = await requestBuyerEmailChange({
                new_email: newEmail,
                current_password: password,
            })
            if (!result?.success || !result.data?.new_email) {
                setError(result?.message || 'Kode verifikasi gagal dibuat.')
                return
            }
            const timestamp = Date.now()
            setNow(timestamp)
            setChallenge({
                email: result.data.new_email,
                demo: result.data.demo_mode === true,
                resendAt: timestamp + (result.data.resend_after_seconds ?? 60) * 1000,
                expiresAt: timestamp + (result.data.expires_in_seconds ?? 600) * 1000,
            })
            setOtp('')
            setNotice(result.message || 'Kode verifikasi telah dibuat.')
        } catch (err) {
            setError(errorMessage(err))
        } finally {
            busyRef.current = false
            setBusy(false)
        }
    }

    async function verifyCode() {
        if (busyRef.current || !challenge || expiresSeconds === 0) return
        if (!/^[0-9]{6}$/.test(otp) || !password) {
            setError('Masukkan 6 digit OTP dan password saat ini.')
            return
        }
        busyRef.current = true
        setBusy(true)
        setError('')
        setNotice('')
        let updated = null
        try {
            const result = await verifyBuyerEmailChange({
                new_email: challenge.email,
                current_password: password,
                otp,
            })
            if (!result?.success || !result.data?.email) {
                setError(result?.message || 'Verifikasi email gagal.')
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
            setPassword('')
            setOtp('')
            onSuccess(updated)
        }
    }

    function handleSubmit(event) {
        event.preventDefault()
        event.stopPropagation()
        if (challenge) void verifyCode()
        else void requestCode()
    }

    return createPortal(
        <dialog
            ref={dialogRef}
            aria-labelledby="buyer-email-title"
            onCancel={(event) => { event.preventDefault(); closeModal() }}
            className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[#E7D8C8] bg-white p-5 text-[#361F1A] shadow-xl backdrop:bg-black/40 sm:p-7"
        >
            <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                    <h2 id="buyer-email-title" className="text-xl font-bold">
                        {challenge ? 'Verifikasi Email Baru' : 'Ubah Alamat Email'}
                    </h2>
                    <p className="mt-1 text-sm text-[#75635C]">
                        Email lama tetap berlaku sampai verifikasi berhasil.
                    </p>
                </div>
                <button type="button" onClick={closeModal} disabled={busy} aria-label="Tutup" className="rounded-lg p-2 hover:bg-[#F3EBDD] disabled:opacity-50">
                    <X size={20} />
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-lg bg-[#F3EBDD] p-3 text-sm break-all">
                    <p className="mb-1 text-xs text-[#75635C]">Email saat ini</p>
                    {currentEmail || '—'}
                </div>

                <label className="block space-y-2 text-sm font-medium">
                    <span className="flex items-center gap-2"><Mail size={16} /> Email baru</span>
                    <input type="email" value={challenge?.email || email} onChange={(event) => setEmail(event.target.value)} disabled={busy || Boolean(challenge)} autoComplete="email" required maxLength={255} className={fieldClass} placeholder="Masukkan email baru" />
                </label>

                <label className="block space-y-2 text-sm font-medium">
                    <span className="flex items-center gap-2"><LockKeyhole size={16} /> Password saat ini</span>
                    <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy} autoComplete="current-password" required maxLength={255} className={fieldClass} placeholder="Masukkan password akun" />
                </label>

                {challenge && (
                    <>
                        {challenge.demo && (
                            <p className="rounded-lg bg-[#FFF3DC] p-3 text-xs leading-relaxed text-[#795548]">
                                Mode pengujian lokal: OTP dicatat di log Laravel, bukan dikirim ke email. Hanya untuk akun dummy. Email tidak ditandai terverifikasi sungguhan.
                            </p>
                        )}
                        <label className="block space-y-2 text-sm font-medium">
                            <span>Kode OTP (6 digit)</span>
                            <input type="text" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))} disabled={busy} required pattern="[0-9]{6}" maxLength={6} className={`${fieldClass} text-center text-xl tracking-[0.4em]`} placeholder="000000" />
                        </label>
                        <p className="text-xs text-[#75635C]">
                            {expiresSeconds > 0 ? `Kode berlaku ${Math.floor(expiresSeconds / 60)}:${String(expiresSeconds % 60).padStart(2, '0')} lagi.` : 'Kode kedaluwarsa. Minta kode baru.'}
                        </p>
                    </>
                )}

                {notice && <p role="status" className="rounded-lg bg-[#EFF8EF] p-3 text-sm text-[#315B36]">{notice}</p>}
                {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

                <button type="submit" disabled={busy || (Boolean(challenge) && (otp.length !== 6 || expiresSeconds === 0))} className={primaryClass}>
                    {busy ? <LoaderCircle size={17} className="animate-spin" /> : challenge ? <ShieldCheck size={17} /> : <Send size={17} />}
                    {busy ? 'Memproses...' : challenge ? 'Verifikasi & Simpan Email' : 'Kirim Kode Verifikasi'}
                </button>

                {challenge && (
                    <button type="button" disabled={busy || resendSeconds > 0} onClick={requestCode} className="w-full text-center text-sm font-medium text-[#795548] underline disabled:opacity-50">
                        {resendSeconds > 0 ? `Kirim ulang dalam ${resendSeconds} detik` : 'Kirim ulang kode'}
                    </button>
                )}
                <button type="button" disabled={busy} onClick={closeModal} className="w-full rounded-lg border border-[#E7D8C8] py-2.5 text-sm hover:bg-[#F3EBDD] disabled:opacity-50">Batal</button>
            </form>
        </dialog>,
        document.body
    )
}
