import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

const navigation = [
    { label: 'Tentang Kami', href: '#tentang' },
    { label: 'Cara Kerja', href: '#cara-kerja' },
    { label: 'FAQ', href: '#faq' },
]

function PublicNavbar({ activePage = 'landing' }) {
    const [menuOpen, setMenuOpen] = useState(false)

    function closeMenu() {
        setMenuOpen(false)
    }

    return (
        <header className="sticky top-0 z-50 border-b border-[#EFE5DA] bg-[#FFF9F3]/95 backdrop-blur">
            <div className="mx-auto flex min-h-[76px] max-w-[1440px] items-center justify-between gap-5 px-5 sm:px-8 lg:px-12">

                {/* Logo */}
                <Link to="/" className="flex shrink-0 items-center gap-2">
                    <img
                        src="/images/ecobrew-logo.png"
                        alt="Logo EcoBrew"
                        className="h-10 w-10 object-contain"
                    />
                    <span className="text-xl font-extrabold tracking-tight text-[#38251F]">
                        EcoBrew
                    </span>
                </Link>

                {/* Navigasi */}
                <nav className="hidden items-center gap-8 md:flex">
                    {navigation.map((item) => (
                        <a
                            key={item.href}
                            href={
                                activePage === 'landing'
                                    ? item.href
                                    : `/${item.href}`
                            }
                            className="text-xs font-semibold text-[#66564D] transition hover:text-[#31543A]"
                        >
                            {item.label}
                        </a>
                    ))}
                </nav>

                {/* Tombol autentikasi */}
                <div className="hidden shrink-0 items-center gap-3 sm:flex">
                    <Link
                        to="/login"
                        aria-current={activePage === 'login' ? 'page' : undefined}
                        className={`rounded-full px-4 py-2.5 text-xs font-semibold transition ${
                            activePage === 'login'
                                ? 'bg-[#F3EADF] text-[#4E342E]'
                                : 'text-[#4E342E] hover:bg-[#F3EADF]'
                        }`}
                    >
                        Masuk
                    </Link>

                    <Link
                        to="/register"
                        aria-current={activePage === 'register' ? 'page' : undefined}
                        className="rounded-full bg-[#4E342E] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#38251F]"
                    >
                        Daftar
                    </Link>
                </div>

                {/* Mobile Menu */}
                <button
                    type="button"
                    onClick={() => setMenuOpen((open) => !open)}
                    aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
                    aria-expanded={menuOpen}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E9DED2] text-[#4E342E] md:hidden"
                >
                    {menuOpen ? <X size={19} /> : <Menu size={19} />}
                </button>
            </div>

            {/* Dropdown Mobile */}
            {menuOpen && (
                <div className="border-t border-[#EFE5DA] bg-[#FFF9F3] px-5 py-4 md:hidden">
                    <nav className="flex flex-col gap-1">
                        {navigation.map((item) => (
                            <a
                                key={item.href}
                                href={
                                    activePage === 'landing'
                                        ? item.href
                                        : `/${item.href}`
                                }
                                onClick={closeMenu}
                                className="rounded-lg px-3 py-3 text-sm font-medium text-[#66564D] hover:bg-[#F3EADF]"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EFE5DA] pt-4">
                        <Link
                            to="/login"
                            onClick={closeMenu}
                            className="rounded-xl border border-[#DCCFC2] px-4 py-3 text-center text-sm font-semibold text-[#4E342E]"
                        >
                            Masuk
                        </Link>

                        <Link
                            to="/register"
                            onClick={closeMenu}
                            className="rounded-xl bg-[#4E342E] px-4 py-3 text-center text-sm font-semibold text-white"
                        >
                            Daftar
                        </Link>
                    </div>
                </div>
            )}
        </header>
    )
}

export default PublicNavbar
