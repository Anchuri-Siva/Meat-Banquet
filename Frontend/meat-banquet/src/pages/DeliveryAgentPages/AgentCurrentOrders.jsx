import React, { useEffect, useRef, useState } from "react";
import Axios from "axios";
import { io } from "socket.io-client";
import "./AgentCurrentOrders.css";

function getItemLabel(item) {
  const wt = item.weightType || item.productId?.weightType || "variable";
  if (wt === "fixed") {
    const fw = item.fixedWeight || item.productId?.fixedWeight || {};
    const parts = [];
    if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g–${fw.maxWeight}g`);
    else if (fw.minWeight) parts.push(`${fw.minWeight}g`);
    else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`);
    if (fw.pieces) parts.push(`${fw.pieces} pcs`);
    return parts.length ? `1 pack · ${parts.join(" · ")}` : "1 pack";
  }
  const unit = item.productId?.unit || "kg";
  return `${item.quantity} ${unit}`;
}

function AgentCurrentOrders() {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const socketRef = useRef(null);
  const audioRef = useRef(new Audio("/notification-2.mp3"));
  const interacted = useRef(false);
  const [soundReady, setSoundReady] = useState(false);

  const token = localStorage.getItem("deliveryToken");

  const fetchCurrentOrder = async () => {
    try {
      const res = await Axios.get(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/current-order`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrder(res.data.order || null);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCurrentOrder(); }, []);

  // sound unlock
  useEffect(() => {
    const unlock = () => {
      interacted.current = true;
      audioRef.current.play()
        .then(() => { audioRef.current.pause(); audioRef.current.currentTime = 0; setSoundReady(true); })
        .catch(() => {});
      window.removeEventListener("click", unlock);
    };
    window.addEventListener("click", unlock);
    return () => window.removeEventListener("click", unlock);
  }, []);

  useEffect(() => {
    if ("Notification" in window && Notification.permission !== "granted") {
      Notification.requestPermission();
    }
  }, []);

  // socket
  useEffect(() => {
    let socket;
    const agentId = JSON.parse(atob(token.split(".")[1]))?.id; // decode JWT payload for id

    const connectSocket = async () => {
      try {
        await fetch(import.meta.env.VITE_SOCKET_URL);

        socket = io(import.meta.env.VITE_SOCKET_URL, {
          path: "/socket.io",
          transports: ["polling", "websocket"],
          withCredentials: true,
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 2000,
          reconnectionDelayMax: 10000,
          timeout: 20000,
        });

        socketRef.current = socket;

        socket.on("connect", () => {
          console.log("✅ Agent socket connected:", socket.id);
          if (agentId) socket.emit("joinAgentRoom", agentId);
        });

        socket.on("orderAssigned", (newOrder) => {
          console.log("📦 New order assigned", newOrder);

          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("📦 New Delivery!", {
              body: `Pick up from ${newOrder?.vendorId?.shopName || "vendor"}`,
              icon: "/logo.png",
            });
          }

          if (interacted.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          }

          setOrder(newOrder);
        });

        socket.on("connect_error", (err) => {
          console.log("❌ Socket error:", err.message);
        });

      } catch (err) {
        console.log("Wake-up error:", err.message);
      }
    };

    connectSocket();
    return () => { if (socket) socket.disconnect(); };
  }, [token]);

  const acceptOrder = async () => {
    try {
      setBusy(true);
      await Axios.post(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/accept-order/${order._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchCurrentOrder();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to accept");
    } finally {
      setBusy(false);
    }
  };

  const rejectOrder = async () => {
    if (!window.confirm("Reject this order? It will be sent back for reassignment.")) return;
    try {
      setBusy(true);
      await Axios.post(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/reject-order/${order._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrder(null);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to reject");
    } finally {
      setBusy(false);
    }
  };

  const markPickedUp = async () => {
    try {
      setBusy(true);
      await Axios.put(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/order/${order._id}/picked-up`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchCurrentOrder();
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  const markDelivered = async () => {
    if (!window.confirm("Confirm this order has been delivered?")) return;
    try {
      setBusy(true);
      await Axios.put(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/order/${order._id}/delivered`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrder(null);
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="ac-empty">Loading...</p>;

  return (
    <div className="ac-page">
      {!soundReady && (
        <div className="ac-sound-banner">
          🔔 Tap anywhere once to enable delivery notification sounds
        </div>
      )}

      <h2 className="ac-title">Current Delivery</h2>

      {!order && <p className="ac-empty">No order assigned right now. Stay online to receive one.</p>}

      {order && (
        <div className="ac-card">
          <p className="ac-order-id">#{order._id.toUpperCase()}</p>

          <div className="ac-section">
            <p className="ac-section-label">Pickup From</p>
            <p className="ac-section-val">{order.vendorId?.shopName}</p>
            <p className="ac-section-sub">
              {[order.vendorId?.shopAddress?.street, order.vendorId?.shopAddress?.area, order.vendorId?.shopAddress?.city]
                .filter(Boolean).join(", ")}
            </p>
            <p className="ac-section-sub">📞 {order.vendorId?.phoneNumber}</p>
          </div>
          {/* ✅ NEW — item list */}
          {/* ✅ Item list — correctly labeled for fixed vs variable */}
          <div className="ac-section">
            <p className="ac-section-label">Items</p>
            {order.items?.map((item, i) => (
              <div key={i} className="ac-item-row">
                <span className="ac-item-name">{item.productId?.name || "Item"}</span>
                <span className="ac-item-qty">{getItemLabel(item)}</span>
              </div>
            ))}
          </div>


          <div className="ac-section">
            <p className="ac-section-label">Deliver To</p>
            <p className="ac-section-val">{order.userId?.name}</p>
            <p className="ac-section-sub">
              {[order.deliveryAddress?.street, order.deliveryAddress?.area, order.deliveryAddress?.city]
                .filter(Boolean).join(", ")}
            </p>
            <p className="ac-section-sub">📞 {order.deliveryAddress?.phoneNumber}</p>
          </div>

          <div className="ac-section">
            <p className="ac-section-label">Order Value</p>
            <p className="ac-section-val">₹{order.totalAmount}</p>
          </div>

          <div className="ac-actions">
            {!order.agentAcceptedAt && (
              <>
                <button className="ac-btn ac-btn--accept" disabled={busy} onClick={acceptOrder}>
                  ✅ Accept
                </button>
                <button className="ac-btn ac-btn--reject" disabled={busy} onClick={rejectOrder}>
                  ✕ Reject
                </button>
              </>
            )}

            {order.agentAcceptedAt && !order.pickedUpAt && (
              <button className="ac-btn ac-btn--pickup" disabled={busy} onClick={markPickedUp}>
                📦 Picked Up
              </button>
            )}

            {order.agentAcceptedAt && order.pickedUpAt && (
              <button className="ac-btn ac-btn--delivered" disabled={busy} onClick={markDelivered}>
                🏁 Mark Delivered
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AgentCurrentOrders;