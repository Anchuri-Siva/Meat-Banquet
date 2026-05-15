import React, { useEffect, useRef, useState } from "react";
import Axios from "axios";
import { io } from "socket.io-client";
import "./CurrentOrders.css";

// ── helpers ────────────────────────────────────────────────────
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

function StatusBadge({ status }) {
  const map = {
    placed:            { label: "Placed",          cls: "placed" },
    preparing:         { label: "Preparing",        cls: "preparing" },
    "out for delivery":{ label: "Out for Delivery", cls: "out" },
    delivered:         { label: "Delivered",        cls: "delivered" },
    cancelled:         { label: "Cancelled",        cls: "cancelled" },
  };
  const s = map[status] || { label: status, cls: "" };
  return <span className={`co-badge co-badge--${s.cls}`}>{s.label}</span>;
}

// ── component ──────────────────────────────────────────────────
function CurrentOrders() {
  const [groupedOrders, setGroupedOrders] = useState({});
  const [loading, setLoading]             = useState(true);
  const socketRef   = useRef(null);
  const audioRef    = useRef(new Audio("/notification-2.mp3"));
  const interacted  = useRef(false);
  const [soundReady, setSoundReady] = useState(false);

  const groupByDate = (orders) =>
    orders.reduce((acc, order) => {
      const date = new Date(order.createdAt).toLocaleDateString("en-GB");
      if (!acc[date]) {
        acc[date] = { orders: [], stats: { placed: 0, preparing: 0, "out for delivery": 0 } };
      }
      acc[date].orders.push(order);
      if (acc[date].stats[order.status] !== undefined) acc[date].stats[order.status]++;
      return acc;
    }, {});

  const fetchOrders = async () => {
    console.log("🔥 FETCH ORDERS FUNCTION CALLED");

    try {
      const token = localStorage.getItem("adminToken");
      console.log("🔑 TOKEN:", token);

      const url = import.meta.env.VITE_ADMIN_CURRENT_ORDERS_URL;
      console.log("🌐 API URL:", url);

      const res = await Axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log("✅ RESPONSE:", res.data);

      setGroupedOrders(groupByDate(res.data.orders || []));
    } catch (err) {
      console.log("❌ ERROR:", err.response || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  console.log("🚀 useEffect triggered");
  fetchOrders();
}, []);

  // Sound unlock on first click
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
  if ("Notification" in window) {
    if (Notification.permission !== "granted") {
      Notification.requestPermission().then((permission) => {
        console.log("🔔 Notification permission:", permission);
      });
    }
  }
}, []);

  // Socket
  useEffect(() => {
  let socket;

  const connectSocket = async () => {
    try {
      // 🔥 Wake up backend (VERY IMPORTANT for Render)
      await fetch(import.meta.env.VITE_SOCKET_URL);

      socket = io(import.meta.env.VITE_SOCKET_URL, {
        path: "/socket.io",
        transports: ["polling", "websocket"], // 👈 polling FIRST (important)
        withCredentials: true,
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 2000,
        reconnectionDelayMax: 10000,     // ← add this
        timeout: 20000,                  // ← add this

      });

      socketRef.current = socket;

      socket.on("connect", () => {
        console.log("✅ Socket connected:", socket.id);
        socket.emit("joinAdminRoom");
      });

      socket.on("newOrder", (order) => {
  console.log("🔥 New order received", order);

  // 🔔 NOTIFICATION
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("🛒 New Order!", {
      body: order?.userId?.name 
        ? `Order from ${order.userId.name}` 
        : "You got a new order",
      icon: "/logo.png",
    });
  }

  // 🔊 SOUND (already good)
  if (interacted.current) {
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {});
  }

  // 🔄 OPTIONAL (keep or remove)
  fetchOrders();
});

      socket.on("connect_error", (err) => {
        console.log("❌ Socket error:", err.message);
      });

    } catch (err) {
      console.log("Wake-up error:", err.message);
    }
  };

  connectSocket();

  return () => {
    if (socket) socket.disconnect();
  };
}, []);

  const updateStatus = async (id, status) => {
    try {
      const token = localStorage.getItem("adminToken");
      await Axios.patch(
        `${import.meta.env.VITE_ADMIN_UPDATE_ORDER_STATUS_URL}/${id}`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchOrders();
    } catch (err) { console.log(err.message); }
  };

  const dates = Object.keys(groupedOrders).sort((a, b) => new Date(b) - new Date(a));

  return (
    <div className="co-page">

      {!soundReady && (
        <div className="co-sound-banner">
          🔔 Click anywhere once to enable order notification sounds
        </div>
      )}

      <div className="co-page-header">
        <h2 className="co-page-title">Current Orders</h2>
        <button className="co-refresh-btn" onClick={fetchOrders}>↺ Refresh</button>
      </div>

      {loading && <p className="co-empty">Loading orders…</p>}
      {!loading && dates.length === 0 && <p className="co-empty">No active orders right now</p>}

      {dates.map((date) => {
        const { orders, stats } = groupedOrders[date];
        return (
          <div key={date} className="co-date-section">

            <div className="co-date-header">
              <span className="co-date-label">📅 {date}</span>
              <div className="co-stats">
                <span className="co-stat co-stat--placed">🟡 {stats.placed} Placed</span>
                <span className="co-stat co-stat--prep">🔵 {stats.preparing} Preparing</span>
                <span className="co-stat co-stat--out">🟠 {stats["out for delivery"]} Out</span>
              </div>
            </div>

            {orders.map((order) => (
              <div key={order._id} className="co-card">

                {/* TOP ROW */}
                <div className="co-card-top">
                  <div>
                    <p className="co-order-id">#{order._id.toUpperCase()}</p>
                    <p className="co-order-time">{new Date(order.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <div className="co-card-grid">

                  {/* CUSTOMER */}
                  <div className="co-section">
                    <p className="co-section-label">Customer</p>
                    <p className="co-section-val">{order.userId?.name}</p>
                    <p className="co-section-sub">{order.deliveryAddress?.phoneNumber}</p>
                    <p className="co-section-sub">
                      {[order.deliveryAddress?.street, order.deliveryAddress?.area, order.deliveryAddress?.city]
                        .filter(Boolean).join(", ")}
                    </p>
                  </div>

                  {/* VENDOR */}
                  <div className="co-section">
                    <p className="co-section-label">Vendor</p>
                    <p className="co-section-val">{order.vendorId?.shopName}</p>
                    <p className="co-section-sub">{order.vendorId?.name}</p>
                    <p className="co-section-sub co-address">
                        {[
                          order.vendorId?.shopAddress?.street,
                          order.vendorId?.shopAddress?.area,
                          order.vendorId?.shopAddress?.city
                        ].filter(Boolean).join(", ")}
                      </p>
                    <p className="co-section-sub">{order.vendorId?.phoneNumber}</p>
                  </div>

                </div>

                {/* ITEMS */}
                <div className="co-items">
                  <p className="co-section-label">Items</p>
                  {order.items.map((item, i) => (
                    <div key={i} className="co-item-row">
                      <span className="co-item-name">{item.productId?.name}</span>
                      <span className="co-item-qty">{getItemLabel(item)}</span>
                      <span className="co-item-price">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>

                {/* PRICING */}
                <div className="co-pricing">
                  <div className="co-pricing-row"><span>Items</span><span>₹{order.itemsTotal}</span></div>
                  <div className="co-pricing-row"><span>Delivery</span><span>₹{order.deliveryCharges}</span></div>
                  <div className="co-pricing-row"><span>Packaging</span><span>₹{order.packagingCharge}</span></div>
                  <div className="co-pricing-row co-pricing-total"><span>Total</span><span>₹{order.totalAmount}</span></div>
                </div>

                {/* ACTIONS */}
                <div className="co-actions">
                  {order.status === "placed" && (
                    <button className="co-btn co-btn--accept" onClick={() => updateStatus(order._id, "preparing")}>
                      ✅ Accept
                    </button>
                  )}
                  {order.status === "preparing" && (
                    <button className="co-btn co-btn--dispatch" onClick={() => updateStatus(order._id, "out for delivery")}>
                      🚚 Dispatch
                    </button>
                  )}
                  {order.status === "out for delivery" && (
                    <button className="co-btn co-btn--delivered" onClick={() => updateStatus(order._id, "delivered")}>
                      📦 Delivered
                    </button>
                  )}
                  {!["delivered", "cancelled"].includes(order.status) && (
                    <button className="co-btn co-btn--cancel" onClick={() => updateStatus(order._id, "cancelled")}>
                      ✕ Cancel
                    </button>
                  )}
                </div>

              </div>
            ))}

          </div>
        );
      })}
    </div>
  );
}

export default CurrentOrders;



