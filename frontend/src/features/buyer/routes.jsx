
import BuyerLayout from './components/BuyerLayout'
import BuyerHomePage from './pages/BuyerHomePage'
import BuyerDetailListingPage from './pages/BuyerDetailListingPage'
import BuyerOrdersPage from './pages/BuyerOrdersPage'
import BuyerRecommendationPage from './pages/BuyerRecommendationPage'
import BuyerRecommendationResultPage from './pages/BuyerRecommendationResultPage'
import BuyerProfilePage from './pages/BuyerProfilePage'
import BuyerEditProfilePage from './pages/BuyerEditProfilePage'
import BuyerChatPage from './pages/BuyerChatPage'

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

        // Pesanan Buyer
        {
            path: 'orders',
            element: <BuyerOrdersPage />,
        },

        // Form Rekomendasi Buyer
        {
            path: 'recommendations',
            element: <BuyerRecommendationPage />,
        },

        // Hasil Rekomendasi Buyer
        {
            path: 'recommendations/results',
            element: <BuyerRecommendationResultPage />,
        },

        // Chat Buyer
        {
            path: 'chat',
            element: <BuyerChatPage />,
        },

        // Profil Buyer
        {
            path: 'profile',
            element: <BuyerProfilePage />,
        },

        // Edit Profil Buyer
        {
            path: 'profile/edit',
            element: <BuyerEditProfilePage />,
        },
    ],
}
