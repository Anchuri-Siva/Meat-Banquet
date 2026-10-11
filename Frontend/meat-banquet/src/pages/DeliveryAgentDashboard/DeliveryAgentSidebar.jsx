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
    <div className="da-sidebar">
      <ul>
        {NAV_ITEMS.map((item) => (
          <li
            key={item.key}
            className={activePage === item.key ? "da-active" : ""}
            onClick={() => handleNav(item.key)}
          >
            <span className="da-sidebar-icon">{item.icon}</span>
            <span className="da-sidebar-text">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DeliveryAgentSidebar;