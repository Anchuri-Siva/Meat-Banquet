import React, { useEffect, useMemo, useState } from "react";
import Axios from "axios";
import "./MyEarnings.css";

function MyEarnings() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("adminToken");
      const res = await Axios.get(import.meta.env.VITE_MY_EARNINGS_URL, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data.data || {});
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const sortedDates = Object.keys(data).sort((a, b) => new Date(b) - new Date(a));

  const overall = useMemo(() => {
    return sortedDates.reduce((acc, date) => {
      const d = data[date];
      acc.orders += d.totalOrders || 0;
      acc.revenue += d.totalRevenue || 0;
      acc.yourEarning += d.totalYourEarning || 0;
      acc.agentCommission += d.totalAgentCommission || 0;
      acc.agentDelivery += d.totalAgentDelivery || 0;
      acc.packaging += d.totalPackaging || 0;
      return acc;
    }, { orders: 0, revenue: 0, yourEarning: 0, agentCommission: 0, agentDelivery: 0, packaging: 0 });
  }, [data, sortedDates]);

  if (loading) return <p className="me-loading">Loading earnings…</p>;
  if (sortedDates.length === 0) return <p className="me-empty">No earnings data yet</p>;

  return (
    <div className="me-page">
      <div className="me-header">
        <h2 className="me-title">📊 My Earnings</h2>
        <button className="me-refresh" onClick={fetchData}>↺ Refresh</button>
      </div>

      {/* OVERALL SUMMARY */}
      <div className="me-overview">
        <div className="me-overview-main">
          <p>Your Total Earning</p>
          <h1>₹{overall.yourEarning}</h1>
          <p className="me-overview-sub">from ₹{overall.revenue} gross order value across {overall.orders} orders</p>
        </div>
        <div className="me-overview-grid">
          <div><span>Orders</span><h4>{overall.orders}</h4></div>
          <div><span>Packaging Kept</span><h4>₹{overall.packaging}</h4></div>
          <div><span>Went to Agents (Comm.)</span><h4>₹{overall.agentCommission}</h4></div>
          <div><span>Went to Agents (Delivery)</span><h4>₹{overall.agentDelivery}</h4></div>
        </div>
      </div>

      {sortedDates.map((date) => {
        const day = data[date];
        return (
          <div key={date} className="me-day-card">
            <div className="me-day-header">
              <div>
                <h3>{day.displayDate}</h3>
                <p className="me-day-sub">{day.totalOrders} orders</p>
              </div>
              <div className="me-day-commission">
                <span>Your Earning</span>
                <h3>₹{day.totalYourEarning}</h3>
              </div>
            </div>

            <div className="me-day-stats">
              <div><span>Gross Revenue</span><h4>₹{day.totalRevenue}</h4></div>
              <div><span>Your Commission</span><h4>₹{day.totalYourCommission}</h4></div>
              <div><span>Packaging</span><h4>₹{day.totalPackaging}</h4></div>
              {day.totalAgentCommission > 0 && (
                <div className="me-day-stat--agent">
                  <span>To Agents</span>
                  <h4>₹{day.totalAgentCommission + day.totalAgentDelivery}</h4>
                </div>
              )}
            </div>

            {Object.keys(day.vendors).map((vendorId) => {
              const v = day.vendors[vendorId];

              return (
                <details key={vendorId} className="me-vendor">
                  <summary className="me-vendor-summary">
                    <span className="me-vendor-name">🏪 {v.vendor?.shopName}</span>
                    <span className="me-vendor-meta">{v.totalOrders} orders · ₹{v.totalYourEarning} yours</span>
                  </summary>

                  <div className="me-vendor-stats">
                    <div><span>Your Commission</span><h4>₹{v.totalYourCommission}</h4></div>
                    <div><span>Packaging</span><h4>₹{v.totalPackaging}</h4></div>
                    <div><span>Agent Share</span><h4>₹{v.totalAgentCommission}</h4></div>
                  </div>

                  <div className="me-orders">
                    {v.orders.map((order) => (
                      <div key={order._id} className="me-order-row">
                        <div className="me-order-items">
                          {order.items.map((item, i) => (
                            <span key={i} className="me-item-name">
                              {item.productId?.name}{i < order.items.length - 1 ? ", " : ""}
                            </span>
                          ))}
                          <span className={`me-delivery-tag ${order.deliveryType === "agent" ? "me-delivery-tag--agent" : "me-delivery-tag--admin"}`}>
                            {order.deliveryType === "agent"
                              ? `🛵 ${order.deliveryAgent?.name || "Agent"}`
                              : "🙋 Self-delivered"}
                          </span>
                        </div>
                        <div className="me-order-amounts">
                          <span>Items ₹{order.itemsTotal}</span>
                          <span>Delivery ₹{order.delivery}</span>
                          <span>Packaging ₹{order.packaging}</span>
                          {order.deliveryType === "agent" && (
                            <span className="me-order-agent">Agent got ₹{order.agentCommission + order.delivery}</span>
                          )}
                          <span className="me-order-commission">You earned ₹{order.yourEarning}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default MyEarnings;