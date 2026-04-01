import React from "react";
import "./VendorDashboard.css";
import { useNavigate } from "react-router-dom";

function VendorSidebar({ vendor, pendingCount, newOrderAlert }) {

  const navigate = useNavigate();
  const isApproved = vendor?.status === "approved";// Check if vendor data is loaded and approved

  return (
    <div className="vendor-sidebar">
      <ul>

        <li onClick={() => navigate("/vendor/dashboard?page=profile")}>
          Profile
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved) navigate("/vendor/dashboard?page=addProducts");
          }}
        >
          Add Products
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved) navigate("/vendor/dashboard?page=myProducts");
          }}
        >
          My Products
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved) navigate("/vendor/dashboard?page=currentOrders");
          }}
        >
          Current Orders
          {pendingCount > 0 && (
            <span className="badge">{pendingCount}</span>
          )}

          {newOrderAlert && <span className="new-dot"></span>}
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved) navigate("/vendor/dashboard?page=myOrders");
          }}
        >
          My Orders
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved) navigate("/vendor/dashboard?page=earnings");
          }}
        >
          My Earnings
        </li>

      </ul>
    </div>
  );
}

export default VendorSidebar;