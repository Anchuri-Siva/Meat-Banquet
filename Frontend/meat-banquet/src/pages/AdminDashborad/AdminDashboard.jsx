import React, { useState } from "react";
import { useLocation } from "react-router-dom";

import AdminNavbar from "./AdminNavbar";
import AdminSidebar from "./AdminSidebar";

import CurrentOrders from "../AdminPages/CurrentOrders";
import AllOrders from "../AdminPages/AllOrders";
import Revenue from "../AdminPages/Revenue";
import MyEarnings from "../AdminPages/MyEarnings";
import VendorManagement from "../AdminPages/VendorManagement";
import AddVendor from "../AdminPages/AddVendor";
import Customers from "../AdminPages/Customers";
import VendorSettlements from "../AdminPages/VendorSettlements";

import "./AdminDashboard.css";

function AdminDashboard() {

  const location = useLocation();

  const params = new URLSearchParams(location.search);
  const initialPage = params.get("page") || "currentOrders";

  const [activePage, setActivePage] = useState(initialPage);

  const renderPage = () => {
    switch (activePage) {
      case "currentOrders": return <CurrentOrders />;
      case "allOrders": return <AllOrders />;
      case "revenue": return <Revenue />;
      case "settlements": return <VendorSettlements />;
      case "earnings": return <MyEarnings />;
      case "vendors": return <VendorManagement />;
      case "newVendor": return <AddVendor />;
      case "customers": return <Customers />;
      default: return <CurrentOrders />;
    }
  };

  return (
    <div className="ad-page">
    <div className="admin-dashboard-container">

      <AdminNavbar />

      <div className="dashboard-layout">

        <AdminSidebar
          activePage={activePage}
          setActivePage={setActivePage}
        />

        <div className="dashboard-content">
          {renderPage()}
        </div>

      </div>

    </div>
    </div>
  );
}

export default AdminDashboard;