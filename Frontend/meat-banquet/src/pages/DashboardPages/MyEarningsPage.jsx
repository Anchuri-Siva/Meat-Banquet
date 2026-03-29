import React, { useEffect, useState } from "react";
import axios from "axios";
import "./MyEarningsPage.css";

function MyEarningsPage() {
  const [earnings, setEarnings] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEarnings();
  }, []);

  const fetchEarnings = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        import.meta.env.VITE_VENDOR_EARNINGS_URL,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("vendorToken")}`,
          },
        }
      );

      setEarnings(res.data.earnings || {});
    } catch (err) {
      console.error("Earnings fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  // 🔥 SORT DATES (NEWEST FIRST)
  const sortedDates = Object.keys(earnings).sort(
    (a, b) => new Date(b) - new Date(a)
  );

  return (
    <div className="earnings-container">
      <h2 className="earnings-title">My Earnings</h2>

      {loading && <p className="no-data">Loading...</p>}

      {!loading && sortedDates.length === 0 && (
        <p className="no-data">No earnings yet</p>
      )}

      {!loading &&
        sortedDates.map((date) => {
          const day = earnings[date];

          return (
            <div key={date} className="earning-card">

              {/* 📅 HEADER */}
              <div className="earning-header">
                <h3>{date}</h3>

                <span className={`settlement-badge ${
                  day.settlementStatus === "paid"
                    ? "paid"
                    : "pending"
                }`}>
                  {day.settlementStatus === "paid"
                    ? "Amount Settled"
                    : "Waiting for Settlement"}
                </span>
              </div>

              {/* 📊 STATS */}
              <div className="earning-stats">
                <div>
                  <p>Total Orders</p>
                  <h4>{day.totalOrders}</h4>
                </div>

                <div>
                  <p>Total Earnings</p>
                  <h4>₹ {day.totalAmount}</h4>
                </div>
              </div>

              {/* 🧾 ORDER DETAILS */}
              <div className="order-list">
                {day.orders.map((order) => (
                  <div key={order._id} className="order-box">

                    <p className="order-id">
                      Order: <span>{order._id}</span>
                    </p>

                    {order.items.map((item, i) => (
                      <div key={i} className="item-row">
                        <span>{item.productId?.name}</span>
                        <span>Qty: {item.quantity} kg</span>
                      </div>
                    ))}

                    <p className="order-amount">
                      ₹ {
                        order.items.reduce(
                          (sum, item) => sum + item.price * item.quantity,
                          0
                        )
                      }
                    </p>

                  </div>
                ))}
              </div>

            </div>
          );
        })}
    </div>
  );
}

export default MyEarningsPage;