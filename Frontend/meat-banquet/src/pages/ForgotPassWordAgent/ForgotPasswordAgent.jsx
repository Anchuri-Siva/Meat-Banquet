import React, { useState } from 'react'
import './ForgotPasswordAgent.css'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function ForgotPasswordAgent() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)

      await axios.post(import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + '/forgot-password', { email })

      alert('OTP sent to your email')
      navigate('/delivery-agent/verify-otp', { state: { email } })

    } catch (err) {
      alert(err.response?.data?.message || 'Error sending OTP')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="agent-forgot-container">
      <form className="agent-forgot-form" onSubmit={handleSubmit}>
        <h2 className="agent-title">Forgot Password</h2>

        <input
          type="email"
          placeholder="Enter your email"
          className="agent-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <button className="agent-btn" disabled={loading}>
          {loading ? 'Sending...' : 'Send OTP'}
        </button>
      </form>
    </div>
  )
}

export default ForgotPasswordAgent