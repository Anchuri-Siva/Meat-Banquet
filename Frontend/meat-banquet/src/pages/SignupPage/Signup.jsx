import "../LoginPage/Login.css"
import React, { useState } from "react"
import Axios from "axios"
import { Link, useNavigate, useLocation } from "react-router-dom"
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

function Signup() {
  const location = useLocation()
  const navigate = useNavigate()

  const [isChecked, setIsChecked] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({ name: "", email: "", password: "" })

  const goAfterAuth = (token) => {
    localStorage.setItem("token", token)
    const redirectData = location.state
    if (redirectData?.redirectTo === "/checkout") {
      navigate("/checkout", {
        replace: true,
        state: { from: redirectData.from || "cart", buyNowCart: redirectData.buyNowCart }
      })
    } else {
      navigate("/")
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.name || !formData.email || !formData.password) {
      return alert("Please fill all fields")
    }
    if (!isChecked) {
      return alert("Please accept terms & conditions")
    }

    try {
      setLoading(true)
      const response = await Axios.post(import.meta.env.VITE_SignUp_Url, formData)
      goAfterAuth(response.data.token)
    } catch (error) {
      alert(error.response?.data?.message || "Signup Failed")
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
            <h2>Join thousands ordering fresh.</h2>
            <p>Create an account in seconds and start comparing vendors near you.</p>
          </div>
        </div>

        <div className="auth-card">
          <h1 className="auth-brand">Meat Banquet</h1>
          <h2 className="auth-title">Create account</h2>
          <p className="auth-subtitle">Join us and start your journey</p>

          <GoogleAuthButton
            onSuccess={goAfterAuth}
            onError={(msg) => alert(msg)}
            label="Sign up with Google"
            disabled={!isChecked}
            disabledHint="Accept the terms below to continue"
          />

          <div className="auth-divider"><span>or sign up with email</span></div>

          <form onSubmit={handleSubmit}>
            <div className="auth-field">
              <input
                type="text"
                placeholder=" "
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <label>Full name</label>
            </div>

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
              <label>Create password</label>
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>

            <label className="auth-terms">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(e) => setIsChecked(e.target.checked)}
              />
              <span>
                I agree to <Link to="/terms/user">Terms</Link>, <Link to="/terms/user">Privacy Policy</Link> and <Link to="/terms/user">Content Policy</Link>
              </span>
            </label>

            <button type="submit" className="auth-submit" disabled={!isChecked || loading}>
              {loading ? "Creating…" : "Create account"}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login" state={location.state}>Login</Link>
          </p>
        </div>

      </div>
    </div>
  )
}

export default Signup