import React from "react";
import "./VendorDashboard.css";

function VendorSidebar({ setActivePage, vendor }) {

  /* const isApproved = vendor.status === "approved"; */
  const isApproved = true
  return (

    <div className="vendor-sidebar">

      <ul>

        {/* PROFILE */}

        <li onClick={() => setActivePage("profile")}>
          Profile
        </li>


        {/* ADD PRODUCTS */}

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {

            if (isApproved)
              setActivePage("addProducts");

          }}
        >
          Add Products
        </li>


        {/* MY PRODUCTS */}

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {

            if (isApproved)
              setActivePage("myProducts");

          }}
        >
          My Products
        </li>


        {/* CURRENT ORDERS */}

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {

            if (isApproved)
              setActivePage("currentOrders");

          }}
        >
          Current Orders
        </li>


        {/* MY ORDERS */}

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {

            if (isApproved)
              setActivePage("myOrders");

          }}
        >
          My Orders
        </li>


        {/* EARNINGS */}

        <li
          className={!isApproved ? "disabled-menu" : ""}
          onClick={() => {

            if (isApproved)
              setActivePage("earnings");

          }}
        >
          My Earnings
        </li>

      </ul>

    </div>

  );

}

export default VendorSidebar;