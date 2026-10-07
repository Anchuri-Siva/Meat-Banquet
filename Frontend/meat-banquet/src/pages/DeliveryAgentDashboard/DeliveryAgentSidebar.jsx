import React from "react";
import { useNavigate } from "react-router-dom";
import "./DeliveryAgentDashboard.css";

const NAV_ITEMS = [
  { key: "currentOrders", label: "Current Orders", icon: "📦" },
  { key: "profile", label: "My Profile", icon: "👤" },
  { key: "earnings", label: "Earnings", icon: "💰" },
];

function DeliveryAgentSidebar({ activePage, setActivePage }) {

  const navigate = useNavigate();

  const handleNav = (page) => {
    setActivePage(page);
    navigate(`/delivery-agent/dashboard?page=${page}`);
  };

  return (
    <div className="admin-sidebar">
      <ul>
        {NAV_ITEMS.map((item) => (
          <li
            key={item.key}
            className={activePage === item.key ? "active-menu" : ""}
            onClick={() => handleNav(item.key)}
          >
            <span className="as-icon">{item.icon}</span>
            <span className="as-text">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DeliveryAgentSidebar;