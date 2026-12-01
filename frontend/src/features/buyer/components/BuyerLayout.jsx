import { Outlet } from 'react-router-dom'
import BuyerNavbar from './BuyerNavbar'
import BuyerFooter from './BuyerFooter'

export default function BuyerLayout() {
    return (
        <div className="min-h-screen flex flex-col bg-[#FFF8F2] text-[#361F1A]">

            <BuyerNavbar />

            <main className="flex-1 w-full">
                <Outlet />
            </main>

            <BuyerFooter />

        </div>
    )
}