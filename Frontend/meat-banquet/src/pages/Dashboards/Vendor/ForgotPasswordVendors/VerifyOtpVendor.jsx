import React, { useState, useRef, useEffect } from "react"
import Axios from "axios"
import { useNavigate, useLocation } from "react-router-dom"
import "./VerifyOtpVendor.css"

function VerifyOtpVendor() {

  const [otp, setOtp] = useState(["", "", "", ""])
  const [timer, setTimer] = useState(300)
  const [resendTimer, setResendTimer] = useState(60)
  const inputs = useRef([])

  const navigate = useNavigate()
  const location = useLocation()

  const email = location.state?.email

  /* ⏱ OTP Expiry Timer */
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer(t => t - 1), 1000)
      return () => clearInterval(interval)
    }
  }, [timer])

  /* 🔁 Resend Timer */
  useEffect(() => {
    if (resendTimer > 0) {
      const interval = setInterval(() => setResendTimer(t => t - 1), 1000)
      return () => clearInterval(interval)
    }
  }, [resendTimer])

  /* 🔢 Handle Input */
  const handleChange = (value, index) => {
    if (!/^[0-9]?$/.test(value)) return

    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)

    if (value && index < 3) {
      inputs.current[index + 1].focus()
    }
  }

  /* ⬅️ Backspace Navigation */
  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputs.current[index - 1].focus()
    }
  }

  /* 🔁 Resend OTP */
  const handleResend = async () => {
    try {
      await Axios.post(
        import.meta.env.VITE_VENDOR_FORGOT_PASSWORD,
        { email }
      )

      alert("OTP resent successfully")
      setResendTimer(60)
      setTimer(300)

    } catch (err) {
      alert(err.response?.data?.message || "Failed to resend OTP")
    }
  }

  /* ✅ Submit */
  const handleSubmit = async (e) => {
    e.preventDefault()

    const finalOtp = otp.join("")

    if (finalOtp.length < 4) {
      return alert("Please enter complete OTP")
    }

    try {
      await Axios.post(
        import.meta.env.VITE_VENDOR_VERIFY_OTP,
        { email, otp: finalOtp }
      )

      alert("OTP verified")

      navigate("/vendor/reset-password", {
        state: { email, otp: finalOtp }
      })

    } catch (err) {
      alert(err.response?.data?.message || "Invalid OTP")
    }
  }

  const formatTime = (time) => {
    const min = Math.floor(time / 60)
    const sec = time % 60
    return `${min}:${sec < 10 ? "0" : ""}${sec}`
  }

  return (
    <div className="votp-container">

      <div className="votp-card">

        <h1 className="votp-brand">Meat Banquet</h1>

        <h2>Verify OTP</h2>

        <p>
          Enter the 4-digit OTP sent to your vendor email
        </p>

        <form onSubmit={handleSubmit}>

          {/* OTP Boxes */}
          <div className="votp-inputs">
            {otp.map((digit, index) => (
              <input
                key={index}
                type="text"
                maxLength="1"
                value={digit}
                ref={(el) => inputs.current[index] = el}
                onChange={(e) => handleChange(e.target.value, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
              />
            ))}
          </div>

          {/* Timer */}
          <p>
            OTP expires in: <span>{formatTime(timer)}</span>
          </p>

          {/* Resend */}
          <p>
            Didn’t receive the code{" "}
            {resendTimer > 0 ? (
              <span>Try again in {resendTimer}s</span>
            ) : (
              <button type="button" onClick={handleResend}>
                Resend OTP
              </button>
            )}
          </p>

          <button type="submit">Verify OTP</button>

        </form>

      </div>

    </div>
  )
}

export default VerifyOtpVendor