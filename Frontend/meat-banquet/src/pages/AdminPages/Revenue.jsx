import React, { useEffect, useState } from "react";
import Axios from "axios";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "./Revenue.css";

function Revenue() {
  const [data, setData] = useState([]);
  const [stats, setStats] = useState({});
  const [filter, setFilter] = useState("7");
  const [loading, setLoading] = useState(true);

  const processData = (orders) => {
    let totalRevenue = 0,
      totalDelivery = 0,
      totalPackaging = 0,
      totalCommission = 0;

    const grouped = {};

    orders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("en-GB");

      const delivery = order.deliveryCharges || 0;
      const itemsTotal = order.itemsTotal || 0; 
      const packaging = order.packagingCharge || 0;
      const commission = Math.ceil(itemsTotal * 0.08);

      if (!grouped[date]) {
        grouped[date] = {
          date,
          revenue: 0,
          delivery: 0,
          packaging: 0,
          commission: 0,
          orders: 0,
        };
      }

      grouped[date].revenue += order.totalAmount;
      grouped[date].delivery += delivery;
      grouped[date].packaging += packaging;
      grouped[date].commission += commission;
      grouped[date].orders += 1;

      totalRevenue += order.totalAmount;
      totalDelivery += delivery;
      totalPackaging += packaging;
      totalCommission += commission;
    });

    const sorted = Object.values(grouped).sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );

    setStats({
      totalRevenue,
      totalDelivery,
      totalPackaging,
      totalCommission,
      totalOrders: orders.length,
    });

    setData(sorted);
  };

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("adminToken");

      const res = await Axios.get(
        import.meta.env.VITE_ADMIN_REVENUE_URL,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      processData(res.data.orders || []);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredData =
    filter === "all" ? data : data.slice(0, parseInt(filter));

  return (
    <div className="rev-container">
      {/* HEADER */}
      <div className="rev-top">
        <h2>Revenue Dashboard</h2>
        <button onClick={fetchData}>Refresh</button>
      </div>

      {/* FILTERS */}
      <div className="rev-filters">
        {["7", "30", "all"].map((f) => (
          <button
            key={f}
            className={filter === f ? "active" : ""}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : `${f} Days`}
          </button>
        ))}
      </div>

      {/* STATS */}
      <div className="rev-stats">
        <Card title="Revenue" value={stats.totalRevenue} />
        <Card title="Delivery" value={stats.totalDelivery} />
        <Card title="Packaging" value={stats.totalPackaging} />
        <Card title="Commission" value={stats.totalCommission} danger />
        <Card title="Orders" value={stats.totalOrders} />
      </div>

      {/* CHART */}
      <div className="rev-chart">
        <h3>Revenue Trend</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={[...filteredData].reverse()}>
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="revenue" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* LIST */}
      {loading ? (
        <p className="loading">Loading...</p>
      ) : (
        <div className="rev-list">
          {filteredData.map((d) => (
            <div key={d.date} className="rev-item">
              <div>
                <p className="date">{d.date}</p>
                <p className="orders">{d.orders} orders</p>
              </div>
 
              <div className="amounts">
                <p>₹{d.revenue}</p>
                <span>+{d.delivery} / +{d.packaging}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const Card = ({ title, value, danger }) => (
  <div className={`card ${danger ? "danger" : ""}`}>
    <p>{title}</p>
    <h3>₹{value || 0}</h3>
  </div>
);

export default Revenue;