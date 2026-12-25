import React, { useState } from "react"
import "./VendorLoginPage.css"
import Axios from "axios"
import { useNavigate, Link } from "react-router-dom"
import GoogleAuthButton from "../../../../components/GoogleAuthButton/GoogleAuthButton"

const EyeIcon = ({ off }) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.6 18.6 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.6 18.6 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></>
    ) : (
      <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>
    )}
  </svg>
)

function VendorLoginPage() {
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({ email: "", password: "" })

  const goAfterAuth = (token, data) => {
    localStorage.setItem("vendorToken", token)
    localStorage.setItem("vendorStatus", data.vendor.status)
    navigate("/vendor/dashboard")
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setLoading(true)
      const response = await Axios.post(import.meta.env.VITE_Vendor_Login_Url, formData)
      goAfterAuth(response.data.token, response.data)
    } catch (error) {
      alert(error.response?.data?.message || "Vendor login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="vl-container">
      <div className="vl-shell">

        <div className="vl-visual">
          <div className="vl-visual-glow" />
          <div className="vl-visual-content">
            <span className="vl-visual-tag">Meat Banquet</span>
            <h2>Grow your shop with us.</h2>
            <p>Manage orders, set your own prices, and reach customers across the city — all from one dashboard.</p>
          </div>
        </div>

        <div className="vl-card">
          <h1 className="vl-brand">Meat Banquet</h1>
          <h2 className="vl-title">Vendor Login</h2>
          <p className="vl-subtitle">Sign in to manage your shop</p>

          <GoogleAuthButton
            authUrl={import.meta.env.VITE_Vendor_Google_Auth_Url}
            onSuccess={goAfterAuth}
            onError={(msg) => alert(msg)}
            label="Continue with Google"
          />

          <div className="vl-divider"><span>or login with email</span></div>

          <form onSubmit={handleSubmit}>
            <div className="vl-field">
              <input
                type="email"
                placeholder=" "
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
              <label>Email address</label>
            </div>

            <div className="vl-field vl-field--password">
              <input
                type={showPassword ? "text" : "password"}
                placeholder=" "
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
              <label>Password</label>
              <button
                type="button"
                className="vl-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>

            <div className="vl-options">
              <Link to="/vendor/forgot-password">Forgot password?</Link>
            </div>

            <button type="submit" className="vl-submit" disabled={loading}>
              {loading ? "Logging in…" : "Login"}
            </button>
          </form>

          <p className="vl-footer">
            New vendor? <Link to="/vendor/register">Register your shop</Link>
          </p>
        </div>

      </div>
    </div>
  )
}

export default VendorLoginPage