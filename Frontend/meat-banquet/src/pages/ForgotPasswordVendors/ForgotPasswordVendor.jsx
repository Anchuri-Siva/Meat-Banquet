import React, { useState } from "react"
import Axios from "axios"
import { useNavigate } from "react-router-dom"
import "./ForgotPasswordVendor.css"

function ForgotPasswordVendor() {

  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!email) return alert("Please enter your registered email")

    try {
      setLoading(true)

      await Axios.post(
        import.meta.env.VITE_VENDOR_FORGOT_PASSWORD,
        { email }
      )

      alert("OTP sent to your email")
      navigate("/vendor/verify-otp", { state: { email } })

    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="vfp-container">

      <div className="vfp-card">

        <h1 className="vfp-brand">Meat Banquet</h1>

        <h2>Forgot Password</h2>

        <p className="vfp-subtitle">
          Please enter your registered email address to receive a 4-digit OTP
        </p>

        <form onSubmit={handleSubmit}>

          <div className="vfp-input-group">
            <input
              type="email"
              placeholder=" "
              required
              value={email}
              onChange={(e)=>setEmail(e.target.value)}
            />
            <label>Email Address</label>
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Sending OTP..." : "Send OTP"}
          </button>

        </form>

      </div>

    </div>
  )
}

export default ForgotPasswordVendor