import "./Login.css"
import React, { useState } from "react"
import Axios from "axios"
import { useNavigate, Link, useLocation } from "react-router-dom"

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const searchParams = new URLSearchParams(window.location.search)
  const isExpired = searchParams.get('expired') === 'true'
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const redirectFromQuery = searchParams.get("redirect");

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  })

  const redirectData = location.state || {};

  const handleSubmit = async (e) => {
      e.preventDefault();

      if (!formData.email || !formData.password) {
        return alert("Please fill all fields");
      }

      try {
        setLoading(true);

        const response = await Axios.post(
          import.meta.env.VITE_Login_Url,
          formData
        );

        localStorage.setItem("token", response.data.token);

        alert("Login successful");

        // ✅ FIXED REDIRECT
        if (redirectData?.redirectTo === "/checkout" && redirectData?.buyNowCart) {
          navigate("/checkout", {
            replace: true,
            state: {
              from: redirectData.from || "cart",
              buyNowCart: redirectData.buyNowCart
            }
          });
        } else {
          navigate(
            redirectData?.redirectTo || redirectFromQuery || "/",
            { replace: true }
          );
        }

      } catch (error) {
        alert(error.response?.data?.message || "Login Failed");
      } finally {
        setLoading(false);
      }
    };

  return (
    <div className="login-container">

      <div className="login-card">

        <h1 className="login-brand">Meat Banquet</h1>

        <h2 className="login-title">Welcome Back</h2>

        <p className="login-subtitle">
          Login to continue your experience
        </p>
        {isExpired && (
          <p style={{ color: 'red', textAlign: 'center', marginBottom: '10px', fontSize: '14px' }}>
            ⚠️ Your session has expired. Please login again.
          </p>
        )}

        <form onSubmit={handleSubmit}>

          {/* Email */}
          <div className="login-input-group">
            <input
              type="email"
              placeholder=" "
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              required
            />
            <label>Email Address</label>
          </div>

          {/* Password */}
          <div className="login-input-group">
            <input
              type={showPassword ? "text" : "password"}
              placeholder=" "
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
            />
            <label>Password</label>
          </div>

          {/* Options */}
          <div className="login-options">
            <label>
              <input
                type="checkbox"
                checked={showPassword}
                onChange={() => setShowPassword(!showPassword)}
              />
              Show Password
            </label>

            <Link to="/forgot-password">Forgot?</Link>
          </div>

          {/* Button */}
          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="login-footer">
          New to Meat Banquet? <Link to="/signup" state={location.state}>Sign up</Link>
        </p>

      </div>

    </div>
  )
}

export default Login