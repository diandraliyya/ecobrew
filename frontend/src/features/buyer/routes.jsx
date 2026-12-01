import BuyerLayout from './components/BuyerLayout'
import BuyerHomePage from './pages/BuyerHomePage'
import BuyerDetailListingPage from './pages/BuyerDetailListingPage'

export const buyerRoutes = {
    path: '/buyer',
    element: <BuyerLayout />,

    children: [
        // Beranda Buyer
        {
            index: true,
            element: <BuyerHomePage />,
        },

        // Detail Listing Buyer
        {
            path: 'listings/:id',
            element: <BuyerDetailListingPage />,
        },
    ],
}