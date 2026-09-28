import React, { useState, useEffect } from "react";
import Axios from "axios";
import "./OrderDetails.css";

function fixedWeightLabel(fw) {
  if (!fw) return "";
  const parts = [];
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`);
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`);
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`);
  if (fw.pieces) parts.push(`${fw.pieces} pcs`);
  return parts.join(" · ");
}

const STEPS = [
  { key: "placed", label: "Placed" },
  { key: "preparing", label: "Preparing" },
  { key: "out for delivery", label: "On the way" },
  { key: "delivered", label: "Delivered" },
];

const STATUS_TEXT = {
  placed: "Order placed",
  preparing: "Being prepared",
  "out for delivery": "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const SUPPORT_PHONE = import.meta.env.VITE_SUPPORT_PHONE || "9948978547";

function getItemLabel(item) {
  const product = item.productId || {};
  const type = item.weightType || product.weightType || "variable";
  const qty = item.quantity || 0;

  if (type === "fixed") {
    const fw = item.fixedWeight || product.fixedWeight;
    const info = fixedWeightLabel(fw);
    return info ? `1 pack · ${info}` : "1 pack";
  }
  return `${qty} ${product.unit || "kg"}`;
}

function OrderDetails() {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await Axios.get(import.meta.env.VITE_Order_Details_Url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const ordersData = res.data?.myorders || [];

        const updated = await Promise.all(
          ordersData.map(async (order) => {
            // only delivered orders can be reviewed, so skip the check for the rest
            if (order.status !== "delivered") return { ...order, reviewed: false };
            try {
              const check = await Axios.get(
                import.meta.env.VITE_BASE_REVIEW_URL + `/review/check/${order._id}`,
                { headers: { Authorization: `Bearer ${token}` } }
              );
              return { ...order, reviewed: check.data.reviewed };
            } catch {
              return { ...order, reviewed: false };
            }
          })
        );
        setOrders(updated);
      } catch (err) {
        console.log(err.response?.data?.message);
      } finally {
        setLoadingOrders(false);
      }
    };
    fetchOrders();
  }, []);

  const submitReview = async () => {
    if (!rating) return;
    try {
      setSubmitting(true);
      const token = localStorage.getItem("token");
      await Axios.post(
        import.meta.env.VITE_BASE_REVIEW_URL + "/review",
        { orderId: selectedOrder._id, rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrders((prev) =>
        prev.map((o) => (o._id === selectedOrder._id ? { ...o, reviewed: true } : o))
      );
      setSelectedOrder(null);
      setComment("");
      setRating(5);
    } catch (err) {
      alert(err.response?.data?.message || "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const toggle = (id) => setExpanded((p) => ({ ...p, [id]: !p[id] }));

  const stepIndex = (status) => STEPS.findIndex((s) => s.key === status);

  return (
    <div className="od-wrapper">
      <div className="od-head">
        <h2 className="od-title">Your orders</h2>
        {orders.length > 0 && <span className="od-count">{orders.length}</span>}
      </div>

      {loadingOrders ? (
        <div className="od-list">
          {[1, 2].map((i) => <div key={i} className="od-skeleton" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="od-empty">
          <div className="od-empty-icon">🛍️</div>
          <p className="od-empty-title">No orders yet</p>
          <p className="od-empty-sub">Your orders will show up here once you place one.</p>
        </div>
      ) : (
        <div className="od-list">
          {orders.map((order) => {
            const items = order.items || [];
            const itemsTotal = items.reduce((s, i) => s + (i.price || 0) * (i.quantity || 0), 0);
            const cancelled = order.status === "cancelled";
            const current = stepIndex(order.status);
            const isOpen = !!expanded[order._id];
            const address = [
              order.deliveryAddress?.street, order.deliveryAddress?.area,
              order.deliveryAddress?.city, order.deliveryAddress?.pincode,
            ].filter(Boolean).join(", ");

            return (
              <div className="od-card" key={order._id}>

                {/* TOP */}
                <div className="od-top">
                  <div className="od-top-left">
                    <p className="od-vendor">{order.vendorId?.shopName || "Order"}</p>
                    <p className="od-meta">
                      #{(order._id || "").slice(-8).toUpperCase()} ·{" "}
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString("en-GB", {
                            day: "numeric", month: "short",
                          }) + ", " +
                          new Date(order.createdAt).toLocaleTimeString("en-GB", {
                            hour: "2-digit", minute: "2-digit",
                          })
                        : "N/A"}
                    </p>
                  </div>
                  <span className={`od-badge od-badge--${(order.status || "").replace(/\s+/g, "-")}`}>
                    {STATUS_TEXT[order.status] || order.status}
                  </span>
                </div>

                {/* TRACKER */}
                {cancelled ? (
                  <div className="od-cancelled">✕ This order was cancelled</div>
                ) : (
                  <div className="od-tracker">
                    {STEPS.map((step, i) => {
                      const state = i < current ? "done" : i === current ? "active" : "todo";
                      return (
                        <div key={step.key} className={`od-step od-step--${state}`}>
                          <div className="od-dot">{state === "done" ? "✓" : ""}</div>
                          <p className="od-step-label">{step.label}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* SUMMARY LINE */}
                <button className="od-toggle" onClick={() => toggle(order._id)}>
                  <span>
                    {items.length} item{items.length !== 1 ? "s" : ""} ·{" "}
                    <strong>₹{order.totalAmount}</strong>
                  </span>
                  <span className="od-toggle-link">
                    {isOpen ? "Hide details ▴" : "View details ▾"}
                  </span>
                </button>

                {/* DETAILS */}
                {isOpen && (
                  <div className="od-details">
                    <div className="od-items">
                      {items.map((item, i) => (
                        <div className="od-item" key={i}>
                          <div className="od-item-info">
                            <p className="od-item-name">{item.productId?.name || "Item"}</p>
                            <p className="od-item-meta">
                              {getItemLabel(item)} · ₹{item.price}
                            </p>
                          </div>
                          <p className="od-item-price">₹{(item.price || 0) * (item.quantity || 0)}</p>
                        </div>
                      ))}
                    </div>

                    <div className="od-bill">
                      <div className="od-bill-row"><span>Items total</span><span>₹{itemsTotal}</span></div>
                      <div className="od-bill-row"><span>Delivery</span><span>₹{order.deliveryCharges || 0}</span></div>
                      <div className="od-bill-row"><span>Packaging</span><span>₹{order.packagingCharge || 0}</span></div>
                      <div className="od-bill-total"><span>Total</span><span>₹{order.totalAmount}</span></div>
                    </div>

                    {address && (
                      <div className="od-address">
                        <span>📍</span>
                        <p>{address}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* ACTIONS */}
                <div className="od-actions">
                  <a className="od-help" href={`tel:${SUPPORT_PHONE}`}>📞 Need help?</a>

                  {order.status === "delivered" &&
                    (!order.reviewed ? (
                      <button className="od-review-btn" onClick={() => setSelectedOrder(order)}>
                        ⭐ Rate order
                      </button>
                    ) : (
                      <span className="od-reviewed">✓ Reviewed</span>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* REVIEW MODAL */}
      {selectedOrder && (
        <div className="od-modal" onClick={() => setSelectedOrder(null)}>
          <div className="od-modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>How was your order?</h3>
            <p className="od-modal-sub">{selectedOrder.vendorId?.shopName}</p>

            <div className="od-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`od-star ${star <= rating ? "od-star--on" : ""}`}
                  onClick={() => setRating(star)}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                >
                  ★
                </button>
              ))}
            </div>

            <textarea
              placeholder="Tell us more (optional)"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
            />

            <div className="od-modal-actions">
              <button className="od-btn-ghost" onClick={() => setSelectedOrder(null)}>Cancel</button>
              <button className="od-btn-red" onClick={submitReview} disabled={submitting}>
                {submitting ? "Submitting…" : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderDetails;