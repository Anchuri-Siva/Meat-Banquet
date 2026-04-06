import React, { useEffect, useState } from "react";
import axios from "axios";
import "./MyOrdersPage.css";

function MyOrdersPage() {
  const [groupedOrders, setGroupedOrders] = useState({});
  const [loading, setLoading] = useState(true);

  // ✅ ITEM LABEL (FIXED + VARIABLE SUPPORT)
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

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        import.meta.env.VITE_VENDOR_ORDER_HISTORY_URL,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("vendorToken")}`,
          },
        }
      );

      const orders = res.data.orders || [];
      const grouped = {};

      orders.forEach((order) => {
        const date = new Date(order.createdAt).toLocaleDateString();

        if (!grouped[date]) {
          grouped[date] = {
            orders: [],
            delivered: 0,
            cancelled: 0,
            delivery: 0,
          };
        }

        grouped[date].orders.push(order);

        if (order.status === "delivered") grouped[date].delivered++;
        else if (order.status === "cancelled") grouped[date].cancelled++;
        else if (order.status === "out for delivery") grouped[date].delivery++;
      });

      setGroupedOrders(grouped);

    } catch (err) {
      console.error("Fetch history error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ UPDATED STATUS CLASS (NAMESPACED)
  const getStatusClass = (status) => {
    switch (status) {
      case "out for delivery":
        return "mo-status-delivery";
      case "delivered":
        return "mo-status-success";
      case "cancelled":
        return "mo-status-cancel";
      default:
        return "mo-status-default";
    }
  };

  return (
    <div className="mo-container">

      <h2 className="mo-title">Orders History</h2>

      {loading && <p className="mo-empty">Loading...</p>}

      {!loading && Object.keys(groupedOrders).length === 0 && (
        <p className="mo-empty">No orders found</p>
      )}

      {!loading &&
        Object.keys(groupedOrders).map((date) => {
          const day = groupedOrders[date];

          return (
            <div key={date} className="mo-date-group">

              {/* 📅 HEADER */}
              <div className="mo-date-header">
                <h3>{date}</h3>

                <div className="mo-stats">
                  <span className="mo-badge mo-badge-success">
                    ✅ {day.delivered}
                  </span>

                  <span className="mo-badge mo-badge-delivery">
                    🚚 {day.delivery}
                  </span>

                  <span className="mo-badge mo-badge-cancel">
                    ❌ {day.cancelled}
                  </span>
                </div>
              </div>

              {/* 📦 ORDERS */}
              {day.orders.map((order) => (
                <div key={order._id} className="mo-order-card">

                  <p className="mo-order-id">
                    Order ID: <span>{order._id}</span>
                  </p>

                  {/* 🛒 ITEMS */}
                  <div className="mo-items">
                    {order.items.map((item, i) => (
                      <div key={i} className="mo-item-row">
                        <p>{item.productId?.name}</p>
                        <p>{getItemLabel(item)}</p>
                      </div>
                    ))}
                  </div>

                  {/* 💰 TOTAL */}
                  <p className="mo-order-total">
                    ₹{" "}
                    {order.items.reduce(
                      (sum, item) => sum + item.price * item.quantity,
                      0
                    )}
                  </p>

                  {/* ⏰ TIME */}
                  <p className="mo-order-time">
                    {new Date(order.createdAt).toLocaleTimeString()}
                  </p>

                  {/* 🚦 STATUS */}
                  <span className={`mo-status ${getStatusClass(order.status)}`}>
                    {order.status}
                  </span>

                </div>
              ))}
            </div>
          );
        })}
    </div>
  );
}

export default MyOrdersPage;