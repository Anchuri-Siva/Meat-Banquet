import React from "react";
import { useNavigate } from "react-router-dom";
import "./DeliveryAgentDashboard.css";

function DeliveryAgentSidebar({ activePage, setActivePage }) {

  const navigate = useNavigate();

  const handleNav = (page) => {
    setActivePage(page);
    navigate(`/delivery-agent/dashboard?page=${page}`);
  };

  return (
    <div className="admin-sidebar">

      <ul>

        <li
          className={activePage === "currentOrders" ? "active-menu" : ""}
          onClick={() => handleNav("currentOrders")}
        >
          📦 Current Orders
        </li>

        <li
          className={activePage === "profile" ? "active-menu" : ""}
          onClick={() => handleNav("profile")}
        >
          👤 My Profile
        </li>
        <li 
          className={activePage === "earnings" ? "active-menu" : ""}
          onClick={() => handleNav("earnings")}
        >
          💰 Earnings
        </li>

      </ul>

    </div>
  );
}

export default DeliveryAgentSidebar;