import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./AllOrders.css";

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

function AllOrders() {
  const [groupedOrders, setGroupedOrders] = useState({});
  const [loading, setLoading] = useState(true);

  const groupByDate = (orders) =>
    orders.reduce((acc, order) => {
      const date = new Date(order.createdAt).toLocaleDateString("en-GB");
      if (!acc[date]) acc[date] = { orders: [], stats: { total: 0, delivered: 0, cancelled: 0 } };
      acc[date].orders.push(order);
      acc[date].stats.total++;
      if (order.status === "delivered") acc[date].stats.delivered++;
      if (order.status === "cancelled")  acc[date].stats.cancelled++;
      return acc;
    }, {});

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("adminToken");
      const res = await Axios.get(import.meta.env.VITE_ADMIN_HISTORY_ORDERS_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setGroupedOrders(groupByDate(res.data.orders || []));
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrders(); }, []);

  const dates = Object.keys(groupedOrders).sort((a, b) => new Date(b) - new Date(a));

  return (
    <div className="ao-page">

      <div className="ao-header">
        <h2 className="ao-title">Orders History</h2>
      </div>

      {loading && <p className="ao-empty">Loading…</p>}
      {!loading && dates.length === 0 && <p className="ao-empty">No completed orders found</p>}

      {dates.map((date) => {
        const { orders, stats } = groupedOrders[date];
        return (
          <div key={date} className="ao-date-section">

            <div className="ao-date-header">
              <span className="ao-date-label">📅 {date}</span>
              <div className="ao-stats">
                <span className="ao-stat">Total: {stats.total}</span>
                <span className="ao-stat ao-stat--delivered">✓ {stats.delivered}</span>
                <span className="ao-stat ao-stat--cancelled">✕ {stats.cancelled}</span>
              </div>
            </div>

            {orders.map((order) => (
              <div key={order._id} className="ao-card">

                <div className="ao-card-top">
                  <div>
                    <p className="ao-order-id">#{order._id.toUpperCase()}</p>
                    <p className="ao-order-time">{new Date(order.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <span className={`ao-badge ao-badge--${order.status.replace(/\s/g, "")}`}>
                    {order.status}
                  </span>
                </div>

                <div className="ao-card-grid">
                  <div className="ao-section">
                    <p className="ao-section-label">Customer</p>
                    <p className="ao-section-val">{order.userId?.name}</p>
                  </div>
                  <div className="ao-section">
                    <p className="ao-section-label">Vendor</p>
                    <p className="ao-section-val">{order.vendorId?.shopName}</p>
                    <p className="ao-section-sub">{order.vendorId?.name}</p>
                  </div>
                </div>

                <div className="ao-items">
                  <p className="ao-section-label">Items</p>
                  {order.items.map((item, i) => (
                    <div key={i} className="ao-item-row">
                      <span className="ao-item-name">{item.productId?.name}</span>
                      <span className="ao-item-qty">{getItemLabel(item)}</span>
                      <span className="ao-item-price">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="ao-pricing">
                  <div className="ao-pricing-row"><span>Items</span><span>₹{order.itemsTotal}</span></div>
                  <div className="ao-pricing-row"><span>Delivery</span><span>₹{order.deliveryCharges}</span></div>
                  <div className="ao-pricing-row"><span>Packaging</span><span>₹{order.packagingCharge}</span></div>
                  <div className="ao-pricing-row ao-pricing-total"><span>Total</span><span>₹{order.totalAmount}</span></div>
                </div>

              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default AllOrders;
