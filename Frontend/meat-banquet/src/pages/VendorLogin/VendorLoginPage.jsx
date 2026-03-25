import React, { useState } from "react"
import "./VendorLoginPage.css"
import Axios from "axios"
import { useNavigate, Link} from "react-router-dom"

function VendorLoginPage() {

  const navigate = useNavigate()


  const [showPassword, setShowPassword] =
    useState(false)

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  })


  const handleSubmit = async (e) => {

    e.preventDefault()

    try {

      const response = await Axios.post(
        import.meta.env.VITE_Vendor_Login_Url,
        formData
      )

      localStorage.setItem(
        "vendorToken",
        response.data.token
      )

      localStorage.setItem(
        "vendorStatus",
        response.data.vendor.status
      )

      alert("Vendor login successful")

      navigate('/vendor/dashboard')

    } catch (error) {

      alert(
        error.response?.data?.message ||
        "Vendor login failed"
      )

    }

  }


  return (

    <div className="vendor-login-page">

      <form
        className="vendor-login-form"
        onSubmit={handleSubmit}
      >

        <h1>Vendor Login</h1>


        {/* EMAIL */}

        <div className="form-floating mb-3">

          <input
            type="email"
            className="form-control"
            placeholder="Email"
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

        <div className="form-floating">
          <input
            type={
              showPassword ? "text" : "password"
            }
            className="form-control"
            placeholder="Password"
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

        {/* SHOW PASSWORD */}

        <div className="form-check mt-2">

          <input
            type="checkbox"
            className="form-check-input"
            checked={showPassword}
            onChange={() =>
              setShowPassword(!showPassword)
            }
          />
          <label className="form-check-label">
            Show Password
          </label>
        </div>

        {/* LOGIN BUTTON */}

        <button
          type="submit"
          className="btn btn-danger mt-3"
        >
          Login
        </button>

        {/* REGISTER LINK */}

        <h5 className="mt-3">
          New vendor?
          <Link to="/vendor/register">
            Register your shop
          </Link>
        </h5>
      </form>
    </div>
  )
}
export default VendorLoginPage