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
    <div className="mbvx-sidenav mbvx-sidenav-vendor">
      {NAV_GROUPS.map((group) => (
        <div className="mbvx-navgroup" key={group.label}>
          <p className="mbvx-navgroup-label">{group.label}</p>
          <ul>
            {group.items.map((item) => {
              const enabled = item.alwaysEnabled || isApproved;
              return (
                <li
                  key={item.key}
                  className={`${activePage === item.key ? "mbvx-nav-active" : ""} ${!enabled ? "mbvx-nav-disabled" : ""}`}
                  onClick={() => enabled && go(item.key)}
                >
                  <span className="mbvx-nav-icon">{item.icon}</span>
                  <span className="mbvx-nav-text">{item.label}</span>
                  {item.showBadge && pendingCount > 0 && (
                    <span className="mbvx-count-badge">{pendingCount}</span>
                  )}
                  {item.showBadge && newOrderAlert && <span className="mbvx-fresh-dot" />}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {!isApproved && (
        <p className="mbvx-pending-note">
          ⏳ Your shop is pending approval. Most sections unlock once approved.
        </p>
      )}
    </div>
  );
}

export default VendorSidebar;