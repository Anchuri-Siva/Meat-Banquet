import React, { useState } from "react"
import Axios from "axios"
import { useNavigate, useLocation } from "react-router-dom"
import "./ResetPasswordVendor.css"

function ResetPasswordVendor() {

  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  const { email, otp } = location.state || {}

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!password || !confirmPassword) {
      return alert("Please fill all fields")
    }

    if (password !== confirmPassword) {
      return alert("Passwords do not match")
    }

    try {
      setLoading(true)

      await Axios.post(
        import.meta.env.VITE_VENDOR_RESET_PASSWORD,
        { email, otp, password }
      )

      alert("Password reset successful")
      navigate("/vendor/login")

    } catch (err) {
      alert(err.response?.data?.message || "Error")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="vrp-container">

      <div className="vrp-card">

        <h1 className="vrp-brand">Meat Banquet</h1>

        <h2>Reset Password</h2>

        <p className="vrp-subtitle">
          Create a new secure password for your vendor account
        </p>

        <form onSubmit={handleSubmit}>

          {/* Password */}
          <div className="vrp-input-group">
            <input
              type={showPassword ? "text" : "password"}
              placeholder=" "
              value={password}
              onChange={(e)=>setPassword(e.target.value)}
              required
            />
            <label>New Password</label>
          </div>

          {/* Confirm Password */}
          <div className="vrp-input-group">
            <input
              type={showPassword ? "text" : "password"}
              placeholder=" "
              value={confirmPassword}
              onChange={(e)=>setConfirmPassword(e.target.value)}
              required
            />
            <label>Confirm Password</label>
          </div>

          {/* Show Password */}
          <div className="vrp-show">
            <input
              type="checkbox"
              id="showVendorPass"
              onChange={() => setShowPassword(!showPassword)}
            />
            <label htmlFor="showVendorPass">Show Password</label>
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Resetting..." : "Reset Password"}
          </button>

        </form>

      </div>

    </div>
  )
}

export default ResetPasswordVendor