// Ikon inline (tanpa dependensi). Semua mewarisi warna lewat currentColor.
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const Svg = ({ size = 16, children, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...base} {...p}>{children}</svg>
);

export const LogoutIcon = (p) => (<Svg {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></Svg>);
export const UserIcon = (p) => (<Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Svg>);
export const StoreIcon = (p) => (<Svg {...p}><path d="M3 9l1.5-5h15L21 9" /><path d="M4 9v11h16V9" /><path d="M9 20v-6h6v6" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /></Svg>);
export const RecycleIcon = (p) => (<Svg {...p}><path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.6L5 13" /><path d="m11 19 5.5-.01a1.8 1.8 0 0 0 1.6-2.7L16 12" /><path d="m8 5.5 1.6-2.6a1.8 1.8 0 0 1 3.1 0L14 5" /><path d="m3 14 2-1.5L6.5 15" /><path d="m21 14-2.2-1.5-1.3 2.5" /><path d="m11 8 1-2 2 1" /></Svg>);
export const CheckCircleIcon = (p) => (<Svg {...p}><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></Svg>);
export const CheckIcon = (p) => (<Svg {...p}><path d="m5 12.5 4.5 4.5L19 7" /></Svg>);
export const ArrowRightIcon = (p) => (<Svg {...p}><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></Svg>);
export const ChevronLeftIcon = (p) => (<Svg {...p}><path d="m15 6-6 6 6 6" /></Svg>);
export const ChevronRightIcon = (p) => (<Svg {...p}><path d="m9 6 6 6-6 6" /></Svg>);
export const EyeIcon = (p) => (<Svg {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>);
export const SearchIcon = (p) => (<Svg {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>);
export const FilterIcon = (p) => (<Svg {...p}><path d="M3 5h18l-7 8v6l-4-2v-4L3 5Z" /></Svg>);
export const LeafIcon = (p) => (<Svg {...p}><path d="M11 20A7 7 0 0 1 4 13c0-6 7-9 16-10 0 9-3 17-9 17Z" /><path d="M4 20c3-5 6-8 11-11" /></Svg>);
export const CoffeeIcon = (p) => (<Svg {...p}><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z" /><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" /><path d="M8 3v2M12 3v2" /></Svg>);
export const PieIcon = (p) => (<Svg {...p}><path d="M12 3v9h9" /><path d="M20.5 15A9 9 0 1 1 9 3.5" /></Svg>);
export const RingIcon = (p) => (<Svg {...p}><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 8 8" /></Svg>);
export const XIcon = (p) => (<Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>);
export const MapPinIcon = (p) => (<Svg {...p}><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z" /><circle cx="12" cy="9" r="2.5" /></Svg>);
export const ListIcon = (p) => (<Svg {...p}><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></Svg>);
