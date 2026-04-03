import React, { useState, useRef, useEffect } from "react"
import Axios from "axios"
import { useNavigate, useLocation } from "react-router-dom"
import "./VerifyOtp.css"

function VerifyOtp() {

  const [otp, setOtp] = useState(["", "", "", ""])
  const [timer, setTimer] = useState(300)
  const [resendTimer, setResendTimer] = useState(60)
  const inputs = useRef([])

  const navigate = useNavigate()
  const location = useLocation()
  const email = location.state?.email

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer(t => t - 1), 1000)
      return () => clearInterval(interval)
    }
  }, [timer])

  useEffect(() => {
    if (resendTimer > 0) {
      const interval = setInterval(() => setResendTimer(t => t - 1), 1000)
      return () => clearInterval(interval)
    }
  }, [resendTimer])

  const handleChange = (value, index) => {
    if (!/^[0-9]?$/.test(value)) return

    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)

    if (value && index < 3) {
      inputs.current[index + 1].focus()
    }
  }
  const handleResend = async () => {
    try {
        await Axios.post(
        import.meta.env.VITE_USER_FORGOT_PASSWORD,
        { email }
        )

        alert("OTP resent successfully")

        setResendTimer(60)   // reset resend timer
        setTimer(300)        // reset OTP expiry timer

    } catch (err) {
            alert(err.response?.data?.message || "Failed to resend OTP")
        }
    }

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputs.current[index - 1].focus()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const finalOtp = otp.join("")

    if (finalOtp.length < 4) {
      return alert("Please enter complete OTP")
    }

    try {
      await Axios.post(
        import.meta.env.VITE_USER_VERIFY_OTP,
        { email, otp: finalOtp }
      )

      alert("OTP verified")
      navigate("/reset-password", { state: { email, otp: finalOtp } })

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
    <div className="otp-container">

      <div className="otp-card">

        <h1 className="otp-brand">Meat Banquet</h1>

        <h2>Verify OTP</h2>

        <p>
          Enter the 4-digit OTP sent to your email
        </p>

        <form onSubmit={handleSubmit}>

          <div className="otp-inputs">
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

export default VerifyOtp