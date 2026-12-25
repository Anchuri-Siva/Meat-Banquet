import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider, createRoutesFromElements, Route } from 'react-router-dom'
import App from './App.jsx'
import { CartProvider } from './context/CartContext.jsx'

// pages
import Signup from './pages/SignupPage/Signup'
import Login from './pages/LoginPage/Login'
import HomePage from './pages/HomePage/HomePage'
import DedicatedPage from './pages/DedicatedPage/DedicatedPage'
import VendorDedicatedPage from './pages/Dashboards/Vendor/VendorDedicatedPage/VendorDedicatedPage'
import Cart from './pages/Cart/Cart'
import CheckOut from './pages/CheckOutPage/CheckOut'
import ProfilePage from './pages/Profile/ProfilePage'
import VendorRegistrationPage from './pages/Dashboards/Vendor/VendorRegistration/VendorRegistrationPage'
import VendorLoginPage from './pages/Dashboards/Vendor/VendorLogin/VendorLoginPage'
import VendorProtectedRoute from './components/VendorProtectedRoute/VendorProtectedRoute'
import VendorDashboard from './pages/Dashboards/Vendor/VendorDashboard/VendorDashboard'
import EditProductPage from './components/DashBoardComponents/Edit-ProductPage'
import AdminProtectedRoute from './components/AdminProtectedRoute/AdminProtectedRoute'
import AdminDashboard from './pages/Dashboards/Admin/AdminDashborad/AdminDashboard'
import AdminLoginPage from './pages/Dashboards/Admin/AdminLogin/AdminLoginPage'
import SearchResults from './components/NavBar/Searchbar'
import UserTerms from './pages/TermsPage/UserTerms'
import VendorTerms from './pages/TermsPage/VendorTerms'
import AllVendors from './pages/Footer/AllVendors'
import AboutPage from './pages/Footer/AboutPage'
import ForgotPassword from './pages/ForgotPassword/ForgotPassword'
import ResetPassword from './pages/ForgotPassword/ResetPassword'
import VerifyOtp from './pages/ForgotPassword/VerifyOtp'
import VerifyOtpVendor from './pages/Dashboards/Vendor/ForgotPasswordVendors/VerifyOtpVendor'
import ResetPasswordVendor from './pages/Dashboards/Vendor/ForgotPasswordVendors/ResetPasswordVendor'
import ForgotPasswordVendor from './pages/Dashboards/Vendor/ForgotPasswordVendors/ForgotPasswordVendor'
import { homeLoader } from './pages/HomePage/HomePage'
import { dedicatedLoader } from './pages/DedicatedPage/DedicatedPage'
import UserLayout from './layout/UserLayout.jsx'
import ErrorPage from './pages/ErrorPage/ErrorPage.jsx'
import Axios from 'axios'
import DeliveryAgentSignup from './pages/Dashboards/Agent/DeliveryAgent/AgentSignup.jsx'
import DeliveryAgentLogin from './pages/Dashboards/Agent/DeliveryAgent/AgentLogin.jsx'
import ForgotPasswordAgent from './pages/Dashboards/Agent/ForgotPassWordAgent/ForgotPasswordAgent.jsx'
import AgentResetPassword from './pages/Dashboards/Agent/ForgotPassWordAgent/AgentResetPassword.jsx'
import AgentOtpVerification from './pages/Dashboards/Agent/ForgotPassWordAgent/AgentOtpVerify.jsx'
import DeliveryAgentDashboard from './pages/Dashboards/Agent/DeliveryAgentDashboard/DeliveryAgentDashboard.jsx'
import DeliveryAgentProtectedRoute from './components/DeliveryAgentProtectedRoute/DeliveryAgentProtectedRoute.jsx'

Axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRoute = error.config?.url?.includes('/login') || 
                         error.config?.url?.includes('/signup') ||
                         error.config?.url?.includes('/verify-otp') ||
                         error.config?.url?.includes('/reset-password') ||
                         error.config?.url?.includes('/forgot-password')

    if (error.response?.status === 401 && !isLoginRoute) {
    localStorage.removeItem("token")

    // detect role (optional improvement)
    const currentPath = window.location.pathname + window.location.search;

    if (currentPath.startsWith("/vendor")) {
      window.location.href = "/vendor/login?expired=true"

    } else if (currentPath.startsWith("/admin")) {
      window.location.href = "/admin/login?expired=true"

    } else if (currentPath.startsWith("/delivery-agent")) {
      localStorage.removeItem("deliveryToken")
      window.location.href = "/delivery-agent/login?expired=true"

    } else {
      window.location.href = `/login?expired=true&redirect=${encodeURIComponent(currentPath)}`
    }
  }
      
    return Promise.reject(error)
  }
)
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<App />} errorElement={<ErrorPage message="Something went wrong 😢" />}>

      {/* ✅ USER LAYOUT ROUTES */}
      <Route element={<UserLayout />}>
        <Route index element={<HomePage />} loader={homeLoader} errorElement={<ErrorPage message="Failed to load products 😢" />} />
        <Route path="signup" element={<Signup />} />
        <Route path="login" element={<Login />} />
        <Route path="product/:id" element={<DedicatedPage />} loader={dedicatedLoader} errorElement={<ErrorPage message="Product not available ❌" />} />
        <Route path="vendor/:id" element={<VendorDedicatedPage />}  errorElement={<ErrorPage message="Vendor not available ❌" />}/>
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<CheckOut />} />
        <Route path="profile" element={<ProfilePage />} />

        <Route path="search" element={<SearchResults />} />
        <Route path="terms/user" element={<UserTerms />} />
        <Route path="terms/vendor" element={<VendorTerms />} />
        <Route path="allvendors" element={<AllVendors />} />
        <Route path="aboutus" element={<AboutPage />} />

        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="verify-otp" element={<VerifyOtp />} />
        <Route path="reset-password" element={<ResetPassword />} />
        
        <Route path="delivery-agent/signup" element={<DeliveryAgentSignup />} />
        <Route path="delivery-agent/login" element={<DeliveryAgentLogin />} />
        <Route path="delivery-agent/forgot-password" element={<ForgotPasswordAgent />} />
        <Route path="delivery-agent/verify-otp" element={<AgentOtpVerification />} />
        <Route path="delivery-agent/reset-password" element={<AgentResetPassword />} />
      </Route>

      {/* ❌ NO USER NAVBAR BELOW */}

      {/* Vendor Auth */}
      <Route path="vendor/register" element={<VendorRegistrationPage />} />
      <Route path="vendor/login" element={<VendorLoginPage />} />

      {/* Vendor Dashboard */}
      <Route path="vendor/dashboard" element={
        <VendorProtectedRoute>
          <VendorDashboard />
        </VendorProtectedRoute>
      } />

      <Route path="vendor/edit-product/:id" element={<EditProductPage />} />

      {/* Admin */}
      <Route path="admin/login" element={<AdminLoginPage />} />
      <Route path="admin/dashboard" element={
        <AdminProtectedRoute>
          <AdminDashboard />
        </AdminProtectedRoute>
      } />

      {/* Delivery Agent Dashboard */}
      <Route path="delivery-agent/dashboard" element={
        <DeliveryAgentProtectedRoute>
          <DeliveryAgentDashboard />
        </DeliveryAgentProtectedRoute>
      } />

      {/* Vendor forgot password */}
      <Route path="vendor/forgot-password" element={<ForgotPasswordVendor />} />
      <Route path="vendor/verify-otp" element={<VerifyOtpVendor />} />
      <Route path="vendor/reset-password" element={<ResetPasswordVendor />} />

      <Route 
        path="*" 
        element={<ErrorPage message="Page not found 🚫" />} 
      />

    </Route>
  )
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>
  </StrictMode>
)