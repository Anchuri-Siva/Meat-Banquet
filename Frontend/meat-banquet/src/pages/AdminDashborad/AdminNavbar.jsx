import React, { useEffect, useRef, useState } from "react";
import "./AdminDashboard.css";

function AdminNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleLogout = () => {
    if (!window.confirm("Log out of the admin panel?")) return;
    localStorage.removeItem("adminToken");
    window.location.href = "/admin/login";
  };

  return (
    <div className="admin-navbar">
      <div className="nav-left">
        <span className="an-logo-dot" />
        <h2 className="desktop-title">
          Meat Banquet <span className="an-title-accent">| Admin</span>
        </h2>
        <h2 className="mobile-title">Admin</h2>
      </div>

      <div className="nav-right">
        <div className="an-avatar-menu" ref={menuRef}>
          <button className="an-avatar-btn" onClick={() => setMenuOpen((v) => !v)}>
            A
          </button>

          {menuOpen && (
            <div className="an-dropdown">
              <p className="an-dropdown-label">Admin Panel</p>
              <button className="an-dropdown-logout" onClick={handleLogout}>
                🚪 Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminNavbar;