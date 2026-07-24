import React, { useState } from 'react'
import './AgentResetPassword.css'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

function AgentResetPassword() {
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const { email, otp } = location.state || {}

  const handleReset = async (e) => {
    e.preventDefault()

    try {
      await axios.post(import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + '/reset-password', {
        email,
        otp,
        password
      })

      alert('Password reset successful')
      navigate('/delivery-agent/login')

    } catch (err) {
      alert(err.response?.data?.message || 'Error resetting password')
    }
  }

  return (
    <div className="agent-reset-container">
      <form className="agent-reset-form" onSubmit={handleReset}>
        <h2 className="agent-title">Reset Password</h2>

        <input
          type="password"
          placeholder="Enter new password"
          className="agent-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button className="agent-btn">
          Reset Password
        </button>
      </form>
    </div>
  )
}

export default AgentResetPassword