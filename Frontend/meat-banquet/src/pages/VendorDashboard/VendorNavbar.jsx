import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./VendorDashboard.css";

function VendorNavbar() {
  const [isActive, setIsActive] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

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

        // SYNC TO LOCALSTORAGE SO REFRESH DOESN'T FLICKER
        localStorage.setItem("shopIsActive", JSON.stringify(activeStatus));

      } catch (error) {
        console.log(error.message);
      }
    };

    // SHOW LAST KNOWN STATE INSTANTLY WHILE FETCHING
    const cached = localStorage.getItem("shopIsActive");
    if (cached !== null) {
      setIsActive(JSON.parse(cached));
    }

    fetchStatus();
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

      // KEEP LOCALSTORAGE IN SYNC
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
      // CLEAR CACHED STATE ON LOGOUT
      localStorage.removeItem("shopIsActive");
      localStorage.removeItem("vendorToken");
      window.location.href = "/vendor/login";
    }
  };

  return (
    <div className="vendor-navbar">

      {toast && (
        <div className={`vendor-toast ${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="nav-left">
        <h2 className="desktop-title">Meat Banquet | Vendor Dashboard</h2>
        <h2 className="mobile-title">Vendor Dashboard</h2>
      </div>

      {isActive !== null && (
        <div className="vendor-nav-center">
          <div
            className={`shop-toggle-track ${isActive ? "shop-open" : "shop-closed"} ${loading ? "shop-disabled" : ""}`}
            onClick={handleToggle}
          >
            <div className="shop-toggle-thumb" />
            <span className="shop-toggle-label">
              {loading ? "..." : isActive ? "Open" : "Closed"}
            </span>
          </div>
        </div>
      )}

      <div className="nav-right">
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

    </div>
  );
}

export default VendorNavbar;