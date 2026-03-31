import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./Revenue.css";

function Revenue() {
  const [groupedRevenue, setGroupedRevenue] = useState({});

  // ─── GROUP BY DATE ─────────────────────────────
  const groupByDate = (orders) => {
    return orders.reduce((acc, order) => {
      const date = new Date(order.createdAt).toLocaleDateString();

      if (!acc[date]) {
        acc[date] = {
          orders: [],
          totalAmount: 0,
        };
      }

      acc[date].orders.push(order);
      acc[date].totalAmount += order.totalAmount;

      return acc;
    }, {});
  };

  // ─── FETCH DATA ────────────────────────────────
  const fetchRevenue = async () => {
    try {
      const token = localStorage.getItem("adminToken");

      const res = await Axios.get(
        import.meta.env.VITE_ADMIN_REVENUE_URL,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const grouped = groupByDate(res.data.orders);
      setGroupedRevenue(grouped);

    } catch (err) {
      console.log("Revenue fetch error:", err.message);
    }
  };

  useEffect(() => {
    fetchRevenue();
  }, []);

  // ─── UI ────────────────────────────────────────
  return (
    <div className="revenue-container">
      <h2>💰 Revenue</h2>

      {Object.keys(groupedRevenue).length === 0 && (
        <p>No revenue yet</p>
      )}

      {Object.keys(groupedRevenue).map((date) => {
        const data = groupedRevenue[date];

        return (
          <div key={date} className="date-section">

            {/* HEADER */}
            <div className="date-header">
              <h3>{date}</h3>

              <div className="summary">
                <span>Orders: {data.orders.length}</span>
                <span>Total: ₹{data.totalAmount}</span>
              </div>
            </div>

            {/* ORDER CARDS */}
            {data.orders.map((order) => (
              <div key={order._id} className="order-card">

                <p><b>Order ID:</b> {order._id}</p>
                <p><b>User ID:</b> {order.userId?._id}</p>
                <p><b>Vendor ID:</b> {order.vendorId?._id}</p>

                <hr />

                {/* ITEMS */}
                {order.items.map((item, i) => (
                  <p key={i}>
                    {item.productId?.name}
                  </p>
                ))}

                <hr />

                <h3>₹{order.totalAmount}</h3>

              </div>
            ))}

          </div>
        );
      })}
    </div>
  );
}

export default Revenue;