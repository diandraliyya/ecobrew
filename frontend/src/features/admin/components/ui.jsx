import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ACCOUNT_STATUS, LISTING_STATUS, ROLE_LABEL } from '../constants';
import { ChevronLeftIcon, ChevronRightIcon, StoreIcon, UserIcon, XIcon } from './icons';

/* ---------- Card & heading ---------- */
export function Card({ className = '', children, ...p }) {
  return (
    <section className={`rounded-[12px] bg-white p-10 shadow-[0_1px_1px_rgba(0,0,0,0.05)] ${className}`} {...p}>
      {children}
    </section>
  );
}

export function SectionHeading({ dot = 'bg-[#79564b]', title, subtitle, action, icon }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className={`size-[10px] rounded-full ${dot}`} />
          <h2 className="text-[24px] font-semibold leading-8 tracking-[-0.24px] text-[#361f1a]">{title}</h2>
        </div>
        {subtitle && <p className="text-[13px] leading-[18px] text-[#504442]">{subtitle}</p>}
      </div>
      {icon && (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-[#f6ede0] text-[#504442]">{icon}</div>
      )}
      {action}
    </div>
  );
}

/* ---------- Badges ---------- */
export function StatusBadge({ status, map = ACCOUNT_STATUS }) {
  const s = map[status] ?? { label: status ?? '-', bg: 'bg-[#eae1d5]', text: 'text-[#504442]', dot: 'bg-[#827471]' };
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-[10px] py-1 text-[11px] font-medium tracking-[0.33px] leading-[14px] ${s.bg} ${s.text}`}>
      <span className={`size-[6px] rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}
export const ListingStatusBadge = ({ status }) => <StatusBadge status={status} map={LISTING_STATUS} />;

export function RoleBadge({ role }) {
  const color = role === 'seller' ? 'text-[#361f1a]' : 'text-[#79564b]';
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full bg-[#f0e7db] px-[10px] py-[2px] text-[11px] font-medium tracking-[0.33px] leading-[14px] ${color}`}>
      {ROLE_LABEL[role] ?? role}
    </span>
  );
}

export function Chip({ children, tone = 'neutral' }) {
  const tones = {
    neutral: 'bg-[#f6ede0] text-[#504442]',
    green: 'bg-[#c6ecc7] text-[#01210a]',
  };
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-[10px] py-[2px] text-[11px] font-medium tracking-[0.33px] leading-[14px] ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function KgTag({ children }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-[4px] bg-[#fcf2e6] px-2 py-[3.5px] text-[12px] font-semibold tracking-[0.24px] leading-4 text-[#361f1a]">
      {children}
    </span>
  );
}

export function RoleAvatar({ role, size = 36 }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-[#f0e7db] text-[#504442]" style={{ width: size, height: size }}>
      {role === 'seller' ? <StoreIcon size={size * 0.4} /> : <UserIcon size={size * 0.4} />}
    </span>
  );
}

/* ---------- Buttons ---------- */
const BTN = {
  approve: 'bg-[#214127] text-white hover:bg-[#1a3320]',
  neutral: 'bg-[#f0e7db] text-[#504442] hover:bg-[#eae1d5]',
  neutralDark: 'bg-[#f0e7db] text-[#1f1b14] hover:bg-[#eae1d5]',
  primary: 'bg-[#4e342e] text-white hover:bg-[#361f1a]',
};
export function Button({ variant = 'neutral', size = 'sm', className = '', children, ...p }) {
  const sizes = {
    sm: 'px-[10px] py-[6px] text-[11px] leading-[14px] tracking-[0.33px] font-medium',
    md: 'px-4 py-2 text-[14px] leading-5 tracking-[0.14px] font-semibold',
    lg: 'px-5 py-3 text-[14px] leading-5 tracking-[0.14px] font-semibold w-full',
  };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-[8px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e342e] disabled:cursor-not-allowed disabled:opacity-50 ${BTN[variant]} ${sizes[size]} ${className}`}
      {...p}
    >
      {children}
    </button>
  );
}

/* ---------- Table ---------- */
export function Th({ children, align = 'left', className = '' }) {
  return (
    <th scope="col" className={`px-4 py-3 text-[11px] font-bold uppercase leading-[14px] tracking-[0.55px] text-[#504442] ${align === 'right' ? 'text-right' : 'text-left'} ${className}`}>
      {children}
    </th>
  );
}
export const Td = ({ children, className = '' }) => <td className={`px-4 py-4 align-middle ${className}`}>{children}</td>;

export function DataTable({ head, children, minWidth = 700 }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse" style={{ minWidth }}>
        <thead>
          <tr className="bg-[#fcf2e6] [&>th:first-child]:rounded-l-[8px] [&>th:last-child]:rounded-r-[8px]">{head}</tr>
        </thead>
        <tbody className="[&>tr+tr]:border-t [&>tr+tr]:border-[#f6ede0]">{children}</tbody>
      </table>
    </div>
  );
}

/* ---------- States ---------- */
export function LoadingBlock({ label = 'Memuat data…' }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-[14px] text-[#504442]">
      <span className="size-5 animate-spin rounded-full border-2 border-[#d4c3bf] border-t-[#4e342e]" />
      {label}
    </div>
  );
}
export function ErrorBlock({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-12 text-center">
      <p className="text-[14px] text-[#93000a]">{message}</p>
      {onRetry && <Button variant="neutralDark" size="md" onClick={onRetry}>Coba lagi</Button>}
    </div>
  );
}
export function EmptyBlock({ title, hint }) {
  return (
    <div className="flex flex-col items-center gap-1 py-14 text-center">
      <p className="text-[15px] font-semibold text-[#361f1a]">{title}</p>
      {hint && <p className="text-[13px] text-[#504442]">{hint}</p>}
    </div>
  );
}

/* ---------- Pagination ---------- */
export function Pagination({ meta, onPage, noun = 'data' }) {
  if (!meta) return null;
  const { current_page: page, last_page: last, per_page: per, total } = meta;
  const from = total === 0 ? 0 : (page - 1) * per + 1;
  const to = Math.min(page * per, total);
  const pages = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(last, page + 2); p++) pages.push(p);
  const nav = 'flex size-8 items-center justify-center rounded-[8px] text-[13px] font-medium transition-colors disabled:opacity-40';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f6ede0] px-6 py-4">
      <p className="text-[13px] text-[#504442]">Menampilkan {from}–{to} dari {total} {noun}</p>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Halaman sebelumnya" className={`${nav} bg-[#f0e7db] text-[#504442] hover:bg-[#eae1d5]`} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeftIcon size={14} />
        </button>
        {pages.map((p) => (
          <button key={p} type="button" aria-current={p === page ? 'page' : undefined} onClick={() => onPage(p)}
            className={`${nav} ${p === page ? 'bg-[#4e342e] text-white' : 'bg-[#f0e7db] text-[#504442] hover:bg-[#eae1d5]'}`}>
            {p}
          </button>
        ))}
        <button type="button" aria-label="Halaman berikutnya" className={`${nav} bg-[#f0e7db] text-[#504442] hover:bg-[#eae1d5]`} disabled={page >= last} onClick={() => onPage(page + 1)}>
          <ChevronRightIcon size={14} />
        </button>
      </div>
    </div>
  );
}

/* ---------- Filter pills ---------- */
export function PillGroup({ label, icon, options, value, onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.24px] text-[#79564b]">
        {icon}
        {label}
      </div>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-[12px] bg-[#fcf2e6] p-1">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
            className={`rounded-[8px] px-4 py-[6px] text-[13px] font-semibold leading-[18px] transition-colors ${value === o.value ? 'bg-[#4e342e] text-white' : 'text-[#504442] hover:bg-[#f0e7db]'}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, icon }) {
  return (
    <label className="relative block w-full max-w-[520px]">
      <span className="sr-only">{placeholder}</span>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="h-11 w-full rounded-[12px] border border-[#d4c3bf] bg-white pl-4 pr-11 text-[14px] text-[#1f1b14] placeholder:text-[#827471] focus:border-[#4e342e] focus:outline-none focus:ring-2 focus:ring-[#4e342e]/20" />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#504442]">{icon}</span>
    </label>
  );
}

/* ---------- Modal ---------- */
export function Modal({ open, title, onClose, children, footer, width = 480 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#361f1a]/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full overflow-y-auto rounded-[16px] bg-white p-6 shadow-xl focus:outline-none" style={{ maxWidth: width }}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-[20px] font-semibold leading-7 tracking-[-0.3px] text-[#361f1a]">{title}</h2>
          <button type="button" aria-label="Tutup" onClick={onClose} className="rounded-full p-1 text-[#504442] hover:bg-[#f0e7db]"><XIcon size={18} /></button>
        </div>
        {children}
        {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

// Dialog alasan penolakan — alasan wajib (blueprint §5.5)
export function RejectModal({ target, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = reason.trim().length >= 5;
  async function submit() {
    setBusy(true);
    try { await onSubmit(target, reason.trim()); } finally { setBusy(false); }
  }
  return (
    <Modal open={!!target} onClose={onClose} title="Tolak Permohonan Penjual"
      footer={<>
        <Button variant="neutralDark" size="md" onClick={onClose} disabled={busy}>Batal</Button>
        <Button variant="primary" size="md" onClick={submit} disabled={!valid || busy}>{busy ? 'Menyimpan…' : 'Tolak Permohonan'}</Button>
      </>}>
      <p className="mb-3 text-[14px] text-[#504442]">
        Permohonan <strong className="text-[#361f1a]">{target?.name}</strong> akan ditolak. Alasan ini disimpan di akun penjual.
      </p>
      <label className="block text-[13px] font-semibold text-[#361f1a]" htmlFor="reject-reason">Alasan penolakan</label>
      <textarea id="reject-reason" rows={4} value={reason} onChange={(e) => setReason(e.target.value)}
        className="mt-1 w-full resize-none rounded-[12px] border border-[#d4c3bf] p-3 text-[14px] focus:border-[#4e342e] focus:outline-none focus:ring-2 focus:ring-[#4e342e]/20"
        placeholder="Tuliskan alasan (minimal 5 karakter)" />
    </Modal>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  async function go() { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<>
        <Button variant="neutralDark" size="md" onClick={onClose} disabled={busy}>Batal</Button>
        <Button variant="primary" size="md" onClick={go} disabled={busy}>{busy ? 'Menyimpan…' : confirmLabel}</Button>
      </>}>
      <p className="text-[14px] leading-[22px] text-[#504442]">{message}</p>
    </Modal>
  );
}

/* ---------- Toast ---------- */
const ToastCtx = createContext({ success: () => {}, error: () => {} });
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((kind, text) => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, kind, text }]);
    setTimeout(() => setItems((l) => l.filter((i) => i.id !== id)), 4500);
  }, []);
  const api = { success: (t) => push('success', t), error: (t) => push('error', t) };
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[60] flex flex-col gap-2" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={`pointer-events-auto max-w-sm rounded-[12px] px-4 py-3 text-[14px] shadow-lg ${i.kind === 'success' ? 'bg-[#214127] text-white' : 'bg-[#93000a] text-white'}`}>
            {i.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
