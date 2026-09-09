import React from "react";
import "./AdminDashboard.css";

function AdminNavbar() {

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    window.location.href = "/admin/login";
  };

  return (
    <div className="admin-navbar">

      <div className="nav-left">
        <h2 className="desktop-title">Meat Banquet | Admin Panel</h2>
        <h2 className="mobile-title">Admin</h2>
      </div>

      <div className="nav-right">
        <button className="adminlogout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

    </div>
  );
}

export default AdminNavbar;