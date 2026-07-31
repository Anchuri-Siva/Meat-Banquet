import React, { useState,useEffect } from "react";
import { useLocation } from "react-router-dom";
import Axios from "axios";
import { messaging } from "../../firebase";   // adjust path if needed
import { getToken } from "firebase/messaging";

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
import AdminReviews from "../AdminPages/AdminReviews";

import DeliveryAgentManagement from "../AdminPages/AgentManagement";
import DeliveryAgentSettlements from "../AdminPages/AgentSettlements";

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
      case "reviews": return <AdminReviews />;
      case "agents": return <DeliveryAgentManagement />;
      case "agentSettlements": return <DeliveryAgentSettlements />;
      default: return <CurrentOrders />;
    }
  };
  
  const requestPermission = async () => {
    try {
      const permission = await Notification.requestPermission();

      if (permission === "granted") {
        const token = await getToken(messaging, {
          vapidKey: "BFQMAv20DwvYjM4K0dCfdX5giCLNErBB0SH7LgmpUMoVrDx3i_i6m9VguQDUiqdn2XwXxKC-9vCfFHr6IYEgQhs"
        });

        console.log("🔥 ADMIN TOKEN:", token);
        await saveFCMToken(token);

        // 👉 Next step: send to backend
      } else {
        console.log("❌ Permission denied");
      }
    } catch (err) {
      console.log(err);
    }
  };
  useEffect(() => {
    requestPermission();
  }, []);

    // After you get the FCM token, send it to backend
  const saveFCMToken = async (fcmToken) => {
    try {
      const adminToken = localStorage.getItem("adminToken");
      await Axios.post(
        `${import.meta.env.VITE_ADMIN_BASE_URL}/save-fcm-token`,
        { fcmToken },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      console.log("✅ FCM token saved to backend");
    } catch (err) {
      console.log("❌ Failed to save FCM token:", err.message);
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