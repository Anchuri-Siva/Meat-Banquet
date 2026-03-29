import React, { useEffect, useState } from "react";
import Axios from "axios";
import { io } from "socket.io-client";
import { useLocation } from "react-router-dom";

import VendorNavbar from "./VendorNavbar";
import VendorSidebar from "./VendorSidebar";

import ProfilePage from "../DashboardPages/ProfilePage";
import AddProductPage from "../DashboardPages/AddProductPage";
import MyProductsPage from "../DashboardPages/MyProductsPage";
import CurrentOrdersPage from "../DashboardPages/CurrentOrdersPage";
import MyOrdersPage from "../DashboardPages/MyOrdersPage";
import MyEarningsPage from "../DashboardPages/MyEarningsPage";

function VendorDashboard() {

  const location = useLocation();

  const [vendor, setVendor] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);

  const [showToast, setShowToast] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState(false);
  const [refreshOrders, setRefreshOrders] = useState(false);

  const [audioEnabled, setAudioEnabled] = useState(false);

  const params = new URLSearchParams(location.search);
  const initialPage = params.get("page") || "profile";
  const [activePage, setActivePage] = useState(initialPage);

  const AUDIO_SRC = "/notification-2.mp3";

  // 🔊 PLAY SOUND (simple & reliable)
  const playNotificationSound = () => {
    const audio = new Audio(AUDIO_SRC);
    audio.currentTime = 0;

    audio.play().catch((err) => {
      console.log("❌ Play failed:", err);
    });
  };

  // 🔓 FORCE USER CLICK (BEST PRACTICE)
  const handleEnableAudio = () => {
    const audio = new Audio(AUDIO_SRC);

    audio.play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;

        setAudioEnabled(true);
        console.log("🔓 Audio enabled");
      })
      .catch(() => {});
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const page = params.get("page");
    if (page) setActivePage(page);
  }, [location.search]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("vendorToken");

        const response = await Axios.get(
          import.meta.env.VITE_VENDOR_PROFILE_URL,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setVendor(response.data);
      } catch (error) {
        console.log("Vendor profile fetch error:", error);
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

  // 🔥 SOCKET
  useEffect(() => {
    if (!audioEnabled) return; // 🚫 WAIT UNTIL ENABLED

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
      console.log("🔥 new order event fired");

      fetchPendingCount();

      // 🔊 ALWAYS WORKS NOW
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

  // 🔥 RESET DOT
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
      default: return <ProfilePage vendor={vendor} />;
    }
  };

  return (
    <div className="vendor-dashboard-container">

      {/* 🔥 BLOCK SCREEN UNTIL CLICK */}
      {!audioEnabled && (
        <div
          onClick={handleEnableAudio}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "#000000cc",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            fontSize: "20px",
            cursor: "pointer"
          }}
        >
          🔊 Click to Enable Order Sound
        </div>
      )}

      <VendorNavbar />

      {showToast && (
        <div className="order-toast">
          🔔 New Order Received!
          <button onClick={() => setShowToast(false)}>✖</button>
        </div>
      )}

      <div className="dashboard-layout">

        <VendorSidebar
          vendor={vendor}
          pendingCount={pendingCount}
          newOrderAlert={newOrderAlert}
        />

        <div className="dashboard-content">
          {renderPage()}
        </div>

      </div>

    </div>
  );
}

export default VendorDashboard;