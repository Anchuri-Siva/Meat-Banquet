import React, { useEffect, useMemo, useState } from "react";
import Axios from "axios";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import "./Revenue.css";

function Revenue() {
  const [rawOrders, setRawOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("daily");
  const [filter, setFilter] = useState("7");

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("adminToken");
      const res = await Axios.get(import.meta.env.VITE_ADMIN_REVENUE_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRawOrders(res.data.orders || []);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const splitOrder = (order) => {
    const itemsTotal = order.itemsTotal || 0;
    const delivery = order.deliveryCharges || 0;
    const packaging = order.packagingCharge || 0;
    const isAgent = order.deliveryType === "agent";

    const fullCommission = Math.ceil(itemsTotal * 0.08);
    const agentCommission = isAgent ? Math.ceil(itemsTotal * 0.04) : 0;
    const yourCommission = fullCommission - agentCommission;
    const yourDelivery = isAgent ? 0 : delivery;
    const agentDelivery = isAgent ? delivery : 0;
    const yourEarning = yourCommission + yourDelivery + packaging;
    const agentEarning = agentCommission + agentDelivery;

    return {
      itemsTotal, delivery, packaging,
      fullCommission, agentCommission, yourCommission,
      yourDelivery, agentDelivery,
      yourEarning, agentEarning,
    };
  };

  // ── DAILY ────────────────────────────────────────────
  const dailyData = useMemo(() => {
    const grouped = {};
    let totals = {
      revenue: 0, packaging: 0,
      yourCommission: 0, agentCommission: 0,
      yourDelivery: 0, agentDelivery: 0,
      yourEarning: 0, agentEarning: 0,
    };

    rawOrders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("en-GB");
      const s = splitOrder(order);

      if (!grouped[date]) {
        grouped[date] = {
          date, revenue: 0, packaging: 0,
          yourCommission: 0, agentCommission: 0,
          yourDelivery: 0, agentDelivery: 0,
          yourEarning: 0, agentEarning: 0,
          orders: 0,
        };
      }

      const g = grouped[date];
      g.revenue += order.totalAmount || 0;
      g.packaging += s.packaging;
      g.yourCommission += s.yourCommission;
      g.agentCommission += s.agentCommission;
      g.yourDelivery += s.yourDelivery;
      g.agentDelivery += s.agentDelivery;
      g.yourEarning += s.yourEarning;
      g.agentEarning += s.agentEarning;
      g.orders += 1;

      totals.revenue += order.totalAmount || 0;
      totals.packaging += s.packaging;
      totals.yourCommission += s.yourCommission;
      totals.agentCommission += s.agentCommission;
      totals.yourDelivery += s.yourDelivery;
      totals.agentDelivery += s.agentDelivery;
      totals.yourEarning += s.yourEarning;
      totals.agentEarning += s.agentEarning;
    });

    const sorted = Object.values(grouped).sort((a, b) => new Date(b.date) - new Date(a.date));
    return { list: sorted, totals, totalOrders: rawOrders.length };
  }, [rawOrders]);

  // ── MONTHLY ──────────────────────────────────────────
  const monthlyData = useMemo(() => {
    const grouped = {};

    rawOrders.forEach((order) => {
      const d = new Date(order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
      const s = splitOrder(order);

      if (!grouped[key]) {
        grouped[key] = {
          key, label, revenue: 0, packaging: 0,
          yourCommission: 0, agentCommission: 0,
          yourDelivery: 0, agentDelivery: 0,
          yourEarning: 0, agentEarning: 0,
          orders: 0,
        };
      }

      const g = grouped[key];
      g.revenue += order.totalAmount || 0;
      g.packaging += s.packaging;
      g.yourCommission += s.yourCommission;
      g.agentCommission += s.agentCommission;
      g.yourDelivery += s.yourDelivery;
      g.agentDelivery += s.agentDelivery;
      g.yourEarning += s.yourEarning;
      g.agentEarning += s.agentEarning;
      g.orders += 1;
    });

    const ascending = Object.values(grouped).sort((a, b) => a.key.localeCompare(b.key));

    const withChange = ascending.map((m, i) => {
      const prev = ascending[i - 1];
      const revenueChange = prev ? ((m.revenue - prev.revenue) / (prev.revenue || 1)) * 100 : null;
      const earningChange = prev ? ((m.yourEarning - prev.yourEarning) / (prev.yourEarning || 1)) * 100 : null;
      return { ...m, revenueChange, earningChange };
    });

    return withChange.reverse();
  }, [rawOrders]);

  const filteredDaily = filter === "all" ? dailyData.list : dailyData.list.slice(0, parseInt(filter));

  return (
    <div className="rev-container">
      <div className="rev-top">
        <h2>Revenue Dashboard</h2>
        <button onClick={fetchData}>↺ Refresh</button>
      </div>

      <div className="rev-view-toggle">
        <button className={viewMode === "daily" ? "active" : ""} onClick={() => setViewMode("daily")}>📅 Daily</button>
        <button className={viewMode === "monthly" ? "active" : ""} onClick={() => setViewMode("monthly")}>🗓️ Monthly</button>
      </div>

      {loading ? (
        <p className="loading">Loading...</p>
      ) : viewMode === "daily" ? (
        <>
          <div className="rev-filters">
            {["7", "30", "all"].map((f) => (
              <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
                {f === "all" ? "All" : `${f} Days`}
              </button>
            ))}
          </div>

          <div className="rev-stats">
            <Card title="Gross Revenue" value={dailyData.totals.revenue} />
            <Card title="My Commission" value={dailyData.totals.yourCommission} highlight />
            <Card title="Agent Commission" value={dailyData.totals.agentCommission} danger />
            <Card title="My Delivery Charges" value={dailyData.totals.yourDelivery} highlight />
            <Card title="Agent Delivery Charges" value={dailyData.totals.agentDelivery} danger />
            <Card title="Packaging (mine)" value={dailyData.totals.packaging} />
            <Card title="My Total Earning" value={dailyData.totals.yourEarning} highlight />
            <Card title="Agent Total Earning" value={dailyData.totals.agentEarning} danger />
            <Card title="Orders" value={dailyData.totalOrders} />
          </div>

          <div className="rev-chart">
            <h3>My Earning vs Agent Earning</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={[...filteredDaily].reverse()}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="yourEarning" stroke="#111827" strokeWidth={2} name="My Earning" />
                <Line type="monotone" dataKey="agentEarning" stroke="#e23744" strokeWidth={2} name="Agent Earning" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="rev-list">
            {filteredDaily.map((d) => (
              <div key={d.date} className="rev-item">
                <div>
                  <p className="date">{d.date}</p>
                  <p className="orders">{d.orders} orders</p>
                </div>
                <div className="amounts">
                  <p>Me: ₹{d.yourCommission} commission + ₹{d.yourDelivery} delivery = ₹{d.yourEarning}</p>
                  <p>Agent: ₹{d.agentCommission} commission + ₹{d.agentDelivery} delivery = ₹{d.agentEarning}</p>
                  <span>Packaging (mine) ₹{d.packaging} · Gross ₹{d.revenue}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {monthlyData.length === 0 ? (
            <p className="loading">No monthly data yet</p>
          ) : (
            <>
              <div className="rev-stats">
                <Card title="Months Tracked" value={monthlyData.length} />
                <Card title="Avg My Commission" value={Math.round(monthlyData.reduce((s, m) => s + m.yourCommission, 0) / monthlyData.length)} highlight />
                <Card title="Avg Agent Commission" value={Math.round(monthlyData.reduce((s, m) => s + m.agentCommission, 0) / monthlyData.length)} danger />
                <Card title="Avg My Delivery" value={Math.round(monthlyData.reduce((s, m) => s + m.yourDelivery, 0) / monthlyData.length)} highlight />
                <Card title="Avg Agent Delivery" value={Math.round(monthlyData.reduce((s, m) => s + m.agentDelivery, 0) / monthlyData.length)} danger />
              </div>

              <div className="rev-chart">
                <h3>My Earning vs Agent Earning by Month</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={[...monthlyData].reverse()}>
                    <XAxis dataKey="label" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="yourEarning" fill="#111827" name="My Earning" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="agentEarning" fill="#e23744" name="Agent Earning" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="rev-month-list">
                {monthlyData.map((m) => (
                  <div key={m.key} className="rev-month-card">
                    <div className="rev-month-top">
                      <h4>{m.label}</h4>
                      <span className="rev-month-orders">{m.orders} orders</span>
                    </div>

                    <div className="rev-month-stats">
                      <div>
                        <span>My Commission</span>
                        <h3>₹{m.yourCommission}</h3>
                      </div>
                      <div>
                        <span>Agent Commission</span>
                        <h3>₹{m.agentCommission}</h3>
                      </div>
                      <div>
                        <span>My Delivery Charges</span>
                        <h3>₹{m.yourDelivery}</h3>
                      </div>
                      <div>
                        <span>Agent Delivery Charges</span>
                        <h3>₹{m.agentDelivery}</h3>
                      </div>
                    </div>

                    <div className="rev-month-extra">
                      <span>My Total: ₹{m.yourEarning}</span>
                      <span>Agent Total: ₹{m.agentEarning}</span>
                      <span>Packaging: ₹{m.packaging}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

const Card = ({ title, value, danger, highlight }) => (
  <div className={`card ${danger ? "danger" : ""} ${highlight ? "highlight" : ""}`}>
    <p>{title}</p>
    <h3>₹{value || 0}</h3>
  </div>
);

export default Revenue;