import "./Signup.css"
import React, { useState } from "react"
import Axios from "axios"
import { Link, useNavigate, useLocation } from "react-router-dom"

function Signup() {
  const location = useLocation()
  const navigate = useNavigate()

  const [isChecked, setIsChecked] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  })

  const handleSubmit = async (e) => {
  e.preventDefault();

  if (!formData.name || !formData.email || !formData.password) {
    return alert("Please fill all fields");
  }

  if (!isChecked) {
    return alert("Please accept terms & conditions");
  }

  try {
    setLoading(true);

    const response = await Axios.post(
      import.meta.env.VITE_SignUp_Url,
      formData
    );

    localStorage.setItem("token", response.data.token);

    alert("Signup successful");

    // 👇 NEW LOGIC
    const redirectData = location.state;

    if (redirectData?.redirectTo === "/checkout") {
      navigate("/checkout", {
        replace: true,
        state: {
          from: redirectData.from || "cart",  
          buyNowCart: redirectData.buyNowCart
        }
      });
    } else {
      navigate("/");
    }

  } catch (error) {
    alert(error.response?.data?.message || "Signup Failed");
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="signup-container">

      <div className="signup-card">

        <h1 className="signup-brand">Meat Banquet</h1>

        <h2 className="signup-title">Create Account</h2>

        <p className="signup-subtitle">
          Join us and start your journey
        </p>

        <form onSubmit={handleSubmit}>

          {/* Name */}
          <div className="signup-input-group">
            <input
              type="text"
              placeholder=" "
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
            />
            <label>Full Name</label>
          </div>

          {/* Email */}
          <div className="signup-input-group">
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
          <div className="signup-input-group">
            <input
              type={showPassword ? "text" : "password"}
              placeholder=" "
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              required
            />
            <label>Create Password</label>
          </div>

          {/* Options */}
          <div className="signup-options">
            <label>
              <input
                type="checkbox"
                checked={showPassword}
                onChange={() => setShowPassword(!showPassword)}
              />
              Show Password
            </label>
          </div>

          {/* Terms */}
          <div className="signup-terms">
            <input
              type="checkbox"
              checked={isChecked}
              onChange={(e) => setIsChecked(e.target.checked)}
            />
            <p>
              I agree to{" "}
              <Link to="/terms/user">Terms</Link>,{" "}
              <Link to="/terms/user">Privacy Policy</Link> and{" "}
              <Link to="/terms/user">Content Policy</Link>
            </p>
          </div>

          {/* Button */}
          <button type="submit" disabled={!isChecked || loading}>
            {loading ? "Creating..." : "Create Account"}
          </button>

        </form>

        <p className="signup-footer">
          Already have an account? <Link to="/login" state={location.state}> 
            Login
          </Link>
        </p>

      </div>

    </div>
  )
}

export default Signup