import React, { useEffect, useState } from "react";
import Axios from "axios";
import { io } from "socket.io-client";
import { useLocation, useNavigate } from "react-router-dom";
import { messaging } from "../../firebase";
import { getToken, onMessage } from "firebase/messaging";

import VendorNavbar from "./VendorNavbar";
import VendorSidebar from "./VendorSidebar";

import ProfilePage from "../DashboardPages/ProfilePage";
import AddProductPage from "../DashboardPages/AddProductPage";
import MyProductsPage from "../DashboardPages/MyProductsPage";
import CurrentOrdersPage from "../DashboardPages/CurrentOrdersPage";
import MyOrdersPage from "../DashboardPages/MyOrdersPage";
import MyEarningsPage from "../DashboardPages/MyEarningsPage";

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

  // ✅ NEW — FCM setup, runs ONCE at dashboard level (browser permission + Notification API)
  useEffect(() => {
    if ("Notification" in window && Notification.permission !== "granted") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const setupPush = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
        const permission = await Notification.requestPermission();

        if (permission === "granted") {
          const fcmToken = await getToken(messaging, {
            vapidKey: "BFQMAv20DwvYjM4K0dCfdX5giCLNErBB0SH7LgmpUMoVrDx3i_i6m9VguQDUiqdn2XwXxKC-9vCfFHr6IYEgQhs",
            serviceWorkerRegistration: registration
          });

          const token = localStorage.getItem("vendorToken");
          await Axios.post(
            `${import.meta.env.VITE_VENDOR_BASE_URL}/save-fcm-token`,
            { fcmToken },
            { headers: { Authorization: `Bearer ${token}` } }
          );
        }
      } catch (err) {
        console.log("Vendor FCM setup error:", err);
      }
    };

    setupPush();

    // ✅ single foreground listener for the whole dashboard, not per-page
    const unsubscribe = onMessage(messaging, (payload) => {
      const { title, body } = payload.notification || {};
      if (Notification.permission === "granted") {
        new Notification(title || "New Order", { body, icon: "/logo.png" });
      }
      if (audioEnabled) playNotificationSound();

      setShowToast(true);
      setNewOrderAlert(true);
      setTimeout(() => setShowToast(false), 4000);
      setRefreshOrders(prev => !prev);
      fetchPendingCount();
    });

    return () => unsubscribe();
  }, [audioEnabled]);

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

  // socket — live refresh while tab is open (unchanged, still audio-gated)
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
    <div className="vd-page">
      <div className="vendor-dashboard-container">

        {!audioEnabled && (
          <div className="vd-audio-overlay" onClick={handleEnableAudio}>
            🔊 Tap to Enable Order Sound
          </div>
        )}

        <VendorNavbar vendor={vendor} />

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
            activePage={activePage}
            setActivePage={(page) => {
              navigate(`/vendor/dashboard?page=${page}`);
            }}
          />

          <div className="dashboard-content">
            {renderPage()}
          </div>

        </div>
      </div>
    </div>
  );
}

export default VendorDashboard;