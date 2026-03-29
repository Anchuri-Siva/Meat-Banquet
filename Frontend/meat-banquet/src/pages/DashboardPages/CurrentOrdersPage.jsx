import React, { useEffect, useState } from "react";
import axios from "axios";
import "./CurrnetOrdersPage.css";

function CurrentOrdersPage({ onCountUpdate, refreshTrigger }) {

  useEffect(() => {
    fetchOrders();
  }, [refreshTrigger]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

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

      // update pending count globally
      const pending = fetchedOrders.filter(
        (o) => o.status === "placed"
      ).length;

      if (onCountUpdate) onCountUpdate(pending);

    } catch (err) {
      console.error("Fetch orders error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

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

      // refresh orders after update
      fetchOrders();

    } catch (err) {
      console.error("Status update error:", err);
    }
  };

  return (
    <div className="orders-container">

      <h2 className="orders-title">Current Orders</h2>

      {loading && <p className="no-orders">Loading orders...</p>}

      {!loading && orders.length === 0 && (
        <p className="no-orders">No active orders right now</p>
      )}

      {!loading && orders.map((order) => (
        <div className="order-card" key={order._id}>

          <p className="order-id">
            Order ID: <span>{order._id}</span>
          </p>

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

          <p className="order-total">
            Items Total: ₹
            {order.items.reduce(
              (sum, item) => sum + item.price * item.quantity,
              0
            )}
          </p>

          <p className="order-time">
            {new Date(order.createdAt).toLocaleString()}
          </p>

          <span
            className={`order-status status-${order.status.replace(/\s+/g, "-")}`}
          >
            {order.status}
          </span>

          <div className="order-actions">

            {order.status === "placed" && (
              <button
                className="order-btn btn-accept"
                onClick={() =>
                  updateStatus(order._id, "preparing")
                }
              >
                ✅ Accept Order
              </button>
            )}

            {order.status === "preparing" && (
              <button
                className="order-btn btn-delivery"
                onClick={() =>
                  updateStatus(order._id, "out for delivery")
                }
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