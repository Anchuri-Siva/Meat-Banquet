import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./AgentSettlements.css";

function AgentSettlements() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(null);

  const token = localStorage.getItem("adminToken");

  const fetchData = async () => {
    try {
      const res = await Axios.get(
        import.meta.env.VITE_ADMIN_AGENT_SETTLEMENTS_URL,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setData(res.data.data || {});
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const markPaid = async (agentId, date) => {
    if (!window.confirm("Confirm this agent has handed over the collected amount for this day?")) return;
    const key = `${date}_${agentId}`;
    try {
      setPaying(key);
      await Axios.post(
        import.meta.env.VITE_ADMIN_MARK_AGENT_SETTLEMENT_PAID_URL,
        { agentId, date },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update settlement");
    } finally {
      setPaying(null);
    }
  };

  const dates = Object.keys(data).sort((a, b) => new Date(b) - new Date(a));

  if (loading) return <p className="as-empty">Loading settlements…</p>;
  if (dates.length === 0) return <p className="as-empty">No agent deliveries yet</p>;

  return (
    <div className="as-page">
      <h2 className="as-title">Delivery Agent Settlements</h2>

      {dates.map((date) => {
        const agents = data[date];
        const agentIds = Object.keys(agents);

        return (
          <div key={date} className="as-date-section">
            <p className="as-date-label">📅 {date}</p>

            {agentIds.map((agentId) => {
              const group = agents[agentId];
              const isPaid = group.settlementStatus === "paid";
              const key = `${date}_${agentId}`;

              return (
                <div key={agentId} className="as-card">
                  <div className="as-card-top">
                    <div className="as-agent-info">
                      {group.agent?.profileImage ? (
                        <img src={group.agent.profileImage} alt={group.agent.name} className="as-agent-img" />
                      ) : (
                        <div className="as-agent-img as-agent-img--fallback">
                          {group.agent?.name?.[0]?.toUpperCase() || "A"}
                        </div>
                      )}
                      <div>
                        <p className="as-agent-name">{group.agent?.name}</p>
                        <p className="as-agent-phone">{group.agent?.phoneNumber}</p>
                      </div>
                    </div>
                    <span className={`as-status as-status--${isPaid ? "paid" : "pending"}`}>
                      {isPaid ? "✅ Paid" : "⏳ Pending"}
                    </span>
                  </div>

                  <div className="as-stats-row">
                    <div className="as-stat">
                      <p className="as-stat-label">Orders Delivered</p>
                      <h4>{group.totalOrders}</h4>
                    </div>
                    <div className="as-stat">
                      <p className="as-stat-label">Agent Keeps</p>
                      <h4>₹{group.totalAgentEarning}</h4>
                    </div>
                    <div className="as-stat as-stat--owed">
                      <p className="as-stat-label">Owed to You</p>
                      <h4>₹{group.totalOwedToAdmin}</h4>
                    </div>
                  </div>

                  <details className="as-order-list">
                    <summary>View {group.totalOrders} order{group.totalOrders > 1 ? "s" : ""}</summary>
                    {group.orders.map((o) => (
                      <div key={o._id} className="as-order-row">
                        <span className="as-order-id">#{o._id.slice(-6).toUpperCase()}</span>
                        <span>Items ₹{o.itemsTotal}</span>
                        <span>Delivery ₹{o.deliveryCharges}</span>
                        <span>Agent ₹{o.agentEarning}</span>
                        <span className="as-order-owed">Owed ₹{o.owedToAdmin}</span>
                      </div>
                    ))}
                  </details>

                  {!isPaid && (
                    <button
                      className="as-btn-pay"
                      disabled={paying === key}
                      onClick={() => markPaid(agentId, date)}
                    >
                      {paying === key ? "Updating…" : `✅ Confirm ₹${group.totalOwedToAdmin} Received`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default AgentSettlements;