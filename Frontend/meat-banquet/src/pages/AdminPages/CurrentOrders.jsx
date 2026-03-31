import React, { useEffect, useRef, useState } from "react";
import Axios from "axios";
import { io } from "socket.io-client";
import "./CurrentOrders.css";

function CurrentOrders() {

  const [groupedOrders, setGroupedOrders] = useState({});
  const socketRef = useRef(null);
  const audioRef = useRef(new Audio("/notification-2.mp3"));
  const hasInteracted = useRef(false);
  const [showClickMessage, setShowClickMessage] = useState(true);

  // ─── GROUP ORDERS BY DATE ────────────────────────────────────
  const groupOrdersByDate = (orders) => {
    return orders.reduce((acc, order) => {
      const date = new Date(order.createdAt).toLocaleDateString();

      if (!acc[date]) {
        acc[date] = {
          orders: [],
          stats: {
            placed: 0,
            preparing: 0,
            "out for delivery": 0,
          },
        };
      }

      acc[date].orders.push(order);
      if (acc[date].stats[order.status] !== undefined) {
        acc[date].stats[order.status]++;
      }

      return acc;
    }, {});
  };

  // ─── FETCH ORDERS ────────────────────────────────────────────
  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem("adminToken");

      const res = await Axios.get(
        import.meta.env.VITE_ADMIN_CURRENT_ORDERS_URL,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const grouped = groupOrdersByDate(res.data.orders);
      setGroupedOrders(grouped);

    } catch (err) {
      console.log("Fetch error:", err.message);
    }
  };

  // ─── INITIAL FETCH ───────────────────────────────────────────
  useEffect(() => {
    fetchOrders();
  }, []);

  // ─── SOUND UNLOCK ON FIRST CLICK ────────────────────────────
  useEffect(() => {

  const unlockAudio = () => {

      hasInteracted.current = true;

      audioRef.current
        .play()
        .then(() => {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;

          console.log("🔊 Sound unlocked");

          setShowClickMessage(false); // hide message
        })
        .catch(() => {});

      window.removeEventListener("click", unlockAudio);

    };

    window.addEventListener("click", unlockAudio);

    return () => window.removeEventListener("click", unlockAudio);

  }, []);
  // ─── SOCKET SETUP ────────────────────────────────────────────
  useEffect(() => {
    // prevent double connect in React StrictMode dev
    if (socketRef.current?.connected) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Admin socket connected:", socket.id);
      socket.emit("joinAdminRoom");
    });

    socket.on("disconnect", (reason) => {
      console.log("Socket disconnected:", reason);
    });

    socket.on("connect_error", (err) => {
      console.log("Socket connection error:", err.message);
    });

    socket.on("newOrder", (data) => {
      console.log("New order received:", data);

      // PLAY NOTIFICATION SOUND
      if (hasInteracted.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      } else {
        console.log("🔇 Waiting for user interaction...");
      }

      fetchOrders();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // ─── UPDATE ORDER STATUS ─────────────────────────────────────
  const updateStatus = async (id, status) => {
    try {
      const token = localStorage.getItem("adminToken");

      await Axios.patch(
        `${import.meta.env.VITE_ADMIN_UPDATE_ORDER_STATUS_URL}/${id}`,
        { status },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // UPDATE UI WITHOUT REFETCH
      setGroupedOrders((prev) => {
        const updated = {};

        for (let date in prev) {
          const updatedOrders = prev[date].orders.map((order) =>
            order._id === id ? { ...order, status } : order
          );

          const stats = {
            placed: 0,
            preparing: 0,
            "out for delivery": 0,
          };

          updatedOrders.forEach((o) => {
            if (stats[o.status] !== undefined) stats[o.status]++;
          });

          updated[date] = { orders: updatedOrders, stats };
        }

        return updated;
      });

    } catch (err) {
      console.log("Status update error:", err.message);
    }
  };

  // ─── RENDER ──────────────────────────────────────────────────
  return (
    <div className="orders-container">

      {showClickMessage && (
        <div className="sound-warning">
          🔔 Click anywhere once to enable order notification sounds
        </div>
      )}

      <h2>📦 Current Orders</h2>

      {/* EMPTY STATE */}
      {Object.keys(groupedOrders).length === 0 && (
        <p className="empty">No active orders</p>
      )}

      {/* DATE GROUPS */}
      {Object.keys(groupedOrders).map((date) => {
        const data = groupedOrders[date];

        return (
          <div key={date} className="date-section">

            {/* DATE HEADER + STATS */}
            <div className="date-header">
              <h3>{date}</h3>
              <div className="stats">
                <span>Placed: {data.stats.placed}</span>
                <span>Preparing: {data.stats.preparing}</span>
                <span>Out: {data.stats["out for delivery"]}</span>
              </div>
            </div>

            {/* ORDER CARDS */}
            {data.orders.map((order) => (
              <div key={order._id} className="order-card">

                {/* ID + STATUS */}
                <h4>Order ID: {order._id}</h4>
                <p>
                  <b>Status:</b>{" "}
                  <span className={`status ${order.status.replace(/\s/g, "")}`}>
                    {order.status}
                  </span>
                </p>

                {/* CUSTOMER */}
                <p><b>Customer:</b> {order.userId?.name}</p>
                <p><b>Phone:</b> {order.deliveryAddress?.phoneNumber}</p>
                <p>
                  <b>Address:</b>{" "}
                  {order.deliveryAddress?.street},{" "}
                  {order.deliveryAddress?.area},{" "}
                  {order.deliveryAddress?.city}
                </p>

                <hr />

                {/* VENDOR */}
                <p><b>Vendor:</b> {order.vendorId?.shopName}</p>
                <p><b>Owner:</b> {order.vendorId?.name}</p>
                <p><b>Vendor Phone:</b> {order.vendorId?.phoneNumber}</p>
                <p><b>Shop Area:</b> {order.vendorId?.shopAddress?.area}</p>

                <hr />

                {/* ITEMS */}
                {order.items.map((item, i) => (
                  <p key={i}>
                    {item.productId?.name} × {item.quantity} kg
                  </p>
                ))}

                <hr />

                {/* PRICING */}
                <p>Items Total: ₹{order.itemsTotal}</p>
                <p>Delivery Charges: ₹{order.deliveryCharges}</p>
                <p>Packaging Charges: ₹{order.packagingCharge}</p>
                <h3>Total: ₹{order.totalAmount}</h3>

                {/* ACTION BUTTONS */}
                <div className="btns">

                  {order.status === "placed" && (
                    <button
                      className="btn warning"
                      onClick={() => updateStatus(order._id, "preparing")}
                    >
                      Accept
                    </button>
                  )}

                  {order.status === "preparing" && (
                    <button
                      className="btn info"
                      onClick={() => updateStatus(order._id, "out for delivery")}
                    >
                      Out for Delivery
                    </button>
                  )}

                  {order.status === "out for delivery" && (
                    <button
                      className="btn success"
                      onClick={() => updateStatus(order._id, "delivered")}
                    >
                      Delivered
                    </button>
                  )}

                  {order.status !== "delivered" &&
                   order.status !== "cancelled" && (
                    <button
                      className="btn danger"
                      onClick={() => updateStatus(order._id, "cancelled")}
                    >
                      Cancel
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