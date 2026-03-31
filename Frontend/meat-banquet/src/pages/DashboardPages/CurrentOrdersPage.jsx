import React, { useEffect, useState } from "react";
import axios from "axios";
import "./CurrnetOrdersPage.css";

function CurrentOrdersPage({ onCountUpdate, refreshTrigger }) {

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // ─── FETCH ORDERS ───────────────────────────────────────────
  const fetchOrders = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        import.meta.env.VITE_VENDOR_ORDERS_URL,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("vendorToken")}`,
          },
        }
      );

      const fetchedOrders = res.data.orders || [];
      setOrders(fetchedOrders);

      // UPDATE SIDEBAR BADGE COUNT
      const pending = fetchedOrders.filter(o => o.status === "placed").length;
      if (onCountUpdate) onCountUpdate(pending);

    } catch (err) {
      console.error("Fetch orders error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ─── INITIAL FETCH ───────────────────────────────────────────
  useEffect(() => {
    fetchOrders();
  }, []);

  // ─── REFRESH TRIGGER (from socket in dashboard) ──────────────
  useEffect(() => {
    fetchOrders();
  }, [refreshTrigger]);

  // ─── UPDATE ORDER STATUS ─────────────────────────────────────
  const updateStatus = async (id, status) => {
    try {
      await axios.put(
        `${import.meta.env.VITE_ORDERS_STATUS_UPDATE_URL}/${id}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("vendorToken")}`,
          },
        }
      );

      fetchOrders();

    } catch (err) {
      console.error("Status update error:", err);
    }
  };

  // ─── RENDER ──────────────────────────────────────────────────
  return (
    <div className="orders-container">

      <h2 className="orders-title">Current Orders</h2>

      {/* LOADING STATE */}
      {loading && (
        <p className="no-orders">Loading orders...</p>
      )}

      {/* EMPTY STATE */}
      {!loading && orders.length === 0 && (
        <p className="no-orders">No active orders right now</p>
      )}

      {/* ORDER CARDS */}
      {!loading && orders.map((order) => (
        <div className="order-card" key={order._id}>

          {/* ORDER ID */}
          <p className="order-id">
            Order ID: <span>{order._id}</span>
          </p>

          {/* ITEMS LIST */}
          <div className="items">
            {order.items.map((item, index) => (
              <div key={index} className="item-row">
                <p className="product-name">
                  {item.productId?.name || "Product"}
                </p>
                <p className="product-qty">
                  Qty: {item.quantity} kg
                </p>
              </div>
            ))}
          </div>

          {/* TOTAL */}
          <p className="order-total">
            Items Total: ₹{order.items.reduce(
              (sum, item) => sum + item.price * item.quantity, 0
            )}
          </p>

          {/* TIME */}
          <p className="order-time">
            {new Date(order.createdAt).toLocaleString()}
          </p>

          {/* STATUS BADGE */}
          <span className={`order-status status-${order.status.replace(/\s+/g, "-")}`}>
            {order.status}
          </span>

          {/* ACTION BUTTONS */}
          <div className="order-actions">

            {order.status === "placed" && (
              <button
                className="order-btn btn-accept"
                onClick={() => updateStatus(order._id, "preparing")}
              >
                ✅ Accept Order
              </button>
            )}

            {order.status === "preparing" && (
              <button
                className="order-btn btn-delivery"
                onClick={() => updateStatus(order._id, "out for delivery")}
              >
                🚚 Send to Delivery
              </button>
            )}

          </div>

        </div>
      ))}

    </div>
  );
}

export default CurrentOrdersPage;