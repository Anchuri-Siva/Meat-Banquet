import React from "react";
import { useNavigate } from "react-router-dom";
import "./VendorDashboard.css";

function VendorSidebar({ vendor, pendingCount, newOrderAlert, activePage }) {

  const navigate = useNavigate();
  const isApproved = vendor?.status === "approved";

  const go = (page) => {
    navigate(`/vendor/dashboard?page=${page}`);
  };

  return (
    <div className="admin-sidebar vendor-sidebar">
      <ul>

        <li
          className={`${activePage === "currentOrders" ? "active-menu" : ""} ${!isApproved ? "disabled-menu" : ""}`}
          onClick={() => isApproved && go("currentOrders")}
        >
          📦 Current Orders
          {pendingCount > 0 && <span className="badge">{pendingCount}</span>}
          {newOrderAlert && <span className="new-dot"></span>}
        </li>

        <li
          className={`${activePage === "myOrders" ? "active-menu" : ""} ${!isApproved ? "disabled-menu" : ""}`}
          onClick={() => isApproved && go("myOrders")}
        >
          🧾 Order History
        </li>

        <li
          className={`${activePage === "addProducts" ? "active-menu" : ""} ${!isApproved ? "disabled-menu" : ""}`}
          onClick={() => isApproved && go("addProducts")}
        >
          ➕ Add Product
        </li>

        <li
          className={`${activePage === "myProducts" ? "active-menu" : ""} ${!isApproved ? "disabled-menu" : ""}`}
          onClick={() => isApproved && go("myProducts")}
        >
          🍖 My Products
        </li>

        <li
          className={`${activePage === "earnings" ? "active-menu" : ""} ${!isApproved ? "disabled-menu" : ""}`}
          onClick={() => isApproved && go("earnings")}
        >
          💰 Earnings
        </li>

        <li
          className={activePage === "profile" ? "active-menu" : ""}
          onClick={() => go("profile")}
        >
          👤 Profile
        </li>

      </ul>
    </div>
  );
}

export default VendorSidebar;