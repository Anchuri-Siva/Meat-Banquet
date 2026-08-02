import React, { useEffect, useState } from "react";
import axios from "axios";
import "./CurrnetOrdersPage.css";

function getItemLabel(item) {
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
    if (fw.pieces) return `${qty} × Pack of ${fw.pieces}`;
    if (fw.minWeight && fw.maxWeight) return `${qty} × (${fw.minWeight}-${fw.maxWeight}g)`;
    return `${qty} pack`;
  }

  return `${qty}`;
}

function StatusBadge({ status }) {
  const map = {
    placed: { label: "Placed", cls: "co-badge--placed" },
    preparing: { label: "Preparing", cls: "co-badge--preparing" },
    "out for delivery": { label: "Out for Delivery", cls: "co-badge--out" },
  };
  const s = map[status] || { label: status, cls: "" };
  return <span className={`co-badge ${s.cls}`}>{s.label}</span>;
}

function CurrentOrdersPage({ onCountUpdate, refreshTrigger }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await axios.get(import.meta.env.VITE_VENDOR_ORDERS_URL, {
        headers: { Authorization: `Bearer ${localStorage.getItem("vendorToken")}` },
      });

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

  useEffect(() => { fetchOrders(); }, []);
  useEffect(() => { fetchOrders(); }, [refreshTrigger]);

  const updateStatus = async (id, status) => {
    try {
      setUpdatingId(id);
      await axios.put(
        `${import.meta.env.VITE_ORDERS_STATUS_UPDATE_URL}/${id}/status`,
        { status },
        { headers: { Authorization: `Bearer ${localStorage.getItem("vendorToken")}` } }
      );
      fetchOrders();
    } catch (err) {
      console.error("Status update error:", err);
      alert(err.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="co-page">

      <div className="co-header">
        <h2 className="co-title">Current Orders</h2>
        <button className="co-refresh-btn" onClick={fetchOrders}>↺ Refresh</button>
      </div>

      {loading && <p className="co-empty">Loading orders...</p>}
      {!loading && orders.length === 0 && <p className="co-empty">No active orders right now</p>}

      {!loading && orders.map((order) => (
        <div className="co-card" key={order._id}>

          <div className="co-card-top">
            <p className="co-order-id">#{order._id.slice(-8).toUpperCase()}</p>
            <StatusBadge status={order.status} />
          </div>

          <div className="co-grid">
            <div className="co-section">
              <p className="co-section-label">Customer</p>
              <p className="co-section-val">{order.userId?.name || "—"}</p>
              <p className="co-section-sub">📞 {order.userId?.phoneNumber || "—"}</p>
            </div>

            {order.deliveryAgent && (
              <div className="co-section">
                <p className="co-section-label">Delivery Agent</p>
                <p className="co-section-val">{order.deliveryAgent.name}</p>
                <p className="co-section-sub">📞 {order.deliveryAgent.phoneNumber}</p>
                <p className="co-section-sub">{order.deliveryAgent.vehicle?.type}</p>
              </div>
            )}
          </div>

          <div className="co-items">
            <p className="co-section-label">Items</p>
            {order.items.map((item, index) => (
              <div key={index} className="co-item-row">
                <span className="co-item-name">{item.productId?.name || "Product"}</span>
                <span className="co-item-qty">{getItemLabel(item)}</span>
              </div>
            ))}
          </div>

          <div className="co-footer-row">
            <p className="co-order-total">
              ₹{order.items.reduce((sum, item) => sum + item.price * item.quantity, 0)}
            </p>
            <p className="co-order-time">{new Date(order.createdAt).toLocaleString()}</p>
          </div>

          <div className="co-actions">
            {order.status === "placed" && (
              <button
                className="co-btn co-btn--accept"
                disabled={updatingId === order._id}
                onClick={() => updateStatus(order._id, "preparing")}
              >
                {updatingId === order._id ? "..." : "✅ Accept Order"}
              </button>
            )}

            {order.status === "preparing" && (
              <button
                className="co-btn co-btn--dispatch"
                disabled={updatingId === order._id}
                onClick={() => updateStatus(order._id, "out for delivery")}
              >
                {updatingId === order._id ? "..." : "🚚 Send to Delivery"}
              </button>
            )}
          </div>

        </div>
      ))}
    </div>
  );
}

export default CurrentOrdersPage;