import { Link } from 'react-router-dom'
import {
    ArrowRight, ArrowUpRight, BadgeCheck, CheckCircle2,
    ChevronDown, Coffee, HandHeart, Leaf,
    MessageCircle, Package, Recycle, ShieldCheck,
    Sprout, Store, Wheat,
} from 'lucide-react'
import PublicNavbar from '../components/layout/PublicNavbar'

const processSteps = [
    {
        number: '01',
        icon: Store,
        title: 'Kafe Mendaftarkan Ampas',
        description: 'Penjual membuat listing dengan informasi jenis, kondisi, jumlah, dan jadwal ketersediaan ampas kopi.',
        note: 'Mudah dan terjadwal',
    },
    {
        number: '02',
        icon: Package,
        title: 'Temukan yang Tepat',
        description: 'Pembeli mencari listing atau menggunakan rekomendasi sesuai kebutuhan dan tujuan pemanfaatan.',
        note: 'Rekomendasi relevan',
    },
    {
        number: '03',
        icon: MessageCircle,
        title: 'Ajukan Permintaan Ambil',
        description: 'Pembeli mengajukan jumlah dan waktu pengambilan, lalu berkoordinasi dengan penjual.',
        note: 'Waktu fleksibel',
    },
    {
        number: '04',
        icon: CheckCircle2,
        title: 'Serah Terima & Verifikasi',
        description: 'Penjual dan pembeli menyelesaikan serah terima sehingga penyaluran dapat tercatat.',
        note: 'Transaksi tercatat',
    },
]

const reuseExamples = [
    {
        icon: Sprout,
        category: 'PERTANIAN ORGANIK',
        title: 'Media Tanam & Pupuk Kompos',
        description: 'Ampas kopi dapat dimanfaatkan sebagai bahan campuran kompos untuk mendukung pengolahan bahan organik.',
        tag: 'Kompos & nutrisi tanah',
        tone: 'bg-[#E8F0E4] text-[#426344]',
    },
    {
        icon: Wheat,
        category: 'BUDIDAYA',
        title: 'Media Budidaya Jamur',
        description: 'Dengan pengolahan yang sesuai, ampas kopi berpotensi dimanfaatkan sebagai salah satu bahan media budidaya jamur.',
        tag: 'Pemanfaatan alternatif',
        tone: 'bg-[#F4E9D9] text-[#89664A]',
    },
    {
        icon: Recycle,
        category: 'PRODUK TURUNAN',
        title: 'Biochar & Produk Kreatif',
        description: 'Ampas kopi juga berpotensi diolah lebih lanjut menjadi biochar maupun bahan untuk produk bernilai tambah.',
        tag: 'Nilai tambah material',
        tone: 'bg-[#F5E7E2] text-[#956050]',
    },
]

const faqs = [
    {
        question: 'Apakah ampas kopi di EcoBrew gratis atau berbayar?',
        answer: 'Keduanya tersedia. Penjual dapat memilih skema gratis atau berbayar ringan pada listing. Informasi kontribusi akan ditampilkan agar pembeli dapat mempertimbangkannya sebelum mengajukan permintaan.',
    },
    {
        question: 'Bagaimana cara memastikan ampas kopi tidak tercampur?',
        answer: 'Setiap listing memuat informasi tingkat pemilahan dan kondisi ampas, misalnya murni atau campuran serta basah atau kering. Pembeli juga dapat berkoordinasi dengan penjual melalui fitur chat sebelum pengambilan.',
    },
    {
        question: 'Siapa yang melakukan penjemputan ampas kopi?',
        answer: 'Penjual dan pembeli mengatur proses serah terima bersama. Jadwal dan titik pengambilan dikoordinasikan melalui informasi pesanan dan chat di EcoBrew.',
    },
    {
        question: 'Bagaimana jika kedai kopi menghasilkan ampas dalam jumlah sedikit?',
        answer: 'Penjual tetap dapat mencatat ketersediaan ampas berdasarkan jumlah dan pola pengumpulan yang dimiliki, baik rutin harian maupun per batch.',
    },
    {
        question: 'Apakah ampas kopi bisa langsung ditaburkan ke tanaman?',
        answer: 'Tidak selalu. Pemanfaatan ampas kopi perlu disesuaikan dengan tujuan dan proses pengolahannya. Untuk kompos, misalnya, ampas perlu dicampurkan dan diproses bersama bahan organik lain secara tepat.',
    },
]

function SectionHeading({
    eyebrow,
    title,
    description,
    centered = false,
    className = '',
}) {
    const alignment = centered
        ? 'mx-auto mb-10 max-w-2xl text-center'
        : 'mb-9 max-w-2xl'

    return (
        <div className={`${alignment} ${className}`.trim()}>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#71866B]">
                {eyebrow}
            </p>
            <h2 className="text-2xl font-bold leading-tight tracking-tight text-[#38251F] sm:text-3xl">
                {title}
            </h2>
            {description && (
                <p className="mt-3 text-sm leading-6 text-[#81736B] sm:text-base">
                    {description}
                </p>
            )}
        </div>
    )
}

function LandingPage() {

    return (
        <div className="min-h-screen scroll-smooth bg-[#FFF9F3] font-sans text-[#38251F]">

            {/* NAVBAR */}
            <PublicNavbar activePage="landing" />

            <main>

                {/* HERO */}
                <section
                    id="beranda"
                    className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:px-12 lg:py-20"
                >
                    <div>
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#EAD9C9] bg-[#F8EDE1] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8C6652]">
                            <Leaf size={13} />
                            Ekosistem sirkular ampas kopi
                        </div>

                        <h1 className="max-w-3xl text-[2.55rem] font-extrabold leading-[1.12] tracking-[-0.045em] text-[#38251F] sm:text-5xl lg:text-[3.55rem]">
                            Ubah Ampas Kopi Menjadi Sumber Daya Bernilai dan Berkelanjutan
                        </h1>

                        <p className="mt-5 max-w-2xl text-sm leading-7 text-[#7B6C63] sm:text-base">
                            EcoBrew mempertemukan kedai kopi lokal dengan UMKM, petani, pengrajin, dan pegiat pemanfaatan kembali untuk mengolah residu kopi berkualitas secara mudah, hangat, dan transparan.
                        </p>

                        <div className="mt-7 flex flex-wrap gap-3">
                            <Link
                                to="/login"
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4E342E] px-5 py-3.5 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#38251F]"
                            >
                                Mulai Jelajahi EcoBrew
                                <ArrowRight size={15} />
                            </Link>

                            <a
                                href="#cara-kerja"
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E4D8CC] bg-white/70 px-5 py-3.5 text-xs font-bold text-[#5B4940] transition hover:bg-white"
                            >
                                <Recycle size={15} />
                                Pelajari Alur Sirkular
                            </a>
                        </div>

                        <div className="mt-10 grid max-w-xl grid-cols-3 gap-4 border-t border-[#EDE2D7] pt-6">
                            <div>
                                <p className="text-2xl font-extrabold tracking-tight text-[#3D2A23]">2</p>
                                <p className="mt-1 text-[10px] leading-4 text-[#8A7A70] sm:text-xs">
                                    Peran utama dalam ekosistem
                                </p>
                            </div>
                            <div>
                                <p className="text-2xl font-extrabold tracking-tight text-[#3D2A23]">4</p>
                                <p className="mt-1 text-[10px] leading-4 text-[#8A7A70] sm:text-xs">
                                    Tahap penyaluran terarah
                                </p>
                            </div>
                            <div>
                                <p className="text-2xl font-extrabold tracking-tight text-[#3D2A23]">SDG 12</p>
                                <p className="mt-1 text-[10px] leading-4 text-[#8A7A70] sm:text-xs">
                                    Konsumsi dan produksi bertanggung jawab
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="relative mx-auto w-full max-w-[620px]">
                        <div className="absolute -right-5 -top-5 h-32 w-32 rounded-full bg-[#E5EEDC] blur-2xl" />
                        <div className="absolute -bottom-6 -left-5 h-36 w-36 rounded-full bg-[#F1DCC8] blur-2xl" />

                        <div className="relative rounded-[2rem] border border-white bg-white p-3 shadow-[0_22px_65px_rgba(75,53,39,0.12)]">
                            <div className="overflow-hidden rounded-[1.5rem] bg-[#E8E1D5]">
                                <img
                                    src="/images/login-hero.png"
                                    alt="Ampas kopi yang dapat dimanfaatkan kembali"
                                    className="h-[260px] w-full object-cover sm:h-[340px]"
                                />
                            </div>

                            <div className="px-3 pb-2 pt-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8C7768]">
                                            Siklus sirkular EcoBrew
                                        </p>
                                        <p className="mt-1 text-sm font-bold text-[#49352C]">
                                            Satu residu, banyak kemungkinan
                                        </p>
                                    </div>
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF1E6] text-[#426344]">
                                        <Recycle size={18} />
                                    </div>
                                </div>

                                <div className="mt-4 grid grid-cols-3 gap-2">
                                    {[
                                        { icon: Coffee, label: 'Kafe Lokal', sub: 'Ampas segar' },
                                        { icon: BadgeCheck, label: 'Terverifikasi', sub: 'Informasi jelas' },
                                        { icon: Sprout, label: 'Karya Baru', sub: 'Produk bernilai' },
                                    ].map((item) => {
                                        const Icon = item.icon
                                        return (
                                            <div
                                                key={item.label}
                                                className="rounded-xl bg-[#F8F3EC] px-2 py-3 text-center"
                                            >
                                                <Icon
                                                    className="mx-auto mb-1.5 text-[#557052]"
                                                    size={17}
                                                />
                                                <p className="text-[10px] font-bold text-[#514238]">
                                                    {item.label}
                                                </p>
                                                <p className="mt-0.5 text-[9px] text-[#99887B]">
                                                    {item.sub}
                                                </p>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* TENTANG / MISI */}
                <section
                    id="tentang"
                    className="scroll-mt-24 bg-[#F3EBDD] py-16 sm:py-20"
                >
                    <div className="mx-auto grid max-w-[1440px] items-center gap-9 px-5 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:px-12">

                        <div className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#244A35] via-[#456B48] to-[#82966B] p-7 text-white shadow-lg sm:min-h-[390px] sm:p-10">
                            <div className="absolute -right-14 -top-16 h-64 w-64 rounded-full border border-white/20" />
                            <div className="absolute -right-4 -top-6 h-44 w-44 rounded-full border border-white/20" />
                            <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-[#D5E2C1]/10 blur-2xl" />

                            <div className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E1EAD7]">
                                <Leaf size={14} /> Misi EcoBrew
                            </div>

                            <div className="relative max-w-md">
                                <Recycle size={42} strokeWidth={1.3} className="mb-5 text-[#E2EBD5]" />
                                <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                                    Mengembalikan nilai ampas kopi untuk masa depan yang lebih hijau.
                                </h2>
                                <p className="mt-4 max-w-sm text-sm leading-6 text-white/80">
                                    Menghubungkan penghasil ampas kopi dengan pihak yang mampu mengolahnya kembali menjadi sumber daya yang bermanfaat.
                                </p>
                            </div>

                            <div className="relative mt-8 flex items-center gap-2 text-xs font-semibold text-[#F1F5E9]">
                                <Sprout size={16} />
                                Mengurangi residu, membuka peluang pemanfaatan
                            </div>
                        </div>

                        <div>
                            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#71866B]">
                                Kisah dan misi kami
                            </p>

                            <h2 className="text-2xl font-bold leading-tight tracking-tight text-[#38251F] sm:text-3xl">
                                Membangun Jembatan Kebaikan untuk Bumi dari Secangkir Kopi Anda
                            </h2>

                            <p className="mt-4 text-sm leading-7 text-[#77675D]">
                                Setiap hari, aktivitas kedai kopi menghasilkan ampas yang masih memiliki potensi untuk dimanfaatkan. EcoBrew hadir sebagai penghubung antara kedai kopi sebagai penghasil ampas dan mitra yang membutuhkan bahan baku untuk kegiatan produktif.
                            </p>

                            <p className="mt-3 text-sm leading-7 text-[#77675D]">
                                Melalui informasi listing yang lebih terstruktur, koordinasi pengambilan, dan rekomendasi pemanfaatan, EcoBrew mendorong proses penyaluran yang lebih mudah, terarah, dan transparan.
                            </p>

                            <div className="mt-6 grid gap-3 sm:grid-cols-2">
                                <div className="rounded-2xl border border-[#E8DDCF] bg-white/75 p-5">
                                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF1E6] text-[#48684A]">
                                        <Recycle size={19} />
                                    </div>
                                    <h3 className="text-sm font-bold text-[#45342B]">
                                        Zero Waste Mindset
                                    </h3>
                                    <p className="mt-2 text-xs leading-5 text-[#84766C]">
                                        Mendorong pemanfaatan kembali residu kopi agar tidak langsung berakhir sebagai sampah.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-[#E8DDCF] bg-white/75 p-5">
                                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6E8D9] text-[#8C6348]">
                                        <HandHeart size={19} />
                                    </div>
                                    <h3 className="text-sm font-bold text-[#45342B]">
                                        Kemitraan Nyata
                                    </h3>
                                    <p className="mt-2 text-xs leading-5 text-[#84766C]">
                                        Mempertemukan kedai kopi, UMKM, petani, komunitas, dan pengolah lokal.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* PERAN PENGGUNA */}
                <section id="peran" className="scroll-mt-24 py-16 sm:py-20">
                    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
                        <SectionHeading
                            eyebrow="Peran ekosistem"
                            title="Satu Platform, Dua Peran yang Saling Melengkapi"
                            description="Baik Anda yang menyediakan ampas kopi harian maupun yang mengolahnya kembali, EcoBrew memudahkan setiap langkah pemanfaatannya."
                            centered
                        />

                        <div className="grid gap-5 lg:grid-cols-2">

                            {/* SELLER */}
                            <article className="rounded-[1.75rem] border border-[#E9DED2] bg-[#F8EFE5] p-6 sm:p-8">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3D9D0] text-[#875747]">
                                        <Coffee size={23} />
                                    </div>
                                    <span className="rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-semibold text-[#846D5D]">
                                        Untuk Coffee Shop & Roastery
                                    </span>
                                </div>

                                <h3 className="mt-5 text-xl font-bold text-[#3D2A23]">
                                    Bagi Kedai Kopi & Barista
                                </h3>

                                <p className="mt-3 text-sm leading-6 text-[#79695F]">
                                    Kelola residu ampas kopi harian tanpa repot menumpuk di tempat sampah. Catat ketersediaan, kondisi, dan jadwal pengambilan agar terhubung dengan mitra yang siap memanfaatkannya.
                                </p>

                                <ul className="mt-5 space-y-2.5 text-xs text-[#66564D]">
                                    {[
                                        'Pencatatan volume ampas harian dalam hitungan detik.',
                                        'Jadwal pengambilan terorganisasi dan fleksibel.',
                                        'Lacak penyaluran ampas melalui riwayat transaksi.',
                                    ].map((text) => (
                                        <li key={text} className="flex items-start gap-2">
                                            <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#527452]" />
                                            {text}
                                        </li>
                                    ))}
                                </ul>

                                <Link
                                    to="/register"
                                    className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4E342E] px-5 py-3.5 text-xs font-bold text-white transition hover:bg-[#38251F]"
                                >
                                    Daftarkan Kedai Saya <ArrowRight size={15} />
                                </Link>
                            </article>

                            {/* BUYER */}
                            <article className="rounded-[1.75rem] border border-[#DCE7D8] bg-[#EEF3E9] p-6 sm:p-8">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8E8D4] text-[#3F6947]">
                                        <Sprout size={23} />
                                    </div>
                                    <span className="rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-semibold text-[#58735A]">
                                        Untuk Pemanfaat & Pengolah
                                    </span>
                                </div>

                                <h3 className="mt-5 text-xl font-bold text-[#304A35]">
                                    Bagi UMKM, Petani & Pecinta Tanaman
                                </h3>

                                <p className="mt-3 text-sm leading-6 text-[#687A68]">
                                    Temukan ampas kopi berdasarkan kondisi dan kebutuhan pengolahan. Pilih listing yang sesuai untuk kompos, budidaya, atau pemanfaatan kreatif lainnya.
                                </p>

                                <ul className="mt-5 space-y-2.5 text-xs text-[#536B55]">
                                    {[
                                        'Pencarian berdasarkan kondisi dan jenis pemilahan.',
                                        'Rekomendasi pemanfaatan sesuai tujuan penggunaan.',
                                        'Ajukan permintaan dan atur jadwal pengambilan.',
                                    ].map((text) => (
                                        <li key={text} className="flex items-start gap-2">
                                            <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#527452]" />
                                            {text}
                                        </li>
                                    ))}
                                </ul>

                                <Link
                                    to="/register"
                                    className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#244A35] px-5 py-3.5 text-xs font-bold text-white transition hover:bg-[#193A29]"
                                >
                                    Cari Ampas Kopi <ArrowRight size={15} />
                                </Link>
                            </article>
                        </div>
                    </div>
                </section>

                {/* CARA KERJA */}
                <section
                    id="cara-kerja"
                    className="scroll-mt-24 bg-[#F3EBDD] py-16 sm:py-20"
                >
                    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
                        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
                            <SectionHeading
                                eyebrow="Langkah sederhana"
                                title="Bagaimana EcoBrew Bekerja"
                                description="Alur penyaluran yang dirancang agar lebih mudah, transparan, dan bermanfaat bagi setiap pihak."
                                className="mb-0"
                            />

                            <div className="mb-9 hidden items-center gap-2 rounded-full bg-white/80 px-3 py-2 text-[10px] font-semibold text-[#6B7E61] sm:inline-flex">
                                <ShieldCheck size={14} /> Alur terkoordinasi
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {processSteps.map((step) => {
                                const Icon = step.icon

                                return (
                                    <article
                                        key={step.number}
                                        className="flex min-h-[245px] flex-col rounded-2xl border border-[#EAE0D5] bg-white p-5 shadow-[0_5px_18px_rgba(70,49,34,0.04)]"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EDE3] text-xs font-extrabold text-[#725647]">
                                                {step.number}
                                            </span>
                                            <Icon size={19} className="text-[#71866B]" />
                                        </div>

                                        <h3 className="mt-6 text-sm font-bold text-[#44332A]">
                                            {step.title}
                                        </h3>

                                        <p className="mt-2 flex-1 text-xs leading-5 text-[#88796F]">
                                            {step.description}
                                        </p>

                                        <div className="mt-5 flex items-center gap-1.5 text-[10px] font-semibold text-[#71866B]">
                                            <CheckCircle2 size={12} />
                                            {step.note}
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    </div>
                </section>

                {/* CONTOH PEMANFAATAN */}
                <section id="manfaat" className="scroll-mt-24 py-16 sm:py-20">
                    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
                        <SectionHeading
                            eyebrow="Potensi manfaat"
                            title="Karya Indah dari Ampas Kopi Daur Ulang"
                            description="Ampas kopi dapat memiliki nilai guna baru ketika dipilah dan diolah dengan cara yang sesuai."
                            centered
                        />

                        <div className="grid gap-5 md:grid-cols-3">
                            {reuseExamples.map((item) => {
                                const Icon = item.icon

                                return (
                                    <article
                                        key={item.title}
                                        className="overflow-hidden rounded-2xl border border-[#EAE0D5] bg-white shadow-[0_8px_24px_rgba(70,49,34,0.05)]"
                                    >
                                        <div className={`flex h-40 items-center justify-center ${item.tone}`}>
                                            <div className="flex h-24 w-24 items-center justify-center rounded-full border border-current/15 bg-white/45">
                                                <Icon size={48} strokeWidth={1.25} />
                                            </div>
                                        </div>

                                        <div className="p-5">
                                            <p className="text-[9px] font-bold tracking-[0.15em] text-[#8B796C]">
                                                {item.category}
                                            </p>

                                            <h3 className="mt-2 text-base font-bold text-[#45342B]">
                                                {item.title}
                                            </h3>

                                            <p className="mt-2 min-h-[60px] text-xs leading-5 text-[#84766C]">
                                                {item.description}
                                            </p>

                                            <div className="mt-4 flex items-center justify-between border-t border-[#F0E8DF] pt-3">
                                                <span className="text-[10px] font-semibold text-[#71866B]">
                                                    {item.tag}
                                                </span>
                                                <Leaf size={14} className="text-[#71866B]" />
                                            </div>
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    </div>
                </section>

                {/* FAQ */}
                <section
                    id="faq"
                    className="scroll-mt-24 bg-[#F5EBDD] py-16 sm:py-20"
                >
                    <div className="mx-auto max-w-[900px] px-5 sm:px-8">
                        <SectionHeading
                            eyebrow="Bantuan & panduan"
                            title="Pertanyaan yang Sering Diajukan"
                            description="Temukan jawaban singkat seputar pemanfaatan ampas kopi dan penggunaan EcoBrew."
                            centered
                        />

                        <div className="space-y-3">
                            {faqs.map((faq) => (
                                <details
                                    key={faq.question}
                                    className="group rounded-xl border border-[#EAE0D5] bg-white px-5 py-4 shadow-[0_3px_12px_rgba(70,49,34,0.03)]"
                                >
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#49372E] marker:hidden">
                                        {faq.question}
                                        <ChevronDown
                                            size={17}
                                            className="shrink-0 text-[#8B7769] transition group-open:rotate-180"
                                        />
                                    </summary>

                                    <p className="max-w-3xl pt-3 pr-7 text-xs leading-6 text-[#81736B]">
                                        {faq.answer}
                                    </p>
                                </details>
                            ))}
                        </div>

                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/65 p-5 sm:px-7">
                            <div>
                                <p className="text-sm font-bold text-[#49372E]">
                                    Punya pertanyaan lain seputar inisiatif ini?
                                </p>
                                <p className="mt-1 text-xs text-[#8A7A70]">
                                    Mulai bergabung dan temukan cara memanfaatkan ampas kopi bersama EcoBrew.
                                </p>
                            </div>

                            <Link
                                to="/register"
                                className="inline-flex items-center gap-2 rounded-lg bg-[#4E342E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#38251F]"
                            >
                                Hubungi / Bergabung <ArrowUpRight size={14} />
                            </Link>
                        </div>
                    </div>
                </section>

                {/* CTA */}
                <section className="px-5 py-14 sm:px-8 sm:py-20 lg:px-12">
                    <div className="relative mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-7 overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#3E2923] to-[#62463A] px-7 py-10 text-white shadow-[0_16px_45px_rgba(60,39,31,0.16)] sm:px-10 lg:flex-row lg:items-center lg:px-14 lg:py-12">
                        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
                        <div className="absolute -right-2 -top-10 h-52 w-52 rounded-full border border-white/10" />

                        <div className="relative max-w-2xl">
                            <p className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E6CDB8]">
                                <Leaf size={13} /> Mari bergabung hari ini
                            </p>

                            <h2 className="text-2xl font-bold leading-tight sm:text-3xl">
                                Jadikan Setiap Seduhan Kopi Berkah Berkelanjutan
                            </h2>

                            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">
                                Daftarkan diri sebagai mitra dan mulai hubungkan ampas kopi dengan peluang pemanfaatan baru bersama EcoBrew.
                            </p>
                        </div>

                        <div className="relative flex w-full flex-wrap gap-3 lg:w-auto lg:shrink-0">
                            <Link
                                to="/register"
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-xs font-bold text-[#4E342E] transition hover:bg-[#F4EBDD] sm:flex-none"
                            >
                                Daftar Sekarang Gratis <ArrowRight size={15} />
                            </Link>

                            <Link
                                to="/login"
                                className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/25 px-5 py-3.5 text-xs font-bold text-white transition hover:bg-white/10 sm:flex-none"
                            >
                                Masuk ke EcoBrew
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            {/* FOOTER */}
            <footer className="border-t border-[#EFE4D8] bg-[#F7EFE4]">
                <div className="mx-auto grid max-w-[1440px] gap-9 px-5 py-10 sm:px-8 md:grid-cols-[1.5fr_0.7fr_1fr] lg:px-12">
                    <div>
                        <Link to="/" className="inline-flex items-center gap-2">
                            <img
                                src="/images/ecobrew-logo.png"
                                alt=""
                                className="h-9 w-9 object-contain"
                            />
                            <span className="text-lg font-extrabold text-[#38251F]">
                                EcoBrew
                            </span>
                        </Link>

                        <p className="mt-3 max-w-sm text-xs leading-6 text-[#81736B]">
                            Platform pengelolaan ampas kopi yang menghubungkan penghasil dan pemanfaat untuk mendukung pemanfaatan kembali dan ekonomi sirkular.
                        </p>
                    </div>

                    <div>
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#806C5E]">
                            Navigasi cepat
                        </h3>

                        <div className="mt-4 flex flex-col items-start gap-3 text-xs text-[#6F5D52]">
                            <a href="#tentang" className="hover:text-[#31543A]">Tentang Kami</a>
                            <a href="#cara-kerja" className="hover:text-[#31543A]">Cara Kerja</a>
                            <a href="#faq" className="hover:text-[#31543A]">FAQ</a>
                            <Link to="/login" className="hover:text-[#31543A]">Masuk</Link>
                        </div>
                    </div>

                    <div>
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#806C5E]">
                            Komitmen berkelanjutan
                        </h3>

                        <div className="mt-4 flex gap-3 rounded-xl bg-[#F1E7D9] p-4">
                            <Leaf size={17} className="mt-0.5 shrink-0 text-[#426344]" />
                            <p className="text-xs leading-5 text-[#74665B]">
                                Mendukung pemanfaatan kembali sumber daya dan SDG 12: Responsible Consumption and Production.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-[#EDE2D6] px-5 py-5 text-[10px] text-[#897A70] sm:px-8 lg:px-12">
                    <p>
                        © {new Date().getFullYear()} EcoBrew. Seluruh hak cipta dilindungi.
                    </p>
                    <p className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#82A77A]" />
                        Mendukung ekonomi sirkular
                    </p>
                </div>
            </footer>
        </div>
    )
}

export default LandingPage
