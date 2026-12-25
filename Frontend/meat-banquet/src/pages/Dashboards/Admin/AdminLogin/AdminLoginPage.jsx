import React, { useState } from "react";
import "./AdminLoginPage.css";
import Axios from "axios";
import { useNavigate } from "react-router-dom";

function AdminLogin() {

  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);   // ✅ NEW

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const response = await Axios.post(
        import.meta.env.VITE_ADMIN_LOGIN_URL,
        formData
      );

      localStorage.setItem("adminToken", response.data.token);

      navigate("/admin/dashboard");
      // no alert() here — the redirect is confirmation enough, and alert() blocks
      // the thread, which was likely contributing to accidental double-submits

    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Admin login failed"
      );
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">

      <form
        className="admin-login-form"
        onSubmit={handleSubmit}
      >

        <h1>Admin Login</h1>

        <div className="form-floating mb-3">
          <input
            type="email"
            className="form-control"
            placeholder="Email"
            required
            disabled={loading}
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

        <div className="form-floating">
          <input
            type={showPassword ? "text" : "password"}
            className="form-control"
            placeholder="Password"
            required
            disabled={loading}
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

        <div className="form-check mt-2">
          <input
            type="checkbox"
            className="form-check-input"
            checked={showPassword}
            disabled={loading}
            onChange={() =>
              setShowPassword(!showPassword)
            }
          />
          <label className="form-check-label">
            Show Password
          </label>
        </div>

        <button
          type="submit"
          className="btn btn-dark mt-3"
          disabled={loading}
        >
          {loading ? <span className="admin-login-spinner" /> : "Login as Admin"}
        </button>

      </form>

    </div>
  );
}

export default AdminLogin;