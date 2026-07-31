import React, { useEffect, useRef, useState } from "react";
import Axios from "axios";
import { io } from "socket.io-client";
import "./CurrentOrders.css";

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

function CurrentOrders() {
  const [groupedOrders, setGroupedOrders] = useState({});
  const [loading, setLoading]             = useState(true);
  const socketRef   = useRef(null);
  const audioRef    = useRef(new Audio("/notification-2.mp3"));
  const interacted  = useRef(false);
  const [soundReady, setSoundReady] = useState(false);

  const [dispatchOrder, setDispatchOrder] = useState(null);
  const [availableAgents, setAvailableAgents] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [assigning, setAssigning] = useState(false);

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
    try {
      const token = localStorage.getItem("adminToken");
      const res = await Axios.get(import.meta.env.VITE_ADMIN_CURRENT_ORDERS_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setGroupedOrders(groupByDate(res.data.orders || []));
    } catch (err) {
      console.log("❌ ERROR:", err.response || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, []);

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

  useEffect(() => {
    let socket;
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
          socket.emit("joinAdminRoom");
        });

        socket.on("newOrder", (order) => {
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("🛒 New Order!", {
              body: order?.userId?.name ? `Order from ${order.userId.name}` : "You got a new order",
              icon: "/logo.png",
            });
          }
          if (interacted.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          }
          fetchOrders();
        });

        socket.on("orderUpdated", () => fetchOrders());
        socket.on("orderNeedsReassignment", () => fetchOrders());

        socket.on("connect_error", (err) => console.log("❌ Socket error:", err.message));
      } catch (err) {
        console.log("Wake-up error:", err.message);
      }
    };
    connectSocket();
    return () => { if (socket) socket.disconnect(); };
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

  const openDispatch = async (order) => {
    setDispatchOrder(order);
    setLoadingAgents(true);
    try {
      const token = localStorage.getItem("adminToken");
      const res = await Axios.get(import.meta.env.VITE_ADMIN_AVAILABLE_AGENTS_URL, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAvailableAgents(res.data.agents || []);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoadingAgents(false);
    }
  };

  const assignAgent = async (agentId) => {
    try {
      setAssigning(true);
      const token = localStorage.getItem("adminToken");
      await Axios.patch(
        `${import.meta.env.VITE_ADMIN_UPDATE_ORDER_STATUS_URL}/${dispatchOrder._id}/assign`,
        { agentId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDispatchOrder(null);
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to assign agent");
    } finally {
      setAssigning(false);
    }
  };

  const takeItMyself = async () => {
    try {
      setAssigning(true);
      const token = localStorage.getItem("adminToken");
      await Axios.patch(
        `${import.meta.env.VITE_ADMIN_UPDATE_ORDER_STATUS_URL}/${dispatchOrder._id}/assign`,
        { selfDeliver: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDispatchOrder(null);
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to assign");
    } finally {
      setAssigning(false);
    }
  };

  const waitForAgent = () => {
    // No API call — order already sits unassigned in "placed".
    // The moment any agent frees up, it gets auto-offered.
    setDispatchOrder(null);
  };

  const cancelFromModal = async () => {
    if (!window.confirm("Cancel this order?")) return;
    await updateStatus(dispatchOrder._id, "cancelled");
    setDispatchOrder(null);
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

                <div className="co-card-top">
                  <div>
                    <p className="co-order-id">#{order._id.toUpperCase()}</p>
                    <p className="co-order-time">{new Date(order.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <div className="co-card-grid">
                  <div className="co-section">
                    <p className="co-section-label">Customer</p>
                    <p className="co-section-val">{order.userId?.name}</p>
                    <p className="co-section-sub">{order.deliveryAddress?.phoneNumber}</p>
                    <p className="co-section-sub">
                      {[order.deliveryAddress?.street, order.deliveryAddress?.area, order.deliveryAddress?.city]
                        .filter(Boolean).join(", ")}
                    </p>
                  </div>

                  <div className="co-section">
                    <p className="co-section-label">Vendor</p>
                    <p className="co-section-val">{order.vendorId?.shopName}</p>
                    <p className="co-section-sub">{order.vendorId?.name}</p>
                    <p className="co-section-sub co-address">
                      {[order.vendorId?.shopAddress?.street, order.vendorId?.shopAddress?.area, order.vendorId?.shopAddress?.city]
                        .filter(Boolean).join(", ")}
                    </p>
                    <p className="co-section-sub">{order.vendorId?.phoneNumber}</p>
                  </div>
                </div>

                {/* ✅ DELIVERY STATUS — covers every stage, always shows who/what */}
                {!["delivered", "cancelled"].includes(order.status) && (
                  <div className="co-delivery-status">
                    {order.status === "placed" && order.deliveryAgent && !order.agentAcceptedAt && (
                      <span className="co-pill co-pill--waiting">
                        🕓 Offer sent to {order.deliveryAgent.name} — awaiting response
                      </span>
                    )}
                    {order.status === "placed" && !order.deliveryAgent && !order.deliveryType && (
                      <span className="co-pill co-pill--alert">
                        ⚠️ No agent available — action needed
                      </span>
                    )}
                    {order.deliveryType === "agent" && order.deliveryAgent && order.agentAcceptedAt && (
                      <span className="co-pill co-pill--agent">
                        🛵 {order.deliveryAgent.name} · {order.deliveryAgent.phoneNumber}
                      </span>
                    )}
                    {order.deliveryType === "admin" && (
                      <span className="co-pill co-pill--admin">🙋 You're delivering this</span>
                    )}
                  </div>
                )}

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

                <div className="co-pricing">
                  <div className="co-pricing-row"><span>Items</span><span>₹{order.itemsTotal}</span></div>
                  <div className="co-pricing-row"><span>Delivery</span><span>₹{order.deliveryCharges}</span></div>
                  <div className="co-pricing-row"><span>Packaging</span><span>₹{order.packagingCharge}</span></div>
                  <div className="co-pricing-row co-pricing-total"><span>Total</span><span>₹{order.totalAmount}</span></div>
                </div>

                <div className="co-actions">
                  {/* ✅ Always available while placed — see offer status, or step in */}
                  {order.status === "placed" && (
                    <button className="co-btn co-btn--dispatch" onClick={() => openDispatch(order)}>
                      🚚 Manage Delivery
                    </button>
                  )}

                  {/* Admin self-delivery: manual progression through the remaining steps */}
                  {order.status === "preparing" && order.deliveryType === "admin" && (
                    <button className="co-btn co-btn--dispatch" onClick={() => updateStatus(order._id, "out for delivery")}>
                      🚚 Out for Delivery
                    </button>
                  )}

                  {order.status === "out for delivery" && order.deliveryType === "admin" && (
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

      {dispatchOrder && (
        <div className="co-modal-overlay" onClick={() => setDispatchOrder(null)}>
          <div className="co-modal" onClick={e => e.stopPropagation()}>
            <div className="co-modal-header">
              <h3>🚚 Manage Delivery — #{dispatchOrder._id.toUpperCase()}</h3>
              <button className="co-modal-close" onClick={() => setDispatchOrder(null)}>✕</button>
            </div>

            <div className="co-modal-body">
              {dispatchOrder.deliveryAgent && !dispatchOrder.agentAcceptedAt && (
                <p className="co-hint">
                  🕓 Currently offered to <b>{dispatchOrder.deliveryAgent.name}</b> ({dispatchOrder.deliveryAgent.phoneNumber}) — awaiting their response. You can wait, or override below.
                </p>
              )}

              {loadingAgents && <p>Loading available agents...</p>}

              {!loadingAgents && availableAgents.length === 0 && (
                <p className="co-hint">No other delivery agents are currently free.</p>
              )}

              {!loadingAgents && availableAgents.length > 0 && (
                <div className="co-agent-list">
                  {availableAgents.map(a => (
                    <div key={a._id} className="co-agent-row">
                      <img src={a.profileImage} alt={a.name} />
                      <div className="co-agent-info">
                        <p className="co-agent-name">{a.name}</p>
                        <p className="co-agent-sub">{a.vehicle?.type} · ⭐ {a.rating}</p>
                      </div>
                      <button className="co-btn co-btn--accept" disabled={assigning} onClick={() => assignAgent(a._id)}>
                        Offer
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="co-modal-decision-actions">
                <button className="co-btn co-btn--dispatch" disabled={assigning} onClick={takeItMyself}>
                  🙋 I'll deliver this myself
                </button>
                <button className="co-btn-secondary-self" disabled={assigning} onClick={waitForAgent}>
                  ⏳ Wait for an agent
                </button>
                <button className="co-btn co-btn--cancel" disabled={assigning} onClick={cancelFromModal}>
                  ✕ Cancel this order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CurrentOrders;