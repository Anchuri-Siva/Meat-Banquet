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
    <div className="mbvx-topbar mbvx-topbar-vendor">

      {toast && (
        <div className={`mbvx-status-toast mbvx-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="mbvx-topbar-left">
        <span className="mbvx-brand-dot" />
        <h2 className="mbvx-title-desktop">
          Meat Banquet <span className="mbvx-brand-accent">| Vendor</span>
        </h2>
        <h2 className="mbvx-title-mobile">Vendor</h2>
      </div>

      <div className="mbvx-topbar-right">
        {isActive !== null && (
          <button
            className={`mbvx-shop-pill ${isActive ? "mbvx-is-open" : "mbvx-is-closed"} ${loading ? "mbvx-is-toggling" : ""}`}
            onClick={handleToggle}
            disabled={loading}
            title={isActive ? "Tap to close shop" : "Tap to open shop"}
          >
            <span className="mbvx-shop-dot" />
            <span className="mbvx-shop-label">{loading ? "…" : isActive ? "Open" : "Closed"}</span>
          </button>
        )}

        <div className="mbvx-profile-menu" ref={menuRef}>
          <button className="mbvx-profile-btn" onClick={() => setMenuOpen((v) => !v)}>
            {vendor?.shopImage ? (
              <img src={vendor.shopImage} alt="shop" className="mbvx-profile-img" />
            ) : (
              <span className="mbvx-profile-initial">{vendor?.shopName?.[0]?.toUpperCase() || "V"}</span>
            )}
          </button>

          {menuOpen && (
            <div className="mbvx-menu-panel">
              <p className="mbvx-menu-name">{vendor?.shopName || "Vendor"}</p>
              <button className="mbvx-menu-logout" onClick={handleLogout}>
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