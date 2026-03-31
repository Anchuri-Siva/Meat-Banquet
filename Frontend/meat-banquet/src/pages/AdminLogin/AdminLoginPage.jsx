import React, { useState } from "react";
import "./AdminLoginPage.css";
import Axios from "axios";
import { useNavigate } from "react-router-dom";

function AdminLogin() {

  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {

      const response = await Axios.post(
        import.meta.env.VITE_ADMIN_LOGIN_URL,
        formData
      );

      localStorage.setItem("adminToken", response.data.token);

      alert("Admin login successful");

      navigate("/admin/dashboard");

    } catch (error) {

      alert(
        error.response?.data?.message ||
        "Admin login failed"
      );

    }
  };

  return (
    <div className="admin-login-page">

      <form
        className="admin-login-form"
        onSubmit={handleSubmit}
      >

        <h1>Admin Login</h1>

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
            type={showPassword ? "text" : "password"}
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
          className="btn btn-dark mt-3"
        >
          Login as Admin
        </button>

      </form>

    </div>
  );
}

export default AdminLogin;