import React, { useEffect, useMemo, useState } from "react";
import Axios from "axios";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Cell,
} from "recharts";
import "./Revenue.css";

// ── Derive category from an order (chicken / mutton / mixed / general)
const getOrderCategory = (order) => {
  const items = order.items || [];
  const cats = new Set(
    items
      .map(i => i.productId?.category?.toLowerCase())
      .filter(Boolean)
  );
  if (cats.size === 0) return "general";
  if (cats.size === 1) return [...cats][0];
  return "mixed";
};

function Revenue() {
  const [rawOrders, setRawOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("overview");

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
      itemsTotal, delivery, packaging, fullCommission,
      agentCommission, yourCommission, yourDelivery,
      agentDelivery, yourEarning, agentEarning,
    };
  };

  // ── OVERVIEW stats ───────────────────────────────────
  const overview = useMemo(() => {
    let chicken = { orders: 0, revenue: 0, itemsTotal: 0 };
    let mutton   = { orders: 0, revenue: 0, itemsTotal: 0 };
    let total    = { orders: 0, revenue: 0, yourEarning: 0, agentEarning: 0, commission: 0 };

    rawOrders.forEach(order => {
      const cat = getOrderCategory(order);
      const s = splitOrder(order);
      total.orders++;
      total.revenue += order.totalAmount || 0;
      total.yourEarning += s.yourEarning;
      total.agentEarning += s.agentEarning;
      total.commission += s.yourCommission;

      if (cat === "chicken") {
        chicken.orders++;
        chicken.revenue += order.totalAmount || 0;
        chicken.itemsTotal += order.itemsTotal || 0;
      } else if (cat === "mutton") {
        mutton.orders++;
        mutton.revenue += order.totalAmount || 0;
        mutton.itemsTotal += order.itemsTotal || 0;
      }
    });

    const chickenAOV = chicken.orders ? Math.round(chicken.itemsTotal / chicken.orders) : 0;
    const muttonAOV  = mutton.orders  ? Math.round(mutton.itemsTotal  / mutton.orders)  : 0;
    const totalAOV   = total.orders   ? Math.round(total.revenue / total.orders) : 0;

    return { chicken, mutton, total, chickenAOV, muttonAOV, totalAOV };
  }, [rawOrders]);

  // ── MONTHLY flow ─────────────────────────────────────
  const monthlyFlow = useMemo(() => {
    const grouped = {};

    rawOrders.forEach(order => {
      const d = new Date(order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
      const cat = getOrderCategory(order);
      const s = splitOrder(order);

      if (!grouped[key]) {
        grouped[key] = {
          key, label,
          chicken: 0, mutton: 0, total: 0,
          revenue: 0, yourEarning: 0,
        };
      }
      const g = grouped[key];
      g.total++;
      g.revenue += order.totalAmount || 0;
      g.yourEarning += s.yourEarning;
      if (cat === "chicken") g.chicken++;
      else if (cat === "mutton") g.mutton++;
    });

    return Object.values(grouped).sort((a, b) => a.key.localeCompare(b.key));
  }, [rawOrders]);

  // ── DAILY breakdown ──────────────────────────────────
  const dailyData = useMemo(() => {
    const grouped = {};

    rawOrders.forEach(order => {
      const date = new Date(order.createdAt).toLocaleDateString("en-GB");
      const s = splitOrder(order);
      const cat = getOrderCategory(order);

      if (!grouped[date]) {
        grouped[date] = {
          date, orders: 0, revenue: 0,
          yourEarning: 0, agentEarning: 0,
          chicken: 0, mutton: 0,
        };
      }
      const g = grouped[date];
      g.orders++;
      g.revenue += order.totalAmount || 0;
      g.yourEarning += s.yourEarning;
      g.agentEarning += s.agentEarning;
      if (cat === "chicken") g.chicken++;
      else if (cat === "mutton") g.mutton++;
    });

    return Object.values(grouped).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [rawOrders]);

  const tabs = ["overview", "monthly", "daily"];

  return (
    <div className="rev-container">

      <div className="rev-top">
        <h2>Revenue</h2>
        <button className="rev-refresh" onClick={fetchData}>↺ Refresh</button>
      </div>

      <div className="rev-tabs">
        {tabs.map(t => (
          <button
            key={t}
            className={viewMode === t ? "active" : ""}
            onClick={() => setViewMode(t)}
          >
            {t === "overview" ? "Overview" : t === "monthly" ? "Monthly" : "Daily"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="rev-loading">Loading...</p>
      ) : viewMode === "overview" ? (
        <OverviewTab ov={overview} />
      ) : viewMode === "monthly" ? (
        <MonthlyTab data={monthlyFlow} />
      ) : (
        <DailyTab data={dailyData} />
      )}

    </div>
  );
}

// ── OVERVIEW ─────────────────────────────────────────────────
function OverviewTab({ ov }) {
  const { chicken, mutton, total, chickenAOV, muttonAOV, totalAOV } = ov;
  const chickenPct = total.orders ? Math.round((chicken.orders / total.orders) * 100) : 0;
  const muttonPct  = total.orders ? Math.round((mutton.orders  / total.orders) * 100) : 0;

  return (
    <div className="rev-overview">

      {/* total summary row */}
      <div className="rev-summary-row">
        <Stat label="Total orders" value={total.orders} />
        <Stat label="Gross revenue" value={`₹${total.revenue}`} />
        <Stat label="My earnings" value={`₹${total.yourEarning}`} accent />
        <Stat label="Avg order value" value={`₹${totalAOV}`} />
      </div>

      {/* category split */}
      <div className="rev-cat-grid">
        {/* chicken */}
        <div className="rev-cat-card rev-cat-chicken">
          <div className="rev-cat-header">
            <span className="rev-cat-emoji">🐔</span>
            <div>
              <p className="rev-cat-name">Chicken</p>
              <p className="rev-cat-share">{chickenPct}% of orders</p>
            </div>
          </div>
          <div className="rev-cat-stats">
            <CatStat label="Orders" value={chicken.orders} />
            <CatStat label="Revenue" value={`₹${chicken.revenue}`} />
            <CatStat label="Avg order" value={`₹${chickenAOV}`} />
          </div>
          <div className="rev-cat-bar-wrap">
            <div className="rev-cat-bar" style={{ width: `${chickenPct}%`, background: "#7A1E1E" }} />
          </div>
        </div>

        {/* mutton */}
        <div className="rev-cat-card rev-cat-mutton">
          <div className="rev-cat-header">
            <span className="rev-cat-emoji">🐑</span>
            <div>
              <p className="rev-cat-name">Mutton</p>
              <p className="rev-cat-share">{muttonPct}% of orders</p>
            </div>
          </div>
          <div className="rev-cat-stats">
            <CatStat label="Orders" value={mutton.orders} />
            <CatStat label="Revenue" value={`₹${mutton.revenue}`} />
            <CatStat label="Avg order" value={`₹${muttonAOV}`} />
          </div>
          <div className="rev-cat-bar-wrap">
            <div className="rev-cat-bar" style={{ width: `${muttonPct}%`, background: "#5c3a1e" }} />
          </div>
        </div>
      </div>

      {/* earnings split */}
      <div className="rev-earnings-row">
        <EarnCard label="My commission" value={`₹${Math.round(total.commission)}`} />
        <EarnCard label="Agent payout" value={`₹${Math.round(total.agentEarning)}`} muted />
        <EarnCard label="My net earning" value={`₹${Math.round(total.yourEarning)}`} accent />
      </div>

    </div>
  );
}

// ── MONTHLY ──────────────────────────────────────────────────
function MonthlyTab({ data }) {
  if (data.length === 0) return <p className="rev-loading">No monthly data yet</p>;

  return (
    <div className="rev-monthly">

      <div className="rev-chart-box">
        <p className="rev-chart-title">Orders per month — chicken vs mutton</p>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data}>
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="chicken" fill="#7A1E1E" name="Chicken" radius={[3, 3, 0, 0]} />
            <Bar dataKey="mutton"  fill="#5c3a1e" name="Mutton"  radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rev-chart-box">
        <p className="rev-chart-title">My earnings by month</p>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={data}>
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => `₹${v}`} />
            <Line type="monotone" dataKey="yourEarning" stroke="#7A1E1E" strokeWidth={2} dot={{ r: 4 }} name="My earning" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rev-month-list">
        {[...data].reverse().map(m => (
          <div key={m.key} className="rev-month-row">
            <div className="rev-month-label">
              <p className="rev-month-name">{m.label}</p>
              <p className="rev-month-orders">{m.total} orders</p>
            </div>
            <div className="rev-month-breakdown">
              <span className="rev-cat-chip chicken">🐔 {m.chicken}</span>
              <span className="rev-cat-chip mutton">🐑 {m.mutton}</span>
            </div>
            <div className="rev-month-amounts">
              <span>₹{m.revenue} gross</span>
              <span className="accent">₹{m.yourEarning} mine</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── DAILY ────────────────────────────────────────────────────
function DailyTab({ data }) {
  const [show, setShow] = useState(14);

  if (data.length === 0) return <p className="rev-loading">No orders yet</p>;

  const visible = data.slice(0, show);

  return (
    <div className="rev-daily">
      <div className="rev-chart-box">
        <p className="rev-chart-title">Daily order mix</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={[...visible].reverse()}>
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="chicken" fill="#7A1E1E" name="Chicken" stackId="a" />
            <Bar dataKey="mutton"  fill="#5c3a1e" name="Mutton"  stackId="a" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rev-daily-list">
        {visible.map(d => (
          <div key={d.date} className="rev-daily-row">
            <div>
              <p className="rev-daily-date">{d.date}</p>
              <p className="rev-daily-orders">{d.orders} orders</p>
            </div>
            <div className="rev-daily-cats">
              {d.chicken > 0 && <span className="rev-cat-chip chicken">🐔 {d.chicken}</span>}
              {d.mutton  > 0 && <span className="rev-cat-chip mutton">🐑 {d.mutton}</span>}
            </div>
            <div className="rev-daily-amounts">
              <span>₹{d.revenue} gross</span>
              <span className="accent">₹{d.yourEarning} mine</span>
            </div>
          </div>
        ))}
      </div>

      {show < data.length && (
        <button className="rev-load-more" onClick={() => setShow(s => s + 14)}>
          Show more
        </button>
      )}
    </div>
  );
}

// ── Small helpers ─────────────────────────────────────────────
const Stat = ({ label, value, accent }) => (
  <div className={`rev-stat ${accent ? "accent" : ""}`}>
    <p className="rev-stat-label">{label}</p>
    <p className="rev-stat-value">{value}</p>
  </div>
);

const CatStat = ({ label, value }) => (
  <div className="rev-cstat">
    <p>{label}</p>
    <strong>{value}</strong>
  </div>
);

const EarnCard = ({ label, value, accent, muted }) => (
  <div className={`rev-earn-card ${accent ? "accent" : ""} ${muted ? "muted" : ""}`}>
    <p>{label}</p>
    <h3>{value}</h3>
  </div>
);

export default Revenue;
