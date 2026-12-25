import React, { useEffect, useState } from "react";
import Axios from "axios";
import { io } from "socket.io-client";
import { useLocation, useNavigate } from "react-router-dom";

import VendorNavbar from "./VendorNavbar";
import VendorSidebar from "./VendorSidebar";

import ProfilePage from "../../../DashboardPages/ProfilePage";
import AddProductPage from "../../../DashboardPages/AddProductPage";
import MyProductsPage from "../../../DashboardPages/MyProductsPage";
import CurrentOrdersPage from "../../../DashboardPages/CurrentOrdersPage";
import MyOrdersPage from "../../../DashboardPages/MyOrdersPage";
import MyEarningsPage from "../../../DashboardPages/MyEarningsPage";

import "./VendorDashboard.css";

function VendorDashboard() {

  const location = useLocation();
  const navigate = useNavigate();

  const [vendor, setVendor] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);

  const [showToast, setShowToast] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState(false);
  const [refreshOrders, setRefreshOrders] = useState(false);

  const [audioEnabled, setAudioEnabled] = useState(false);

  const AUDIO_SRC = "/notification-2.mp3";

  const [activePage, setActivePage] = useState("currentOrders");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const page = params.get("page") || "currentOrders";
    setActivePage(page);
  }, [location.search]);

  const playNotificationSound = () => {
    const audio = new Audio(AUDIO_SRC);
    audio.currentTime = 0;
    audio.play().catch(() => {});
  };

  const handleEnableAudio = () => {
    const audio = new Audio(AUDIO_SRC);
    audio.play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
        setAudioEnabled(true);
      })
      .catch(() => {});
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("vendorToken");
        const res = await Axios.get(
          import.meta.env.VITE_VENDOR_PROFILE_URL,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setVendor(res.data);
      } catch (err) {
        console.log("Profile fetch error:", err);
      }
    };
    fetchProfile();
  }, []);

  const fetchPendingCount = async () => {
    try {
      const token = localStorage.getItem("vendorToken");
      const res = await Axios.get(
        import.meta.env.VITE_VENDOR_ORDERS_URL,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const orders = res.data.orders || [];
      const count = orders.filter(o => o.status === "placed").length;
      setPendingCount(count);
    } catch (err) {
      console.error("Count fetch error:", err);
    }
  };

  useEffect(() => {
    if (!audioEnabled) return;

    fetchPendingCount();

    const getVendorId = () => {
      try {
        const token = localStorage.getItem("vendorToken");
        const payload = JSON.parse(atob(token.split(".")[1]));
        return payload.id;
      } catch {
        return null;
      }
    };

    const vendorId = getVendorId();
    if (!vendorId) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL);

    socket.on("connect", () => {
      socket.emit("joinVendorRoom", vendorId);
    });

    socket.on("newOrder", () => {
      fetchPendingCount();
      playNotificationSound();
      setShowToast(true);
      setNewOrderAlert(true);
      setTimeout(() => setShowToast(false), 4000);
      setRefreshOrders(prev => !prev);
    });

    socket.on("orderUpdated", () => {
      fetchPendingCount();
      setRefreshOrders(prev => !prev);
    });

    return () => socket.disconnect();
  }, [audioEnabled]);

  useEffect(() => {
    if (activePage === "currentOrders") {
      setNewOrderAlert(false);
    }
  }, [activePage]);

  const renderPage = () => {
    switch (activePage) {
      case "profile": return <ProfilePage vendor={vendor} />;
      case "addProducts": return <AddProductPage vendor={vendor} />;
      case "myProducts": return <MyProductsPage vendor={vendor} />;
      case "currentOrders":
        return (
          <CurrentOrdersPage
            onCountUpdate={setPendingCount}
            refreshTrigger={refreshOrders}
          />
        );
      case "myOrders": return <MyOrdersPage vendor={vendor} />;
      case "earnings": return <MyEarningsPage vendor={vendor} />;
      default: return <CurrentOrdersPage />;
    }
  };

  return (
    <div className="mbvx-page">
      <div className="mbvx-shell">

        {!audioEnabled && (
          <div className="mbvx-audio-overlay" onClick={handleEnableAudio}>
            🔊 Tap to Enable Order Sound
          </div>
        )}

        <VendorNavbar vendor={vendor} />

        {showToast && (
          <div className="mbvx-order-toast">
            🔔 New Order Received!
            <button onClick={() => setShowToast(false)}>✖</button>
          </div>
        )}

        <div className="mbvx-layout">

          <VendorSidebar
            vendor={vendor}
            pendingCount={pendingCount}
            newOrderAlert={newOrderAlert}
            activePage={activePage}
            setActivePage={(page) => {
              navigate(`/vendor/dashboard?page=${page}`);
            }}
          />

          <div className="mbvx-main">
            {renderPage()}
          </div>

        </div>
      </div>
    </div>
  );
}

export default VendorDashboard;