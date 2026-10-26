import React, { useEffect, useMemo, useState } from "react";
import Axios from "axios";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import "./Revenue.css";

const getOrderCategory = (order) => {
  const items = order.items || [];
  const cats = new Set(
    items.map(i => i.productId?.category?.toLowerCase()).filter(Boolean)
  );
  if (cats.size === 0) return "general";
  if (cats.size === 1) return [...cats][0];
  return "mixed";
};

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const monthLabel = (d) => d.toLocaleDateString("en-US", { month: "short", year: "numeric" });

// Single source of truth for splitting an order's money — used everywhere below
const splitOrder = (order) => {
  const itemsTotal = order.itemsTotal || 0;
  const delivery = order.deliveryCharges || 0;
  const packaging = order.packagingCharge || 0;
  const isAgent = order.deliveryType === "agent";

  const rawCommission = Math.ceil(itemsTotal * 0.08);          // full 8% before any split
  const agentCommission = isAgent ? Math.ceil(itemsTotal * 0.04) : 0;  // agent's half, only on agent-delivered orders
  const yourCommission = rawCommission - agentCommission;      // your half (or full 8% if you delivered)

  const yourDelivery = isAgent ? 0 : delivery;                 // delivery charge goes entirely to whoever delivered
  const agentDelivery = isAgent ? delivery : 0;

  const yourEarning = yourCommission + yourDelivery + packaging; // packaging always stays with you
  const agentEarning = agentCommission + agentDelivery;

  return {
    itemsTotal, delivery, packaging,
    rawCommission, yourCommission, agentCommission,
    yourDelivery, agentDelivery,
    yourEarning, agentEarning,
  };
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

  // ── OVERVIEW ────────────────────────────────────────
  const overview = useMemo(() => {
    let chicken = { orders: 0, revenue: 0, itemsTotal: 0 };
    let mutton   = { orders: 0, revenue: 0, itemsTotal: 0 };
    let mixed    = { orders: 0, revenue: 0, itemsTotal: 0 };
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
        chicken.orders++; chicken.revenue += order.totalAmount || 0; chicken.itemsTotal += order.itemsTotal || 0;
      } else if (cat === "mutton") {
        mutton.orders++; mutton.revenue += order.totalAmount || 0; mutton.itemsTotal += order.itemsTotal || 0;
      } else {
        // "mixed" (multiple categories in one order) and "general" both land here
        mixed.orders++; mixed.revenue += order.totalAmount || 0; mixed.itemsTotal += order.itemsTotal || 0;
      }
    });

    const chickenAOV = chicken.orders ? Math.round(chicken.itemsTotal / chicken.orders) : 0;
    const muttonAOV  = mutton.orders  ? Math.round(mutton.itemsTotal  / mutton.orders)  : 0;
    const totalAOV   = total.orders   ? Math.round(total.revenue / total.orders) : 0;

    return { chicken, mutton, mixed, total, chickenAOV, muttonAOV, totalAOV };
  }, [rawOrders]);

  // ── MONTHLY — full financial breakdown per month ─────
  const monthlyFlow = useMemo(() => {
    const grouped = {};

    rawOrders.forEach(order => {
      const d = new Date(order.createdAt);
      const key = monthKey(d);
      const cat = getOrderCategory(order);
      const s = splitOrder(order);

      if (!grouped[key]) {
        grouped[key] = {
          key, label: monthLabel(d),
          chicken: 0, mutton: 0, mixed: 0, total: 0,
          itemsTotal: 0, revenue: 0,
          rawCommission: 0, yourCommission: 0, agentCommission: 0,
          delivery: 0, yourDelivery: 0, agentDelivery: 0,
          packaging: 0,
          yourEarning: 0, agentEarning: 0,
          agentOrders: 0,
        };
      }
      const g = grouped[key];
      g.total++;
      g.itemsTotal += s.itemsTotal;
      g.revenue += order.totalAmount || 0;
      g.rawCommission += s.rawCommission;
      g.yourCommission += s.yourCommission;
      g.agentCommission += s.agentCommission;
      g.delivery += s.delivery;
      g.yourDelivery += s.yourDelivery;
      g.agentDelivery += s.agentDelivery;
      g.packaging += s.packaging;
      g.yourEarning += s.yourEarning;
      g.agentEarning += s.agentEarning;

      if (cat === "chicken") g.chicken++;
      else if (cat === "mutton") g.mutton++;
      else g.mixed++;

      if (order.deliveryType === "agent") g.agentOrders++;
    });

    return Object.values(grouped).sort((a, b) => a.key.localeCompare(b.key));
  }, [rawOrders]);

  // ── DAILY ─────────────────────────────────────────────
  const dailyData = useMemo(() => {
    const grouped = {};
    rawOrders.forEach(order => {
      const date = new Date(order.createdAt).toLocaleDateString("en-GB");
      const s = splitOrder(order);
      const cat = getOrderCategory(order);
      if (!grouped[date]) grouped[date] = { date, orders: 0, revenue: 0, yourEarning: 0, agentEarning: 0, chicken: 0, mutton: 0, mixed: 0 };
      const g = grouped[date];
      g.orders++; g.revenue += order.totalAmount || 0; g.yourEarning += s.yourEarning; g.agentEarning += s.agentEarning;
      if (cat === "chicken") g.chicken++;
      else if (cat === "mutton") g.mutton++;
      else g.mixed++;
    });
    return Object.values(grouped).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [rawOrders]);

  // ── AGENTS ────────────────────────────────────────────
  const agentData = useMemo(() => {
    const perAgent = {};

    rawOrders.forEach(order => {
      if (order.deliveryType !== "agent" || !order.deliveryAgent?._id) return;
      const s = splitOrder(order);
      const id = order.deliveryAgent._id;
      const d = new Date(order.createdAt);
      const key = monthKey(d);

      if (!perAgent[id]) {
        perAgent[id] = {
          id,
          name: order.deliveryAgent.name || "Unknown agent",
          phone: order.deliveryAgent.phoneNumber || "",
          monthly: {},
          allTime: { orders: 0, earning: 0, commission: 0, delivery: 0 },
        };
      }
      const a = perAgent[id];
      if (!a.monthly[key]) a.monthly[key] = { label: monthLabel(d), orders: 0, earning: 0, commission: 0, delivery: 0 };

      a.monthly[key].orders++;
      a.monthly[key].earning += s.agentEarning;
      a.monthly[key].commission += s.agentCommission;
      a.monthly[key].delivery += s.agentDelivery;

      a.allTime.orders++;
      a.allTime.earning += s.agentEarning;
      a.allTime.commission += s.agentCommission;
      a.allTime.delivery += s.agentDelivery;
    });

    const currentKey = monthKey(new Date());
    const agents = Object.values(perAgent).map(a => {
      const thisMonth = a.monthly[currentKey] || { orders: 0, earning: 0, commission: 0, delivery: 0 };
      return {
        ...a,
        thisMonthOrders: thisMonth.orders,
        thisMonthEarning: Math.round(thisMonth.earning),
        thisMonthCommission: Math.round(thisMonth.commission),
        thisMonthDelivery: Math.round(thisMonth.delivery),
        thisMonthAvg: thisMonth.orders ? Math.round(thisMonth.earning / thisMonth.orders) : 0,
        allTimeAvg: a.allTime.orders ? Math.round(a.allTime.earning / a.allTime.orders) : 0,
      };
    }).sort((a, b) => b.thisMonthEarning - a.thisMonthEarning);

    const totalPayoutsThisMonth = agents.reduce((s, a) => s + a.thisMonthEarning, 0);
    const totalOrdersThisMonth = agents.reduce((s, a) => s + a.thisMonthOrders, 0);
    const totalPayoutsAllTime = agents.reduce((s, a) => s + Math.round(a.allTime.earning), 0);

    return { agents, totalPayoutsThisMonth, totalOrdersThisMonth, totalPayoutsAllTime };
  }, [rawOrders]);

  const tabs = ["overview", "monthly", "daily", "agents"];
  const tabLabels = { overview: "Overview", monthly: "Monthly", daily: "Daily", agents: "Agents" };

  return (
    <div className="rev-container">

      <div className="rev-top">
        <h2>Revenue</h2>
        <button className="rev-refresh" onClick={fetchData}>↺ Refresh</button>
      </div>

      <div className="rev-tabs">
        {tabs.map(t => (
          <button key={t} className={viewMode === t ? "active" : ""} onClick={() => setViewMode(t)}>
            {tabLabels[t]}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="rev-loading">Loading...</p>
      ) : viewMode === "overview" ? (
        <OverviewTab ov={overview} />
      ) : viewMode === "monthly" ? (
        <MonthlyTab data={monthlyFlow} />
      ) : viewMode === "daily" ? (
        <DailyTab data={dailyData} />
      ) : (
        <AgentsTab data={agentData} />
      )}

    </div>
  );
}

function OverviewTab({ ov }) {
  const { chicken, mutton, mixed, total, chickenAOV, muttonAOV, totalAOV } = ov;
  const chickenPct = total.orders ? Math.round((chicken.orders / total.orders) * 100) : 0;
  const muttonPct  = total.orders ? Math.round((mutton.orders  / total.orders) * 100) : 0;
  const mixedPct   = total.orders ? Math.round((mixed.orders   / total.orders) * 100) : 0;

  return (
    <div className="rev-overview">
      <div className="rev-summary-row">
        <Stat label="Total orders" value={total.orders} />
        <Stat label="Gross revenue" value={`₹${total.revenue}`} />
        <Stat label="My earnings" value={`₹${total.yourEarning}`} accent />
        <Stat label="Avg order value" value={`₹${totalAOV}`} />
      </div>

      <div className="rev-cat-grid">
        <div className="rev-cat-card">
          <div className="rev-cat-header">
            <span className="rev-cat-emoji">🐔</span>
            <div><p className="rev-cat-name">Chicken</p><p className="rev-cat-share">{chickenPct}% of orders</p></div>
          </div>
          <div className="rev-cat-stats">
            <CatStat label="Orders" value={chicken.orders} />
            <CatStat label="Revenue" value={`₹${chicken.revenue}`} />
            <CatStat label="Avg order" value={`₹${chickenAOV}`} />
          </div>
          <div className="rev-cat-bar-wrap"><div className="rev-cat-bar" style={{ width: `${chickenPct}%`, background: "#7A1E1E" }} /></div>
        </div>

        <div className="rev-cat-card">
          <div className="rev-cat-header">
            <span className="rev-cat-emoji">🐑</span>
            <div><p className="rev-cat-name">Mutton</p><p className="rev-cat-share">{muttonPct}% of orders</p></div>
          </div>
          <div className="rev-cat-stats">
            <CatStat label="Orders" value={mutton.orders} />
            <CatStat label="Revenue" value={`₹${mutton.revenue}`} />
            <CatStat label="Avg order" value={`₹${muttonAOV}`} />
          </div>
          <div className="rev-cat-bar-wrap"><div className="rev-cat-bar" style={{ width: `${muttonPct}%`, background: "#5c3a1e" }} /></div>
        </div>

        {mixed.orders > 0 && (
          <div className="rev-cat-card">
            <div className="rev-cat-header">
              <span className="rev-cat-emoji">🧺</span>
              <div><p className="rev-cat-name">Mixed / Other</p><p className="rev-cat-share">{mixedPct}% of orders</p></div>
            </div>
            <div className="rev-cat-stats">
              <CatStat label="Orders" value={mixed.orders} />
              <CatStat label="Revenue" value={`₹${mixed.revenue}`} />
            </div>
            <div className="rev-cat-bar-wrap"><div className="rev-cat-bar" style={{ width: `${mixedPct}%`, background: "#6b7280" }} /></div>
            <p className="rev-cat-note">Orders with items from more than one category (e.g. chicken + mutton together)</p>
          </div>
        )}
      </div>

      <div className="rev-earnings-row">
        <EarnCard label="My commission" value={`₹${Math.round(total.commission)}`} />
        <EarnCard label="Agent payout" value={`₹${Math.round(total.agentEarning)}`} muted />
        <EarnCard label="My net earning" value={`₹${Math.round(total.yourEarning)}`} accent />
      </div>
    </div>
  );
}

function MonthlyTab({ data }) {
  const [expanded, setExpanded] = useState(null);

  if (data.length === 0) return <p className="rev-loading">No monthly data yet</p>;

  const sorted = [...data].reverse();

  return (
    <div className="rev-monthly">
      <div className="rev-chart-box">
        <p className="rev-chart-title">Orders per month — chicken vs mutton</p>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={data}>
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="chicken" fill="#7A1E1E" name="Chicken" radius={[3, 3, 0, 0]} />
            <Bar dataKey="mutton"  fill="#5c3a1e" name="Mutton"  radius={[3, 3, 0, 0]} />
            <Bar dataKey="mixed"   fill="#9ca3af" name="Mixed"   radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rev-chart-box">
        <p className="rev-chart-title">My earnings vs agent payouts by month</p>
        <ResponsiveContainer width="100%" height={190}>
          <LineChart data={data}>
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => `₹${Math.round(v)}`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="yourEarning" stroke="#7A1E1E" strokeWidth={2} dot={{ r: 4 }} name="My earning" />
            <Line type="monotone" dataKey="agentEarning" stroke="#1d4ed8" strokeWidth={2} dot={{ r: 4 }} name="Agent payout" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rev-month-list">
        {sorted.map(m => {
          const isOpen = expanded === m.key;
          return (
            <div key={m.key} className={`rev-month-card ${isOpen ? "rev-month-card--open" : ""}`}>
              <button className="rev-month-row" onClick={() => setExpanded(isOpen ? null : m.key)}>
                <div className="rev-month-label">
                  <p className="rev-month-name">{m.label}</p>
                  <p className="rev-month-orders">{m.total} orders · {m.chicken}🐔 {m.mutton}🐑{m.mixed > 0 ? ` ${m.mixed}🧺` : ""}</p>
                </div>
                <div className="rev-month-amounts">
                  <span>₹{Math.round(m.revenue)} gross</span>
                  <span className="accent">₹{Math.round(m.yourEarning)} mine</span>
                </div>
                <span className="rev-month-chevron">{isOpen ? "▲" : "▼"}</span>
              </button>

              {isOpen && (
                <div className="rev-month-detail">
                  <div className="rev-detail-section">
                    <p className="rev-detail-section-title">Items & commission</p>
                    <div className="rev-detail-grid">
                      <DetailStat label="Items total" value={`₹${Math.round(m.itemsTotal)}`} />
                      <DetailStat label="Raw commission (8%)" value={`₹${Math.round(m.rawCommission)}`} />
                      <DetailStat label="My commission" value={`₹${Math.round(m.yourCommission)}`} accent />
                      <DetailStat label="Agent's commission" value={`₹${Math.round(m.agentCommission)}`} muted />
                    </div>
                  </div>

                  <div className="rev-detail-section">
                    <p className="rev-detail-section-title">Delivery & packaging</p>
                    <div className="rev-detail-grid">
                      <DetailStat label="Total delivery collected" value={`₹${Math.round(m.delivery)}`} />
                      <DetailStat label="Kept by me (self-delivered)" value={`₹${Math.round(m.yourDelivery)}`} accent />
                      <DetailStat label="Paid to agents" value={`₹${Math.round(m.agentDelivery)}`} muted />
                      <DetailStat label="Packaging charges (all mine)" value={`₹${Math.round(m.packaging)}`} accent />
                    </div>
                  </div>

                  <div className="rev-detail-section">
                    <p className="rev-detail-section-title">Net earnings this month</p>
                    <div className="rev-detail-grid">
                      <DetailStat label="My net earning" value={`₹${Math.round(m.yourEarning)}`} accent big />
                      <DetailStat label="Total agent payout" value={`₹${Math.round(m.agentEarning)}`} muted big />
                      <DetailStat label="Orders delivered by agents" value={m.agentOrders} />
                      <DetailStat label="Orders delivered by me" value={m.total - m.agentOrders} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DailyTab({ data }) {
  const [show, setShow] = useState(14);
  if (data.length === 0) return <p className="rev-loading">No orders yet</p>;
  const visible = data.slice(0, show);

  return (
    <div className="rev-daily">
      <div className="rev-chart-box">
        <p className="rev-chart-title">Daily order mix</p>
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={[...visible].reverse()}>
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="chicken" fill="#7A1E1E" name="Chicken" stackId="a" />
            <Bar dataKey="mutton"  fill="#5c3a1e" name="Mutton"  stackId="a" />
            <Bar dataKey="mixed"   fill="#9ca3af" name="Mixed"   stackId="a" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rev-daily-list">
        {visible.map(d => (
          <div key={d.date} className="rev-daily-row">
            <div><p className="rev-daily-date">{d.date}</p><p className="rev-daily-orders">{d.orders} orders</p></div>
            <div className="rev-daily-cats">
              {d.chicken > 0 && <span className="rev-cat-chip chicken">🐔 {d.chicken}</span>}
              {d.mutton  > 0 && <span className="rev-cat-chip mutton">🐑 {d.mutton}</span>}
              {d.mixed   > 0 && <span className="rev-cat-chip mixed">🧺 {d.mixed}</span>}
            </div>
            <div className="rev-daily-amounts"><span>₹{Math.round(d.revenue)} gross</span><span className="accent">₹{Math.round(d.yourEarning)} mine</span></div>
          </div>
        ))}
      </div>

      {show < data.length && (
        <button className="rev-load-more" onClick={() => setShow(s => s + 14)}>Show more</button>
      )}
    </div>
  );
}

function AgentsTab({ data }) {
  const { agents, totalPayoutsThisMonth, totalOrdersThisMonth, totalPayoutsAllTime } = data;

  if (agents.length === 0) {
    return <p className="rev-loading">No agent deliveries recorded yet</p>;
  }

  return (
    <div className="rev-agents">
      <div className="rev-summary-row">
        <Stat label="Active agents" value={agents.length} />
        <Stat label="Orders this month" value={totalOrdersThisMonth} />
        <Stat label="Payouts this month" value={`₹${totalPayoutsThisMonth}`} accent />
        <Stat label="Payouts all time" value={`₹${totalPayoutsAllTime}`} />
      </div>

      <div className="rev-agent-list">
        {agents.map(a => (
          <div key={a.id} className="rev-agent-card">
            <div className="rev-agent-top">
              <div className="rev-agent-avatar">{a.name.charAt(0).toUpperCase()}</div>
              <div className="rev-agent-info">
                <p className="rev-agent-name">{a.name}</p>
                {a.phone && <p className="rev-agent-phone">{a.phone}</p>}
              </div>
              <div className="rev-agent-month-earning">
                <p className="rev-agent-month-label">This month</p>
                <p className="rev-agent-month-value">₹{a.thisMonthEarning}</p>
              </div>
            </div>

            <div className="rev-agent-stats">
              <CatStat label="Orders (month)" value={a.thisMonthOrders} />
              <CatStat label="Commission (month)" value={`₹${a.thisMonthCommission}`} />
              <CatStat label="Delivery (month)" value={`₹${a.thisMonthDelivery}`} />
              <CatStat label="Avg / order (month)" value={`₹${a.thisMonthAvg}`} />
              <CatStat label="Orders (all time)" value={a.allTime.orders} />
              <CatStat label="Avg / order (all time)" value={`₹${a.allTimeAvg}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const Stat = ({ label, value, accent }) => (
  <div className={`rev-stat ${accent ? "accent" : ""}`}>
    <p className="rev-stat-label">{label}</p>
    <p className="rev-stat-value">{value}</p>
  </div>
);

const CatStat = ({ label, value }) => (
  <div className="rev-cstat"><p>{label}</p><strong>{value}</strong></div>
);

const EarnCard = ({ label, value, accent, muted }) => (
  <div className={`rev-earn-card ${accent ? "accent" : ""} ${muted ? "muted" : ""}`}>
    <p>{label}</p><h3>{value}</h3>
  </div>
);

const DetailStat = ({ label, value, accent, muted, big }) => (
  <div className={`rev-detail-stat ${accent ? "accent" : ""} ${muted ? "muted" : ""} ${big ? "big" : ""}`}>
    <p>{label}</p>
    <strong>{value}</strong>
  </div>
);

export default Revenue;