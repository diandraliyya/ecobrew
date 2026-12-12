import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

function SellerPageHeader({
    current,
    title,
    description,
    action,
}) {
    return (
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

            {/* Breadcrumb dan judul */}
            <div className="min-w-0">
                <nav
                    aria-label="Breadcrumb"
                    className="mb-2 flex items-center gap-2 text-xs font-medium text-[#A18F82]"
                >
                    <Link
                        to="/seller/dashboard"
                        className="transition hover:text-[#4E342E]"
                    >
                        Penjual
                    </Link>

                    <ChevronRight size={13} />

                    <span
                        className="text-[#79564B]"
                        aria-current="page"
                    >
                        {current}
                    </span>
                </nav>

                <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#361F1A]">
                    {title}
                </h1>

                {description && (
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-[#95867B]">
                        {description}
                    </p>
                )}
            </div>

            {/* Tombol aksi */}
            {action && (
                <div className="shrink-0 self-start sm:self-end">
                    {action}
                </div>
            )}
        </div>
    )
}

export default SellerPageHeader
