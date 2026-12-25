import React from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

const NAV_GROUPS = [
  {
    label: "Orders",
    items: [
      { key: "currentOrders", label: "Current Orders", icon: "📦" },
      { key: "allOrders", label: "All Orders", icon: "🧾" },
    ],
  },
  {
    label: "Finance",
    items: [
      { key: "revenue", label: "Revenue", icon: "💰" },
      { key: "settlements", label: "Vendor Settlements", icon: "💼" },
      { key: "earnings", label: "My Earnings", icon: "💸" },
      { key: "agentSettlements", label: "Agent Settlements", icon: "💳" },
    ],
  },
  {
    label: "Network",
    items: [
      { key: "products", label: "Product Management", icon: "📦" },
      { key: "vendors", label: "Vendor Management", icon: "🏪" },
      { key: "newVendor", label: "Add Vendor", icon: "➕" },
      { key: "agents", label: "Delivery Agents", icon: "🚚" },
    ],
  },
  {
    label: "People",
    items: [
      { key: "customers", label: "Customers", icon: "👥" },
      { key: "reviews", label: "Reviews", icon: "⭐" },
    ],
  },
];

function AdminSidebar({ activePage, setActivePage }) {
  const navigate = useNavigate();

  const handleNav = (page) => {
    setActivePage(page);
    navigate(`/admin/dashboard?page=${page}`);
  };

  return (
    <div className="admin-sidebar">
      {NAV_GROUPS.map((group) => (
        <div className="as-group" key={group.label}>
          <p className="as-group-label">{group.label}</p>
          <ul>
            {group.items.map((item) => (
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
      ))}
    </div>
  );
}

export default AdminSidebar;