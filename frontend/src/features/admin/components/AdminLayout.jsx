import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { LeafIcon, LogoutIcon, UserIcon } from './icons';
import { ToastProvider } from './ui';

// Taruh logo di public/logo-ecobrew.png (atau ganti path ini ke aset logo yang sudah ada di repo).
const LOGO_SRC = '/images/ecobrew-logo.png';

const NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/users', label: 'Data Pengguna' },
  { to: '/admin/listings', label: 'Data Listing' },
];

function Brand() {
  return (
    <div className="flex items-center gap-4">
      <img src={LOGO_SRC} alt="" className="size-8 object-contain" />
      <span className="text-[20px] font-semibold leading-7 tracking-[-0.5px] text-[#361f1a]">EcoBrew</span>
    </div>
  );
}

function Header() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  async function onLogout() {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Gagal logout:', error);
      alert('Gagal logout. Silakan coba lagi.');
    }
  }
  return (
    <header className="sticky top-0 z-30 bg-[rgba(255,248,242,0.9)] shadow-[0_1px_8px_rgba(78,52,46,0.05)] backdrop-blur-[12px]">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-8">
        <Brand />
        <nav aria-label="Navigasi admin" className="flex items-center gap-1 rounded-[12px] bg-[#fcf2e6] p-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) =>
                `rounded-[8px] px-4 py-[6px] text-[14px] font-semibold leading-5 tracking-[0.14px] transition-colors ${isActive ? 'bg-[#4e342e] text-white' : 'text-[#504442] hover:bg-[#f0e7db]'}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onLogout} aria-label="Keluar" title="Keluar"
            className="flex size-8 items-center justify-center rounded-full text-[#361f1a] transition-colors hover:bg-[#f0e7db]">
            <LogoutIcon size={18} />
          </button>
          <div className="flex items-center gap-2 rounded-full bg-[#fcf2e6] py-1 pl-4 pr-1">
            <span className="text-[12px] font-semibold leading-[15px] tracking-[0.24px] text-[#361f1a]">Admin</span>
            <span className="flex size-8 items-center justify-center rounded-full bg-[#361f1a] text-white shadow-[0_1px_1px_rgba(0,0,0,0.05)]"><UserIcon size={13} /></span>
          </div>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-10 bg-[#fcf2e6] shadow-[0_-1px_3px_rgba(78,52,46,0.03)]">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-8 py-10">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 flex flex-col gap-2 md:col-span-6">
            <Brand />
            <p className="max-w-[448px] text-[15px] leading-[22px] text-[#504442]">
              Platform pengelolaan ampas kopi untuk mendukung pemanfaatan kembali dan ekonomi sirkular.
            </p>
          </div>
          <div className="col-span-6 flex flex-col gap-1 md:col-span-3">
            <h2 className="pb-1 text-[12px] font-semibold uppercase leading-4 tracking-[0.6px] text-[#79564b]">Navigasi cepat</h2>
            <ul className="flex flex-col gap-[10px] py-[2px] text-[13px] leading-[18px] text-[#504442]">
              {NAV.map((n) => (<li key={n.to}><NavLink to={n.to} end={n.end} className="hover:text-[#361f1a] hover:underline">{n.label}</NavLink></li>))}
            </ul>
          </div>
          <div className="col-span-6 flex flex-col gap-2 md:col-span-3">
            <h2 className="text-[12px] font-semibold uppercase leading-4 tracking-[0.6px] text-[#79564b]">Komitmen sirkular</h2>
            <div className="flex items-start gap-2 rounded-[12px] bg-[rgba(240,231,219,0.6)] p-4 text-[#79564b]">
              <LeafIcon size={14} className="mt-[3px] shrink-0" />
              <p className="text-[13px] leading-[21px] text-[#504442]">
                Mendukung pemanfaatan kembali sumber daya dan SDGs 12: Responsible Consumption and Production.
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-[8px] bg-[rgba(240,231,219,0.4)] px-4 pb-2 pt-4 text-[13px] leading-[18px] text-[#504442]">
          © {new Date().getFullYear()} EcoBrew. Seluruh hak cipta dilindungi.
        </div>
      </div>
    </footer>
  );
}

export default function AdminLayout() {
  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-[#fff8f2] font-['Plus_Jakarta_Sans',system-ui,sans-serif] text-[#1f1b14]">
        <Header />
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-8 py-10">
          <Outlet />
        </main>
        <Footer />
      </div>
    </ToastProvider>
  );
}
