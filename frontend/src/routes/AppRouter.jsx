import {
    BrowserRouter,
    Routes,
    Route,
    Link,
} from 'react-router-dom'

import RegisterPage from '../pages/RegisterPage'
import LoginPage from '../pages/LoginPage'
import SellerApprovalPage from '../pages/SellerApprovalPage'
import ProtectedRoute from './ProtectedRoute'
import SellerListingsPage from '../pages/SellerListingsPage'
import SellerListingDetailPage from '../pages/SellerListingDetailPage'
import { adminRoutes } from '../features/admin/routes'
import { buyerRoutes } from '../features/buyer/routes'

import SellerAddListingPage from '../pages/SellerAddListingPage'
import SellerDashboardPage from '../pages/SellerDashboardPage'
import SellerOrdersPage from '../pages/SellerOrdersPage'
import SellerChatPage from '../pages/SellerChatPage'
import SellerProfilePage from '../pages/SellerProfilePage'
import SellerProfileEditPage from '../pages/SellerProfileEditPage'
import LandingPage from '../pages/LandingPage'

// Halaman sementara untuk menguji navigasi
function PlaceholderPage({ title }) {
    return (
        <div className="min-h-screen bg-[#FFF8F2] flex items-center justify-center p-6">
            <div className="bg-white p-10 rounded-2xl shadow-md text-center max-w-lg w-full">

                <h1 className="text-3xl font-bold text-[#3B211C] mb-4">
                    {title}
                </h1>

                <p className="text-gray-600 mb-8">
                    Halaman ini akan dibuat sesuai desain hi-fi EcoBrew.
                </p>

                <div className="flex justify-center gap-4 flex-wrap">
                    <Link to="/" className="text-[#3B211C] underline">
                        Beranda
                    </Link>

                    <Link to="/register" className="text-[#3B211C] underline">
                        Daftar
                    </Link>

                    <Link to="/login" className="text-[#3B211C] underline">
                        Masuk
                    </Link>
                </div>

            </div>
        </div>
    )
}

function AppRouter() {
    return (
        <BrowserRouter>
            <Routes>

                {/* =====================================
                    PUBLIC ROUTES
                ===================================== */}

                <Route
                    path="/"
                    element={<LandingPage />}
                />

                <Route
                    path="/register"
                    element={<RegisterPage />}
                />

                <Route
                    path="/login"
                    element={<LoginPage />}
                />


                {/* =====================================
                    SELLER ROUTES
                ===================================== */}

                <Route
                    path="/seller/dashboard"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerDashboardPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/status"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['pending_approval', 'rejected']}
                        >
                            <SellerApprovalPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/listings/create"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerAddListingPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/listings/:id/edit"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerAddListingPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/listings/:id"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerListingDetailPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/listings"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerListingsPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/orders"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerOrdersPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/chat"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerChatPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/profile/edit"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerProfileEditPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/seller/profile"
                    element={
                        <ProtectedRoute
                            allowedRoles={['seller']}
                            allowedStatuses={['active']}
                        >
                            <SellerProfilePage />
                        </ProtectedRoute>
                    }
                />


                {/* =====================================
                    ADMIN ROUTES
                ===================================== */}

                <Route
                    path={adminRoutes.path}
                    element={
                        <ProtectedRoute
                            allowedRoles={['admin']}
                            allowedStatuses={['active']}
                        >
                            {adminRoutes.element}
                        </ProtectedRoute>
                    }
                >
                    {adminRoutes.children.map((route, index) => (
                        <Route
                            key={index}
                            index={route.index}
                            path={route.index ? undefined : route.path}
                            element={route.element}
                        />
                    ))}
                </Route>


                {/* =====================================
                    BUYER ROUTES
                ===================================== */}

                <Route
                    path={buyerRoutes.path}
                    element={
                        <ProtectedRoute
                            allowedRoles={['buyer']}
                            allowedStatuses={['active']}
                        >
                            {buyerRoutes.element}
                        </ProtectedRoute>
                    }
                >
                    {buyerRoutes.children.map((route, index) => (
                        <Route
                            key={index}
                            index={route.index}
                            path={route.index ? undefined : route.path}
                            element={route.element}
                        />
                    ))}
                </Route>


                {/* =====================================
                    NOT FOUND
                ===================================== */}

                <Route
                    path="*"
                    element={
                        <PlaceholderPage title="Halaman Tidak Ditemukan" />
                    }
                />

            </Routes>
        </BrowserRouter>
    )
}

export default AppRouter
