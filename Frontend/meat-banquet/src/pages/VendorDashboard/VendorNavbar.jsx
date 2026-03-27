import React from "react";
import "./VendorDashboard.css";

function VendorNavbar() {

  return (

    <div className="vendor-navbar">

      <div className="nav-left">

        <h2 className="desktop-title">
          Meat Banquet | Vendor Dashboard
        </h2>

        <h2 className="mobile-title">
          Vendor Dashboard
        </h2>

      </div>

      <div className="nav-right">

        <button
          className="logout-btn"
          onClick={() => {
            localStorage.removeItem("vendorToken");
            window.location.href = "/vendor/login";
          }}
        >
          Logout
        </button>

      </div>

    </div>

  );

}

export default VendorNavbar;