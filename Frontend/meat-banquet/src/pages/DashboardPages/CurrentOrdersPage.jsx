import React, { useEffect, useState } from "react";
import axios from "axios";
import "./CurrnetOrdersPage.css";

function CurrentOrdersPage({ onCountUpdate, refreshTrigger }) {

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // ✅ FORMAT ITEM LABEL (CORE FIX)
  const getItemLabel = (item) => {
    const product = item.productId || {};
    const qty = item.quantity;

    if (product.weightType === "variable") {
      return `${qty} ${product.unit || "kg"}`;
    }

    if (product.weightType === "fixed") {
      const fw = product.fixedWeight || {};

      if (fw.pieces && fw.minWeight && fw.maxWeight) {
        return `${qty} × ${fw.pieces} pcs (${fw.minWeight}-${fw.maxWeight}g)`;
      }

      if (fw.pieces) {
        return `${qty} × Pack of ${fw.pieces}`;
      }

      if (fw.minWeight && fw.maxWeight) {
        return `${qty} × (${fw.minWeight}-${fw.maxWeight}g)`;
      }

      return `${qty} pack`;
    }

    return `${qty}`;
  };

  // ─── FETCH ORDERS ─────────────────────────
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

      const pending = fetchedOrders.filter(o => o.status === "placed").length;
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

  useEffect(() => {
    fetchOrders();
  }, [refreshTrigger]);

  // ─── UPDATE STATUS ─────────────────────────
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

  // ─── RENDER ───────────────────────────────
  return (
    <div className="orders-container">

      <h2 className="orders-title">Current Orders</h2>

      {loading && (
        <p className="no-orders">Loading orders...</p>
      )}

      {!loading && orders.length === 0 && (
        <p className="no-orders">No active orders right now</p>
      )}

      {!loading && orders.map((order) => (

        <div className="order-card" key={order._id}>

          {/* ORDER ID */}
          <p className="order-id">
            Order ID: <span>{order._id}</span>
          </p>

          {/* ITEMS */}
          <div className="items">
            {order.items.map((item, index) => (

              <div key={index} className="item-row">

                <p className="product-name">
                  {item.productId?.name || "Product"}
                </p>

                {/* ✅ UPDATED QUANTITY DISPLAY */}
                <p className="product-qty">
                  {getItemLabel(item)}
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

          {/* STATUS */}
          <span className={`order-status status-${order.status.replace(/\s+/g, "-")}`}>
            {order.status}
          </span>

          {/* ACTIONS */}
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