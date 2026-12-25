import React, { useState } from 'react'
import './AgentOtpVerify.css'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

function AgentOtpVerify() {
  const [otp, setOtp] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const email = location.state?.email

  const handleVerify = async (e) => {
    e.preventDefault()

    try {
      await axios.post(import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + '/verify-otp', { email, otp })

      alert('OTP Verified')
      navigate('/delivery-agent/reset-password', { state: { email, otp } })

    } catch (err) {
      alert(err.response?.data?.message || 'Invalid OTP')
    }
  }

  return (
    <div className="agent-otp-container">
      <form className="agent-otp-form" onSubmit={handleVerify}>
        <h2 className="agent-title">Verify OTP</h2>

        <input
          type="text"
          placeholder="Enter OTP"
          className="agent-input"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          required
        />

        <button className="agent-btn">
          Verify OTP
        </button>
      </form>
    </div>
  )
}

export default AgentOtpVerify