import React, { useState } from "react";
import { useLocation } from "react-router-dom";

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