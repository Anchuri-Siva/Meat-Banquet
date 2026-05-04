import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./MyEarnings.css";

function MyEarnings() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("adminToken");

      const res = await Axios.get(
        import.meta.env.VITE_MY_EARNINGS_URL,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setData(res.data.data || {});
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const sortedDates = Object.keys(data).sort(
    (a, b) => new Date(b) - new Date(a)
  );

  return (
    <div className="earnings-container">
      <h2 className="page-title">📊 My Earnings</h2>

      {loading && <p className="loading">Loading...</p>}

      {!loading && sortedDates.length === 0 && (
        <p className="empty">No data available</p>
      )}

      {!loading &&
        sortedDates.map((date) => {
          const day = data[date];

          return (
            <div key={date} className="day-card">

              {/* 📅 DAY HEADER */}
              <div className="day-header">
                <h3>{day.displayDate}</h3>

                <div className="day-summary">
                  <p>Total Orders</p>
                  <h4>{day.totalOrders}</h4>

                  <p className="revenue">₹ {day.totalRevenue}</p>
                </div>
              </div>

              {/* 📊 DAY STATS */}
              <div className="day-stats">
                <div>
                  <span>Commission</span>
                  <h4>₹ {day.totalCommission}</h4>
                </div>

                <div>
                  <span>Delivery Charges</span>
                  <h4>₹ {day.totalDelivery}</h4>
                </div>

                <div>
                  <span>Packaging Charges</span>
                  <h4>₹ {day.totalPackaging}</h4>
                </div>
              </div>

              {/* 🏪 VENDORS */}
              {Object.keys(day.vendors).map((vendorId) => {
                const v = day.vendors[vendorId];

                const vendorRevenue =
                  v.totalCommission +
                  v.totalDelivery +
                  v.totalPackaging;

                return (
                  <div key={vendorId} className="vendor-card">

                    {/* 🔹 HEADER */}
                    <div className="vendor-header">
                      <h4>{v.vendor?.shopName}</h4>

                      <div className="vendor-revenue">
                        ₹ {vendorRevenue}
                      </div>
                    </div>

                    {/* 🔹 SUMMARY */}
                    <div className="vendor-summary">
                      <div>
                        <span>Orders</span>
                        <h4>{v.totalOrders}</h4>
                      </div>

                      <div>
                        <span>Commission</span>
                        <h4>₹ {v.totalCommission}</h4>
                      </div>

                      <div>
                        <span>Delivery Charges</span>
                        <h4>₹ {v.totalDelivery}</h4>
                      </div>

                      <div>
                        <span>Packaging Charges</span>
                        <h4>₹ {v.totalPackaging}</h4>
                      </div>
                    </div>

                    {/* 🔹 ORDERS */}
                    <div className="orders-list">
                      {v.orders.map((order) => (
                        <div key={order._id} className="order-box">

                          <div className="order-header">
                            <span>Order #{order._id}</span>
                          </div>

                          {order.items.map((item, i) => (
                            <p key={i} className="item-name">
                              • {item.productId?.name}
                            </p>
                          ))}

                          <div className="amounts">
                            <span>Items Total: ₹{order.itemsTotal}</span>
                            <span>Delivery Charges: ₹{order.delivery}</span>
                            <span>Packaging Charges: ₹{order.packaging}</span>
                            <span className="commission">
                              Commission: ₹{order.commission}
                            </span>
                          </div>

                        </div>
                      ))}
                    </div>

                  </div>
                );
              })}
            </div>
          );
        })}
    </div>
  );
}

export default MyEarnings;