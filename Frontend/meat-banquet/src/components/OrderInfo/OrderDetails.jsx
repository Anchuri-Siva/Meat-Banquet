import React, { useState, useEffect } from "react";
import Axios from "axios";
import "./OrderDetails.css";

function fixedWeightLabel(fw) {
  if (!fw) return "";
  const parts = [];
  if (fw.minWeight && fw.maxWeight)
    parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`);
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`);
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`);
  if (fw.pieces) parts.push(`${fw.pieces} pcs`);
  return parts.join(" · ");
}

const statusSteps = [
  "placed",
  "preparing",
  "out for delivery",
  "delivered"
];

function OrderDetails() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await Axios.get(
          import.meta.env.VITE_Order_Details_Url,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setOrders(res.data?.myorders || []);
      } catch (err) {
        console.log(err.response?.data?.message);
      }
    };

    fetchOrders();
  }, []);

  const getStatusClass = (status) => {
    const clean = status?.toLowerCase().trim().replace(/\s+/g, "-");
    return `status-badge ${clean}`;
  };

  const getStepStatus = (current, step) => {
    const currentIndex = statusSteps.indexOf(current);
    const stepIndex = statusSteps.indexOf(step);

    if (current === "cancelled") return "cancelled";

    if (stepIndex < currentIndex) return "completed";
    if (stepIndex === currentIndex) return "active";
    return "pending";
  };

  return (
  <div className="od-wrapper">
    <h1 className="od-title">Your Orders</h1>
    {!orders || orders.length === 0 ? (
      <p className="od-empty">No orders yet. Start shopping! 🛒</p>
    ) : (
      <div className="od-list">
        {orders.map((order) => {
          let itemsTotal = 0;
          return (
            <div className="od-card" key={order._id}>
              <div className="od-top">
                <div>
                  <p className="od-order-id">#{(order._id || "").slice(-8).toUpperCase()}</p>
                  <p className="od-vendor-name">{order.vendorId?.shopName}</p>
                </div>
                <span className={`od-badge ${order.status?.toLowerCase().replace(/\s+/g, "-")}`}>
                  {order.status}
                </span>
              </div>

              <div className="od-tracker">
                {order.status === "cancelled" ? (
                  <div className="od-cancelled-box">Order Cancelled</div>
                ) : (
                  statusSteps.map((step, index) => (
                    <div className="od-step" key={index}>
                      <div className={`od-circle ${getStepStatus(order.status, step)}`} />
                      <p className="od-step-label">{step}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="od-items">
  {order.items?.map((item, i) => {
    const qty = item.quantity || 0;
    const price = item.price || 0;
    const product = item.productId || {};

    const itemTotal = qty * price;
    itemsTotal += itemTotal;

    let label = "";

    // ✅ FIXED WEIGHT
    if (product.weightType === "fixed") {
      label = `${qty} × ${fixedWeightLabel(product.fixedWeight)}`;
    } 
    // ✅ VARIABLE WEIGHT
    else {
      label = `${qty} ${product.unit || "kg"}`;
    }

    return (
      <div className="od-item-row" key={i}>
        <div>
              <p className="od-item-name">{product?.name}</p>

              {/* ✅ UPDATED META */}
              <p className="od-item-meta">
                {label} × ₹{price}
              </p>
              </div>

              <p className="od-item-price">₹{itemTotal}</p>
              </div>
            );
          })}
        </div>

              <div className="od-bill">
                <div className="od-bill-row"><span>Items Total</span><span>₹{itemsTotal}</span></div>
                <div className="od-bill-row"><span>Delivery</span><span>₹{order.deliveryCharges || 0}</span></div>
                <div className="od-bill-row"><span>Packaging</span><span>₹{order.packagingCharge || 0}</span></div>
                <div className="od-bill-total"><span>Total</span><strong>₹{order.totalAmount}</strong></div>
              </div>
              <p className="od-contact">
                📞 Order enquiry: <a href="tel:9948978547">9948978547</a>
              </p>

              <p className="od-address">
                {[order.deliveryAddress?.street, order.deliveryAddress?.area,
                  order.deliveryAddress?.city, order.deliveryAddress?.pincode]
                  .filter(Boolean).join(", ")}
              </p>
              <p className="od-date">{order.createdAt 
                  ? new Date(order.createdAt).toLocaleString("en-GB") 
                  : "N/A"}</p>
            </div>
          );
        })}
      </div>
    )}
  </div>
);
}

export default OrderDetails;