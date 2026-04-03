import React, { useState } from "react"
import "./VendorLoginPage.css"
import Axios from "axios"
import { useNavigate, Link } from "react-router-dom"

function VendorLoginPage() {

  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  })

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setLoading(true)

      const response = await Axios.post(
        import.meta.env.VITE_Vendor_Login_Url,
        formData
      )

      localStorage.setItem("vendorToken", response.data.token)
      localStorage.setItem("vendorStatus", response.data.vendor.status)

      alert("Vendor login successful")

      navigate("/vendor/dashboard")

    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Vendor login failed"
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="vl-container">

      <div className="vl-card">

        <h1 className="vl-brand">Meat Banquet</h1>

        <h2>Vendor Login</h2>

        <form onSubmit={handleSubmit}>

          {/* EMAIL */}
          <div className="vl-input-group">
            <input
              type="email"
              placeholder=" "
              required
              value={formData.email}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  email: e.target.value
                })
              }
            />
            <label>Email Address</label>
          </div>

          {/* PASSWORD */}
          <div className="vl-input-group">
            <input
              type={showPassword ? "text" : "password"}
              placeholder=" "
              required
              value={formData.password}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  password: e.target.value
                })
              }
            />
            <label>Password</label>
          </div>

          {/* OPTIONS */}
          <div className="vl-options">

            <div className="vl-show">
              <input
                type="checkbox"
                id="showVendorPassword"
                checked={showPassword}
                onChange={() =>
                  setShowPassword(!showPassword)
                }
              />
              <label htmlFor="showVendorPassword">
                Show Password
              </label>
            </div>

            <Link to="/vendor/forgot-password">
              Forgot Password?
            </Link>

          </div>

          {/* BUTTON */}
          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        {/* REGISTER */}
        <p className="vl-register">
          New vendor?{" "}
          <Link to="/vendor/register">
            Register your shop
          </Link>
        </p>

      </div>

    </div>
  )
}

export default VendorLoginPage