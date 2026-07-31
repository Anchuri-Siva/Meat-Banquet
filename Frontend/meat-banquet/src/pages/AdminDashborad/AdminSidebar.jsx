import React from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

function AdminSidebar({ activePage, setActivePage }) {

  const navigate = useNavigate();

  const handleNav = (page) => {
    setActivePage(page);
    navigate(`/admin/dashboard?page=${page}`);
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
          className={activePage === "allOrders" ? "active-menu" : ""}
          onClick={() => handleNav("allOrders")}
        >
          🧾 All Orders
        </li>

        <li
          className={activePage === "revenue" ? "active-menu" : ""}
          onClick={() => handleNav("revenue")}
        >
          💰 Revenue
        </li>
        <li 
          className={activePage === "settlements" ? "active-menu" : ""}
          onClick={() => handleNav("settlements")}
        >
          💼 Vendor Settlements
        </li>

        <li
          className={activePage === "earnings" ? "active-menu" : ""}
          onClick={() => handleNav("earnings")}
        >
          💸 My Earnings
        </li>

        <li
          className={activePage === "vendors" ? "active-menu" : ""}
          onClick={() => handleNav("vendors")}
        >
          🏪 Vendor Management
        </li>
        <li
        className={activePage === "agents" ? "active-menu" : ""}
        onClick={() => handleNav("agents")}
        >
          🚚 Delivery Agents Management
        </li>
        <li
          className={activePage === "agentSettlements" ? "active-menu" : ""}
          onClick={() => handleNav("agentSettlements")}
        >
          💳 Agent Settlements
        </li>
        <li
          className={activePage === "newVendor" ? "active-menu" : ""}
          onClick={() => handleNav("newVendor")}
        >
          ➕ Add Vendor
        </li>

        <li
          className={activePage === "customers" ? "active-menu" : ""}
          onClick={() => handleNav("customers")}
        >
          👥 Customers
        </li>
      <li
        className={activePage === "reviews" ? "active-menu" : ""}
        onClick={() => handleNav("reviews")}
      >
        ⭐ Reviews
      </li>
      
      </ul>

    </div>
  );
}

export default AdminSidebar;