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

const STEPS = ["Assigned", "Accepted", "Picked up"];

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

  // ── view helpers (display only) ──
  const stage = order
    ? !order.agentAcceptedAt ? 0 : !order.pickedUpAt ? 1 : 2
    : 0;

  const vendorAddress = [
    order?.vendorId?.shopAddress?.street,
    order?.vendorId?.shopAddress?.area,
    order?.vendorId?.shopAddress?.city,
  ].filter(Boolean).join(", ");

  const customerAddress = [
    order?.deliveryAddress?.street,
    order?.deliveryAddress?.area,
    order?.deliveryAddress?.city,
  ].filter(Boolean).join(", ");

  if (loading) {
    return (
      <div className="ac-page">
        <div className="ac-skeleton" />
        <div className="ac-skeleton ac-skeleton--tall" />
      </div>
    );
  }

  return (
    <div className="ac-page">
      {!soundReady && (
        <div className="ac-sound-banner">
          <span className="ac-sound-icon">🔔</span>
          Tap anywhere once to turn on delivery sounds
        </div>
      )}

      <div className="ac-head">
        <h2 className="ac-title">Current delivery</h2>
        {order && <span className="ac-order-id">#{order._id.slice(-6).toUpperCase()}</span>}
      </div>

      {!order && (
        <div className="ac-empty-card">
          <span className="ac-empty-icon">🛵</span>
          <p className="ac-empty-title">No delivery right now</p>
          <p className="ac-empty-sub">Stay online and new orders will show up here.</p>
        </div>
      )}

      {order && (
        <>
          {/* progress */}
          <div className="ac-steps">
            {STEPS.map((label, i) => (
              <div
                key={label}
                className={`ac-step ${i < stage ? "done" : ""} ${i === stage ? "current" : ""}`}
              >
                <span className="ac-step-dot">{i < stage ? "✓" : i + 1}</span>
                <span className="ac-step-label">{label}</span>
              </div>
            ))}
          </div>

          {/* route */}
          <div className="ac-card">
            <div className="ac-route">
              <div className="ac-stop ac-stop--pickup">
                <span className="ac-stop-dot" />
                <div className="ac-stop-body">
                  <p className="ac-section-label">Pick up from</p>
                  <p className="ac-section-val">{order.vendorId?.shopName}</p>
                  {vendorAddress && <p className="ac-section-sub">{vendorAddress}</p>}
                </div>
                {order.vendorId?.phoneNumber && (
                  <a className="ac-call" href={`tel:${order.vendorId.phoneNumber}`} aria-label="Call vendor">
                    📞
                  </a>
                )}
              </div>

              <div className="ac-stop ac-stop--drop">
                <span className="ac-stop-dot" />
                <div className="ac-stop-body">
                  <p className="ac-section-label">Deliver to</p>
                  <p className="ac-section-val">{order.userId?.name}</p>
                  {customerAddress && <p className="ac-section-sub">{customerAddress}</p>}
                </div>
                {order.deliveryAddress?.phoneNumber && (
                  <a className="ac-call" href={`tel:${order.deliveryAddress.phoneNumber}`} aria-label="Call customer">
                    📞
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* items */}
          <div className="ac-card">
            <p className="ac-section-label">Items ({order.items?.length || 0})</p>
            {order.items?.map((item, i) => (
              <div key={i} className="ac-item-row">
                <span className="ac-item-name">{item.productId?.name || "Item"}</span>
                <span className="ac-item-qty">{getItemLabel(item)}</span>
              </div>
            ))}

            <div className="ac-total">
              <span>Order value</span>
              <strong>₹{order.totalAmount}</strong>
            </div>
          </div>

          {/* actions */}
          <div className="ac-actions">
            {!order.agentAcceptedAt && (
              <>
                <button className="ac-btn ac-btn--reject" disabled={busy} onClick={rejectOrder}>
                  Reject
                </button>
                <button className="ac-btn ac-btn--accept" disabled={busy} onClick={acceptOrder}>
                  Accept order
                </button>
              </>
            )}

            {order.agentAcceptedAt && !order.pickedUpAt && (
              <button className="ac-btn ac-btn--pickup" disabled={busy} onClick={markPickedUp}>
                Mark picked up
              </button>
            )}

            {order.agentAcceptedAt && order.pickedUpAt && (
              <button className="ac-btn ac-btn--delivered" disabled={busy} onClick={markDelivered}>
                Mark delivered
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default AgentCurrentOrders;