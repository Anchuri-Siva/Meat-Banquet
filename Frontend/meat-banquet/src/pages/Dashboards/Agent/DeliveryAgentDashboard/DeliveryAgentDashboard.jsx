import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import Axios from "axios";
import { messaging } from "../../../../firebase";   // same path style as admin
import { getToken } from "firebase/messaging";

import DeliveryAgentNavbar from "./DeliveryAgentNavbar";
import DeliveryAgentSidebar from "./DeliveryAgentSidebar";

import DeliveryCurrentOrders from "../DeliveryAgentPages/AgentCurrentOrders";
import DeliveryProfile from "../DeliveryAgentPages/AgentProfile";
import DeliveryAgentEarnings from "../DeliveryAgentPages/AgentEarnings";

import "./DeliveryAgentDashboard.css";

function DeliveryAgentDashboard() {

  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const initialPage = params.get("page") || "currentOrders";

  const [activePage, setActivePage] = useState(initialPage);

  const renderPage = () => {
    switch (activePage) {
      case "currentOrders":
        return <DeliveryCurrentOrders />;
      case "profile":
        return <DeliveryProfile />;
      case "earnings":
        return <DeliveryAgentEarnings />;
      default:
        return <DeliveryCurrentOrders />;
    }
  };

  const saveAgentFCMToken = async (fcmToken) => {
    try {
      const deliveryToken = localStorage.getItem("deliveryToken");
      await Axios.post(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/save-fcm-token`,
        { fcmToken },
        { headers: { Authorization: `Bearer ${deliveryToken}` } }
      );
      console.log("✅ Agent FCM token saved");
    } catch (err) {
      console.log("❌ Failed to save agent FCM token:", err.message);
    }
  };

  const requestAgentPermission = async () => {
    try {
      const permission = await Notification.requestPermission();

      if (permission === "granted") {
        const token = await getToken(messaging, {
          vapidKey: "BFQMAv20DwvYjM4K0dCfdX5giCLNErBB0SH7LgmpUMoVrDx3i_i6m9VguQDUiqdn2XwXxKC-9vCfFHr6IYEgQhs"
        });

        console.log("🔥 AGENT TOKEN:", token);
        await saveAgentFCMToken(token);
      } else {
        console.log("❌ Permission denied");
      }
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    requestAgentPermission();
  }, []);

  return (
    <div className="da-page">
      <div className="delivery-dashboard-container">

        <DeliveryAgentNavbar />

        <div className="dashboard-layout">

          <DeliveryAgentSidebar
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

export default DeliveryAgentDashboard;