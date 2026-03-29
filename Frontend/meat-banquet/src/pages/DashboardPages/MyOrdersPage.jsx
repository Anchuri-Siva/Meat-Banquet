import React, { useEffect, useState } from "react";
import axios from "axios";
import "./MyOrdersPage.css";

function MyOrdersPage() {
  const [groupedOrders, setGroupedOrders] = useState({});
  const [loading, setLoading] = useState(true);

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

      // ✅ GROUP BY DATE + COUNT STATS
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

  const getStatusClass = (status) => {
    switch (status) {
      case "out for delivery":
        return "status-delivery";
      case "delivered":
        return "status-success";
      case "cancelled":
        return "status-cancel";
      default:
        return "status-default";
    }
  };

  return (
    <div className="myorders-container">

      <h2 className="myorders-title">Orders History</h2>

      {loading && <p className="no-orders">Loading...</p>}

      {!loading && Object.keys(groupedOrders).length === 0 && (
        <p className="no-orders">No orders found</p>
      )}

      {!loading &&
        Object.keys(groupedOrders).map((date) => {
          const day = groupedOrders[date];

          return (
            <div key={date} className="date-group">

              {/* 📅 DATE HEADER */}
              <div className="date-header">
                <h3>{date}</h3>

                <div className="stats">
                  <span className="badge delivered">
                    ✅ {day.delivered}
                  </span>
                  <span className="badge delivery">
                    🚚 {day.delivery}
                  </span>
                  <span className="badge cancelled">
                    ❌ {day.cancelled}
                  </span>
                </div>
              </div>

              {/* 🧾 ORDERS */}
              {day.orders.map((order) => (
                <div key={order._id} className="order-card">

                  <p className="order-id">
                    Order ID: <span>{order._id}</span>
                  </p>

                  <div className="items">
                    {order.items.map((item, i) => (
                      <div key={i} className="item-row">
                        <p>{item.productId?.name}</p>
                        <p>Qty: {item.quantity} kg</p>
                      </div>
                    ))}
                  </div>

                  <p className="order-total">
                    ₹ {
                      order.items.reduce(
                        (sum, item) => sum + item.price * item.quantity,
                        0
                      )
                    }
                  </p>

                  <p className="order-time">
                    {new Date(order.createdAt).toLocaleTimeString()}
                  </p>

                  {/* STATUS */}
                  <span className={`status-badge ${getStatusClass(order.status)}`}>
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