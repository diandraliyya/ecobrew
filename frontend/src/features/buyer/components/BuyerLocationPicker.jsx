
import { useEffect, useState } from 'react'

import {
    MapPin,
    LocateFixed,
    LoaderCircle,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react'

import {
    getBuyerLocation,
    updateBuyerLocation,
} from '../../../api/buyer'

export default function BuyerLocationPicker({
    onLocationChange,
}) {
    const [location, setLocation] = useState(null)
    const [loading, setLoading] = useState(true)
    const [detecting, setDetecting] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')

    // Mengambil lokasi Buyer yang tersimpan.
    useEffect(() => {
        let cancelled = false

        async function fetchLocation() {
            try {
                const response = await getBuyerLocation()

                if (cancelled) return

                if (response.data?.has_location) {
                    setLocation({
                        latitude: Number(
                            response.data.latitude
                        ),
                        longitude: Number(
                            response.data.longitude
                        ),
                    })
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        'Gagal memuat lokasi tersimpan.'
                    )
                }
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }

        fetchLocation()

        return () => {
            cancelled = true
        }
    }, [])

    // Meneruskan koordinat ke halaman rekomendasi.
    useEffect(() => {
        onLocationChange?.(location)
    }, [location, onLocationChange])

    // Mengambil koordinat dari GPS browser.
    function handleDetectLocation() {
        setError('')
        setNotice('')

        if (!navigator.geolocation) {
            setError(
                'Browser tidak mendukung deteksi lokasi.'
            )
            return
        }

        if (!window.isSecureContext) {
            setError(
                'Deteksi lokasi membutuhkan HTTPS atau localhost.'
            )
            return
        }

        setDetecting(true)

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const latitude =
                    position.coords.latitude

                const longitude =
                    position.coords.longitude

                try {
                    // Simpan koordinat ke database.
                    const response =
                        await updateBuyerLocation(
                            latitude,
                            longitude
                        )

                    setLocation({
                        latitude: Number(
                            response.data.latitude
                        ),
                        longitude: Number(
                            response.data.longitude
                        ),
                    })

                    setNotice(
                        'Lokasi berhasil dideteksi dan disimpan.'
                    )

                } catch (err) {
                    setError(
                        err.response?.data?.message ||
                        'Gagal menyimpan lokasi ke database.'
                    )
                } finally {
                    setDetecting(false)
                }
            },

            (err) => {
                if (err.code === 1) {
                    setError(
                        'Izin lokasi ditolak. Aktifkan izin lokasi pada browser.'
                    )
                } else if (err.code === 2) {
                    setError(
                        'Lokasi tidak dapat ditemukan.'
                    )
                } else if (err.code === 3) {
                    setError(
                        'Deteksi lokasi terlalu lama. Silakan coba lagi.'
                    )
                } else {
                    setError(
                        'Terjadi kesalahan saat mendeteksi lokasi.'
                    )
                }

                setDetecting(false)
            },

            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0,
            }
        )
    }

    return (
        <section className="rounded-xl border border-[#E8DED5] bg-[#F8F0E3] p-4 space-y-3">

            <div className="flex flex-wrap items-center justify-between gap-3">

                <h3 className="text-sm font-bold text-[#361F1A]">
                    Titik Penjemputan / Lokasi
                    <span className="text-red-600">
                        {' '}*
                    </span>
                </h3>

                <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={loading || detecting}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#21472B] hover:underline cursor-pointer disabled:opacity-50"
                >
                    {detecting ? (
                        <LoaderCircle
                            size={16}
                            className="animate-spin"
                        />
                    ) : (
                        <LocateFixed size={16} />
                    )}

                    {detecting
                        ? 'Mendeteksi lokasi...'
                        : 'Deteksi GPS'}
                </button>

            </div>

            <p className="text-xs text-[#75635C] leading-relaxed">
                Gunakan lokasi sebagai acuan pencarian
                mitra kedai terdekat. Dengan menekan
                Deteksi GPS, koordinat akan disimpan
                ke profil akunmu.
            </p>

            <div className="flex items-center gap-3 rounded-xl border border-[#E8DED5] bg-white p-4">

                <MapPin
                    size={21}
                    className="text-[#795548] shrink-0"
                />

                <div className="min-w-0 flex-1">

                    {loading ? (
                        <p className="text-sm text-[#86736A]">
                            Memuat lokasi...
                        </p>
                    ) : location ? (
                        <>
                            <p className="text-sm font-semibold text-[#21472B]">
                                Lokasi Buyer tersimpan
                            </p>

                            <p className="text-xs text-[#75635C] mt-1 break-words">
                                Latitude: {location.latitude.toFixed(7)}
                            </p>

                            <p className="text-xs text-[#75635C] break-words">
                                Longitude: {location.longitude.toFixed(7)}
                            </p>
                        </>
                    ) : (
                        <p className="text-sm text-[#86736A]">
                            Lokasi belum ditentukan
                        </p>
                    )}

                </div>

                {location && (
                    <CheckCircle2
                        size={20}
                        className="text-[#416536] shrink-0"
                    />
                )}

            </div>

            {notice && (
                <div
                    role="status"
                    className="flex items-start gap-2 rounded-lg bg-[#E5F0DF] p-3 text-xs text-[#21472B]"
                >
                    <CheckCircle2
                        size={16}
                        className="shrink-0"
                    />

                    {notice}
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700"
                >
                    <AlertCircle
                        size={16}
                        className="shrink-0"
                    />

                    {error}
                </div>
            )}

        </section>
    )
}
