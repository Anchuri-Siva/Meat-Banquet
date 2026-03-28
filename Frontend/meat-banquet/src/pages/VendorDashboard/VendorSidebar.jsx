import React from "react";
import "./VendorDashboard.css";
import { useNavigate } from "react-router-dom";

function VendorSidebar({ vendor }) {

  const navigate = useNavigate()
  const isApproved = true

  return (

    <div className="vendor-sidebar">

      <ul>

        <li onClick={() => navigate("/vendor/dashboard?page=profile")}>
          Profile
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved)
              navigate("/vendor/dashboard?page=addProducts");
          }}
        >
          Add Products
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved)
              navigate("/vendor/dashboard?page=myProducts");
          }}
        >
          My Products
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved)
              navigate("/vendor/dashboard?page=currentOrders");
          }}
        >
          Current Orders
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved)
              navigate("/vendor/dashboard?page=myOrders");
          }}
        >
          My Orders
        </li>

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {
            if (isApproved)
              navigate("/vendor/dashboard?page=earnings");
          }}
        >
          My Earnings
        </li>

      </ul>

    </div>
  );
}

export default VendorSidebar;