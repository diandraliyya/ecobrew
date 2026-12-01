import { Link } from 'react-router-dom'
import { Leaf } from 'lucide-react'

export default function BuyerFooter() {
    return (
        <footer className="w-full bg-[#FAF0E3] text-[#361F1A] mt-auto">

            <div className="max-w-[1560px] mx-auto px-6 md:px-10 pt-10 pb-6">

                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

                    {/* Tentang EcoBrew */}
                    <div>
                        <Link
                            to="/buyer"
                            className="flex items-center gap-3 mb-4"
                        >
                            <img
                                src="/images/ecobrew-logo.png"
                                alt="Logo EcoBrew"
                                className="w-10 h-10 object-contain"
                            />

                            <span className="text-xl font-semibold">
                                EcoBrew
                            </span>
                        </Link>

                        <p className="text-sm leading-relaxed text-[#75635C] max-w-sm">
                            Menghubungkan penghasil dan pemanfaat
                            ampas kopi untuk mendukung ekonomi
                            sirkular dan lingkungan yang lebih
                            berkelanjutan.
                        </p>
                    </div>

                    {/* Navigasi Cepat */}
                    <div>
                        <h3 className="text-sm font-semibold mb-4">
                            NAVIGASI CEPAT
                        </h3>

                        <div className="flex flex-col gap-3 text-sm text-[#75635C]">

                            <Link
                                to="/buyer"
                                className="hover:text-[#361F1A] transition-colors"
                            >
                                Beranda
                            </Link>

                            <Link
                                to="/buyer/recommendations"
                                className="hover:text-[#361F1A] transition-colors"
                            >
                                Rekomendasi
                            </Link>

                            <Link
                                to="/buyer/orders"
                                className="hover:text-[#361F1A] transition-colors"
                            >
                                Pesanan
                            </Link>

                            <Link
                                to="/buyer/profile"
                                className="hover:text-[#361F1A] transition-colors"
                            >
                                Profil
                            </Link>

                        </div>
                    </div>

                    {/* Komitmen Sirkular */}
                    <div>
                        <h3 className="text-sm font-semibold mb-4">
                            KOMITMEN SIRKULAR
                        </h3>

                        <div className="flex items-start gap-3">

                            <div className="w-10 h-10 rounded-full bg-[#E5EAD9] flex items-center justify-center shrink-0">
                                <Leaf
                                    size={21}
                                    className="text-[#527044]"
                                />
                            </div>

                            <div>
                                <p className="text-sm font-semibold mb-1">
                                    Mendukung SDGs 12
                                </p>

                                <p className="text-sm leading-relaxed text-[#75635C]">
                                    Konsumsi dan produksi yang
                                    bertanggung jawab melalui
                                    pemanfaatan kembali ampas kopi.
                                </p>
                            </div>

                        </div>
                    </div>

                </div>

                {/* Copyright */}
                <div className="border-t border-[#DFD0C1] mt-8 pt-5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-[#75635C]">

                    <p>
                        © {new Date().getFullYear()} EcoBrew.
                        All rights reserved.
                    </p>

                    <p>
                        Dari ampas kopi, untuk masa depan yang lebih baik.
                    </p>

                </div>

            </div>
        </footer>
    )
}
