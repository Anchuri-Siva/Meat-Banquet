import "./Login.css"
import React, { useState } from "react"
import Axios from "axios"
import { useNavigate, Link, useLocation } from "react-router-dom"
import GoogleAuthButton from "../../components/GoogleAuthButton/GoogleAuthButton"

const EyeIcon = ({ off }) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.6 18.6 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.6 18.6 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></>
    ) : (
      <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>
    )}
  </svg>
)

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const searchParams = new URLSearchParams(window.location.search)
  const isExpired = searchParams.get('expired') === 'true'
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const redirectFromQuery = searchParams.get("redirect")

  const [formData, setFormData] = useState({ email: "", password: "" })
  const redirectData = location.state || {}

  const goAfterAuth = (token) => {
    localStorage.setItem("token", token)
    if (redirectData?.redirectTo === "/checkout" && redirectData?.buyNowCart) {
      navigate("/checkout", {
        replace: true,
        state: { from: redirectData.from || "cart", buyNowCart: redirectData.buyNowCart }
      })
    } else {
      navigate(redirectData?.redirectTo || redirectFromQuery || "/", { replace: true })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.email || !formData.password) return alert("Please fill all fields")

    try {
      setLoading(true)
      const response = await Axios.post(import.meta.env.VITE_Login_Url, formData)
      goAfterAuth(response.data.token)
    } catch (error) {
      alert(error.response?.data?.message || "Login Failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-shell">

        <div className="auth-visual">
          <div className="auth-visual-glow" />
          <div className="auth-visual-content">
            <span className="auth-visual-tag">Meat Banquet</span>
            <h2>Fresh, local, delivered.</h2>
            <p>Compare vendors, get fair daily rates, and pay on delivery — every time.</p>
          </div>
        </div>

        <div className="auth-card">
          <h1 className="auth-brand">Meat Banquet</h1>
          <h2 className="auth-title">Welcome back</h2>
          <p className="auth-subtitle">Login to continue your order</p>

          {isExpired && (
            <p className="auth-notice">⚠️ Your session has expired. Please login again.</p>
          )}

          <GoogleAuthButton
            onSuccess={goAfterAuth}
            onError={(msg) => alert(msg)}
            label="Continue with Google"
          />

          <div className="auth-divider"><span>or login with email</span></div>

          <form onSubmit={handleSubmit}>
            <div className="auth-field">
              <input
                type="email"
                placeholder=" "
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
              <label>Email address</label>
            </div>

            <div className="auth-field auth-field--password">
              <input
                type={showPassword ? "text" : "password"}
                placeholder=" "
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
              <label>Password</label>
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>

            <div className="auth-options">
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading ? "Logging in…" : "Login"}
            </button>
          </form>

          <p className="auth-footer">
            New to Meat Banquet? <Link to="/signup" state={location.state}>Sign up</Link>
          </p>
        </div>

      </div>
    </div>
  )
}

export default Login