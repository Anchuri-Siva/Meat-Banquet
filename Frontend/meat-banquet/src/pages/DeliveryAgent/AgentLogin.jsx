import React, { useState } from "react"
import "./AgentLogin.css"
import { useNavigate, Link } from "react-router-dom"

function AgentLogin() {
  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()

    const res = await fetch(import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + "/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    })

    const data = await res.json()

    if (res.ok) {
      localStorage.setItem("deliveryToken", data.deliveryToken)
      navigate("/delivery-agent/dashboard")
    } else {
      alert(data.message)
    }
  }

  return (
    <div className="al-container">
      <div className="al-card">
        <h2 className="al-brand">Agent Login</h2>

        <form onSubmit={handleSubmit}>
          <input
            placeholder="Email"
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {/* ✅ Forgot Password Link */}
          <div className="al-forgot">
            <Link to="/delivery-agent/forgot-password">Forgot Password?</Link>
          </div>

          <button type="submit">Login</button>
        </form>
      </div>
    </div>
  )
}

export default AgentLogin