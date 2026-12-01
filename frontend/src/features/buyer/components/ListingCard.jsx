import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
    Store,
    Clock,
    ArrowRight,
    Coffee,
} from 'lucide-react'

export default function ListingCard({ listing }) {
    const isFree = listing.scheme === 'gratis'

    const [failedImage, setFailedImage] = useState(null)

    const formattedPrice = Number(
        listing.price || 0
    ).toLocaleString('id-ID')

    const formattedStock = Number(
        listing.stock || 0
    ).toLocaleString('id-ID', {
        maximumFractionDigits: 2,
    })

    const formattedNominal = Number(
        listing.nominalQuantity || 0
    ).toLocaleString('id-ID', {
        maximumFractionDigits: 2,
    })

    const cycleLabel =
        listing.accumulationCycle === 'daily'
            ? 'hari'
            : 'batch'

    return (
        <article className="bg-white rounded-xl border border-[#F0E7DF] p-3.5 flex flex-col h-full hover:shadow-md transition-shadow">

            {/* Foto Ampas Kopi */}
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#EDE4DA]">

                {listing.image && failedImage !== listing.image ? (
                    <img
                        src={listing.image}
                        alt={listing.title}
                        loading="lazy"
                        onError={() =>
                            setFailedImage(listing.image)
                        }
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2">

                        <Coffee
                            size={40}
                            className="text-[#A38B79]"
                        />

                        <span className="text-xs text-[#86736A]">
                            Foto belum tersedia
                        </span>

                    </div>
                )}

                {/* Label Gratis atau Harga */}
                <span
                    className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isFree
                            ? 'bg-[#123C25] text-white'
                            : 'bg-[#896258] text-white'
                    }`}
                >
                    {isFree
                        ? 'Gratis'
                        : `Rp ${formattedPrice} / kg`}
                </span>

                {/* Volume Pengumpulan */}
                <span className="absolute top-2.5 right-2.5 rounded-md bg-[#FFF8F2]/95 px-2 py-1 text-[11px] font-semibold text-[#361F1A]">
                    {formattedNominal} kg/{cycleLabel}
                </span>

            </div>

            {/* Label Spesifikasi */}
            <div className="flex flex-wrap gap-1.5 mt-2.5">

                <span className="bg-[#F5EBDD] rounded px-2 py-0.5 text-[11px] font-medium">
                    {listing.purity}
                </span>

                <span className="bg-[#F5EBDD] rounded px-2 py-0.5 text-[11px] font-medium">
                    {listing.condition === 'Basah'
                        ? 'Basah (Segar)'
                        : 'Kering'}
                </span>

            </div>

            {/* Judul Listing */}
            <h3
                title={listing.title}
                className="text-base font-bold text-[#361F1A] mt-2 truncate"
            >
                {listing.title}
            </h3>

            {/* Nama Seller dan Alamat */}
            <div className="flex items-start gap-1.5 text-xs text-[#75635C] mt-1.5">

                <Store
                    size={14}
                    className="shrink-0 mt-0.5 text-[#8B6253]"
                />

                <span className="line-clamp-2">
                    {listing.seller} • {listing.location}
                </span>

            </div>

            {/* Tanggal Pengumpulan */}
            <div className="flex items-center gap-1.5 text-xs text-[#75635C] mt-1.5">

                <Clock
                    size={13}
                    className="shrink-0"
                />

                <span>
                    {listing.freshness}
                </span>

            </div>

            {/* Stok Aktual */}
            <div className="mt-2 text-xs text-[#527044] font-medium">
                Stok tersedia: {formattedStock} kg
            </div>

            {/* Harga dan Tombol Detail */}
            <div className="flex flex-wrap items-end justify-between gap-2 mt-auto pt-5">

                <div>

                    <p className="text-[11px] text-[#75635C]">
                        {isFree
                            ? 'Biaya Pengambilan'
                            : 'Biaya Kontribusi'}
                    </p>

                    {isFree ? (

                        <p className="text-sm font-bold text-[#123C25]">
                            Gratis (Donasi)
                        </p>

                    ) : (

                        <p className="text-sm font-bold text-[#361F1A]">
                            Rp {formattedPrice}

                            <span className="text-[11px] font-normal text-[#75635C]">
                                {' '}/ kg
                            </span>
                        </p>

                    )}

                </div>

                <Link
                    to={`/buyer/listings/${listing.id}`}
                    className="inline-flex items-center justify-center gap-1.5 bg-[#361F1A] hover:bg-[#4E342E] text-white rounded-lg px-3 py-2 text-xs font-medium transition-colors"
                >
                    Lihat Detail
                    <ArrowRight size={14} />
                </Link>

            </div>

        </article>
    )
}