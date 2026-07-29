import React from "react";
import "./DeliveryAgentDashboard.css";

function DeliveryAgentNavbar() {

  const handleLogout = () => {
    localStorage.removeItem("deliveryToken");
    window.location.href = "/delivery-agent/login";
  };

  return (
    <div className="admin-navbar">

      <div className="nav-left">
        <h2 className="desktop-title">Meat Banquet | Delivery Agent Panel</h2>
        <h2 className="mobile-title">Delivery</h2>
      </div>

      <div className="nav-right">
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

    </div>
  );
}

export default DeliveryAgentNavbar;