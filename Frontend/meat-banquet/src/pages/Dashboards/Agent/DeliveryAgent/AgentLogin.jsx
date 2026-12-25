import React, { useState } from "react"
import "./AgentLogin.css"
import { useNavigate, Link } from "react-router-dom"

function AgentLogin() {
  const navigate = useNavigate() 

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)   // ✅ NEW

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (loading) return   // ✅ guards against double-submit even before state re-renders

    setLoading(true)

    try {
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
        setLoading(false)
      }
    } catch (err) {
      alert("Login failed. Please try again.")
      setLoading(false)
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
            disabled={loading}
          />

          <div className="al-password-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />

            <span
              className="al-eye"
              onClick={() => !loading && setShowPassword(!showPassword)}
            >
              {showPassword ? "🙈" : "👁️"}
            </span>
          </div>

          <div className="al-forgot">
            <Link to="/delivery-agent/forgot-password">Forgot Password?</Link>
          </div>

          <button type="submit" disabled={loading} className={loading ? "al-btn-loading" : ""}>
            {loading ? <span className="al-spinner" /> : "Login"}
          </button>
        </form>
      </div>
    </div>
  )
}

export default AgentLogin