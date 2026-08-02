import React, { useEffect, useRef, useState } from "react";
import Axios from "axios";
import "./VendorDashboard.css";

function VendorNavbar({ vendor }) {
  const [isActive, setIsActive] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const token = localStorage.getItem("vendorToken");
        const response = await Axios.get(
          import.meta.env.VITE_VENDOR_PROFILE_URL,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const activeStatus = response.data.isActive;
        setIsActive(activeStatus);
        localStorage.setItem("shopIsActive", JSON.stringify(activeStatus));
      } catch (error) {
        console.log(error.message);
      }
    };

    const cached = localStorage.getItem("shopIsActive");
    if (cached !== null) {
      setIsActive(JSON.parse(cached));
    }

    fetchStatus();
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleToggle = async () => {
    if (loading) return;

    const optimisticValue = !isActive;
    setIsActive(optimisticValue);
    setLoading(true);

    try {
      const token = localStorage.getItem("vendorToken");
      const response = await Axios.patch(
        import.meta.env.VITE_Vendor_Toggle_Status_Url,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const confirmed = response.data.isActive;
      setIsActive(confirmed);
      localStorage.setItem("shopIsActive", JSON.stringify(confirmed));

      showToast(
        confirmed ? "✅ Shop is now Open" : "🔴 Shop is now Closed",
        "success"
      );
    } catch (error) {
      setIsActive(!optimisticValue);
      localStorage.setItem("shopIsActive", JSON.stringify(!optimisticValue));
      showToast(
        error.response?.data?.message || "Something went wrong",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("vendorToken");
      await Axios.post(
        import.meta.env.VITE_Vendor_Logout_Url,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      console.log("Logout error:", error.message);
    } finally {
      localStorage.removeItem("shopIsActive");
      localStorage.removeItem("vendorToken");
      window.location.href = "/vendor/login";
    }
  };

  return (
    <div className="admin-navbar vn-navbar">

      {toast && (
        <div className={`vendor-toast ${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="nav-left">
        <span className="vn-logo-dot" />
        <h2 className="desktop-title">
          Meat Banquet <span className="vn-title-accent">| Vendor</span>
        </h2>
        <h2 className="mobile-title">Vendor</h2>
      </div>

      <div className="nav-right">
        {isActive !== null && (
          <button
            className={`vn-status-pill ${isActive ? "open" : "closed"} ${loading ? "toggling" : ""}`}
            onClick={handleToggle}
            disabled={loading}
            title={isActive ? "Tap to close shop" : "Tap to open shop"}
          >
            <span className="vn-status-dot" />
            <span className="vn-status-label">{loading ? "…" : isActive ? "Open" : "Closed"}</span>
          </button>
        )}

        <div className="vn-avatar-menu" ref={menuRef}>
          <button className="vn-avatar-btn" onClick={() => setMenuOpen((v) => !v)}>
            {vendor?.shopImage ? (
              <img src={vendor.shopImage} alt="shop" className="vn-avatar-img" />
            ) : (
              <span className="vn-avatar-fallback">{vendor?.shopName?.[0]?.toUpperCase() || "V"}</span>
            )}
          </button>

          {menuOpen && (
            <div className="vn-dropdown">
              <p className="vn-dropdown-name">{vendor?.shopName || "Vendor"}</p>
              <button className="vn-dropdown-logout" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

export default VendorNavbar;