import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

function AuthNavbar({ page = 'login' }) {
  const isLogin = page === 'login'

  return (
    <header className="border-b border-[#EFE6DE] bg-[#FFF9F3]">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <img
            src="/images/ecobrew-logo.png"
            alt="Logo EcoBrew"
            className="h-8 w-8 object-contain"
          />
          <span className="text-lg font-bold text-[#361F1A]">
            EcoBrew
          </span>
        </Link>

        {/* Navigasi kanan */}
        <div className="flex items-center gap-5">
          <Link
            to="/"
            className="text-sm font-medium text-[#81736B] transition hover:text-[#361F1A]"
          >
            Kembali
          </Link>

          <Link
            to={isLogin ? '/register' : '/login'}
            className="inline-flex items-center gap-2 rounded-full bg-[#4E342E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#38251F]"
          >
            {isLogin ? 'Daftar Akun' : 'Masuk'}

            {isLogin && <ArrowRight size={15} />}
          </Link>
        </div>

      </div>
    </header>
  )
}

export default AuthNavbar
