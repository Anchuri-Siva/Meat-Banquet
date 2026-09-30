import React from "react";
import { useNavigate } from "react-router-dom";
import "./VendorDashboard.css";

const NAV_GROUPS = [
  {
    label: "Orders",
    items: [
      { key: "currentOrders", label: "Current Orders", icon: "📦", showBadge: true },
      { key: "myOrders", label: "Order History", icon: "🧾" },
    ],
  },
  {
    label: "Catalog",
    items: [
      { key: "addProducts", label: "Add Product", icon: "➕" },
      { key: "myProducts", label: "My Products", icon: "🍖" },
    ],
  },
  {
    label: "Business",
    items: [
      { key: "earnings", label: "Earnings", icon: "💰" },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "profile", label: "Profile", icon: "👤", alwaysEnabled: true },
    ],
  },
];

function VendorSidebar({ vendor, pendingCount, newOrderAlert, activePage }) {
  const navigate = useNavigate();
  const isApproved = vendor?.status === "approved";

  const go = (page) => {
    navigate(`/vendor/dashboard?page=${page}`);
  };

  return (
    <div className="admin-sidebar vendor-sidebar">
      {NAV_GROUPS.map((group) => (
        <div className="as-group" key={group.label}>
          <p className="as-group-label">{group.label}</p>
          <ul>
            {group.items.map((item) => {
              const enabled = item.alwaysEnabled || isApproved;
              return (
                <li
                  key={item.key}
                  className={`${activePage === item.key ? "active-menu" : ""} ${!enabled ? "disabled-menu" : ""}`}
                  onClick={() => enabled && go(item.key)}
                >
                  <span className="as-icon">{item.icon}</span>
                  <span className="as-text">{item.label}</span>
                  {item.showBadge && pendingCount > 0 && (
                    <span className="badge">{pendingCount}</span>
                  )}
                  {item.showBadge && newOrderAlert && <span className="new-dot" />}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {!isApproved && (
        <p className="vd-pending-note">
          ⏳ Your shop is pending approval. Most sections unlock once approved.
        </p>
      )}
    </div>
  );
}

export default VendorSidebar;