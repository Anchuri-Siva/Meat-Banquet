import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./AgentEarnings.css";

function AgentEarnings() {
  const [summary, setSummary] = useState(null);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("deliveryToken");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await Axios.get(import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + "/my-earnings", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSummary(res.data.summary);
      setDays(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load earnings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) return <p className="ae-empty">Loading your earnings…</p>;
  if (error) return <p className="ae-empty ae-error">{error}</p>;

  return (
    <div className="ae-page">
      <div className="ae-top">
        <h2 className="ae-title">My Earnings</h2>
        <button className="ae-refresh" onClick={fetchData}>↺</button>
      </div>

      {summary && (
        <div className="ae-summary-grid">
          <div className="ae-summary-card ae-summary-card--main">
            <p className="ae-summary-label">Total Earned</p>
            <h3>₹{summary.totalEarned}</h3>
          </div>
          <div className="ae-summary-card">
            <p className="ae-summary-label">Orders Delivered</p>
            <h3>{summary.totalOrders}</h3>
          </div>
          <div className="ae-summary-card ae-summary-card--warn">
            <p className="ae-summary-label">Pending to Hand Over</p>
            <h3>₹{summary.pendingOwed}</h3>
          </div>
          <div className="ae-summary-card">
            <p className="ae-summary-label">Total Owed (all time)</p>
            <h3>₹{summary.totalOwedAllTime}</h3>
          </div>
        </div>
      )}

      {days.length === 0 ? (
        <p className="ae-empty">No deliveries yet</p>
      ) : (
        <div className="ae-day-list">
          {days.map((day) => {
            const isPaid = day.settlementStatus === "paid";
            return (
              <div key={day.date} className="ae-day-card">
                <div className="ae-day-top">
                  <p className="ae-day-date">📅 {day.date}</p>
                  <span className={`ae-status ae-status--${isPaid ? "paid" : "pending"}`}>
                    {isPaid ? "✅ Settled" : "⏳ Pending"}
                  </span>
                </div>

                <div className="ae-day-stats">
                  <div className="ae-day-stat">
                    <p>Orders</p>
                    <h4>{day.totalOrders}</h4>
                  </div>
                  <div className="ae-day-stat">
                    <p>I Earned</p>
                    <h4>₹{day.totalAgentEarning}</h4>
                  </div>
                  <div className="ae-day-stat ae-day-stat--owed">
                    <p>I Owe You</p>
                    <h4>₹{day.totalOwedToAdmin}</h4>
                  </div>
                </div>

                <details className="ae-order-list">
                  <summary>View {day.totalOrders} order{day.totalOrders > 1 ? "s" : ""}</summary>
                  {day.orders.map((o) => (
                    <div key={o._id} className="ae-order-row">
                      <div className="ae-order-row-top">
                        <span className="ae-order-id">#{o._id.slice(-6).toUpperCase()}</span>
                        <span className="ae-order-vendor">{o.vendorName}</span>
                      </div>
                      <div className="ae-order-row-amounts">
                        <span>Items ₹{o.itemsTotal}</span>
                        <span>Delivery ₹{o.deliveryCharges}</span>
                        <span className="ae-order-earn">Earned ₹{o.agentEarning}</span>
                        <span className="ae-order-owe">Owed ₹{o.owedToAdmin}</span>
                      </div>
                    </div>
                  ))}
                </details>

                {!isPaid && (
                  <p className="ae-reminder">
                    Please hand over ₹{day.totalOwedToAdmin} to the admin for this day.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AgentEarnings;