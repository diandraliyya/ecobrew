import { LogOut, X, LoaderCircle } from 'lucide-react'

export default function LogoutModal({
    isOpen,
    onClose,
    onConfirm,
    loading = false,
    error = '',
}) {
    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-5"
            onClick={() => !loading && onClose()}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="logout-title"
                className="relative w-full max-w-[400px] rounded-3xl bg-[#FFF8F2] p-7 shadow-xl text-center"
                onClick={(e) => e.stopPropagation()}
            >

                {/* Tombol tutup */}
                <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    aria-label="Tutup konfirmasi"
                    className="absolute top-4 right-4 p-2 rounded-full text-[#75635C] hover:bg-[#EADFD3] cursor-pointer disabled:opacity-50"
                >
                    <X size={20} />
                </button>

                {/* Ikon Logout */}
                <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-[#F1E4D8] flex items-center justify-center">
                    <LogOut
                        size={29}
                        className="text-[#4E342E]"
                    />
                </div>

                {/* Judul */}
                <h2
                    id="logout-title"
                    className="text-xl font-bold text-[#361F1A] mb-3"
                >
                    Konfirmasi Keluar
                </h2>

                {/* Pesan Konfirmasi */}
                <p className="text-sm leading-relaxed text-[#75635C] mb-7">
                    Apakah kamu yakin ingin keluar dari akun EcoBrew?
                </p>

                {error && (
                    <p
                        role="alert"
                        className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >
                        {error}
                    </p>
                )}

                {/* Tombol Aksi */}
                <div className="grid grid-cols-2 gap-3">

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-xl border border-[#D8C6BA] py-3 text-sm font-semibold text-[#4E342E] hover:bg-[#F1E4D8] transition-colors cursor-pointer disabled:opacity-50"
                    >
                        Batal
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#4E342E] py-3 text-sm font-semibold text-white hover:bg-[#361F1A] transition-colors cursor-pointer disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />
                                Keluar...
                            </>
                        ) : (
                            'Ya, Keluar'
                        )}
                    </button>

                </div>

            </div>
        </div>
    )
}