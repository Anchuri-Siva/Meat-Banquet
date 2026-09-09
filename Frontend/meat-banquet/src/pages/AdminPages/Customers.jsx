import  { useEffect, useState } from "react";
import Axios from "axios";
import "./Customers.css";

function getItemLabel(item) {
  const wt = item.weightType || item.productId?.weightType || "variable";
  if (wt === "fixed") {
    const fw = item.fixedWeight || item.productId?.fixedWeight || {};
    const parts = [];
    if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g–${fw.maxWeight}g`);
    else if (fw.minWeight) parts.push(`${fw.minWeight}g`);
    else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`);
    if (fw.pieces) parts.push(`${fw.pieces} pcs`);
    return parts.length ? `1 pack · ${parts.join(" · ")}` : "1 pack";
  }
  return `${item.quantity} ${item.productId?.unit || "kg"}`;
}

// ── Analytics tab ─────────────────────────────────────────────
function CustomerAnalytics({ token }) {
  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [revenueTab, setRevenueTab] = useState("orders") // "orders" | "revenue"

  useEffect(() => {
    Axios.get(`${import.meta.env.VITE_ADMIN_URL}/customer-stats`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => setStats(r.data.data))
      .catch(e => console.log(e))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="cu-analytics-empty">Loading stats…</p>
  if (!stats)  return <p className="cu-analytics-empty">Could not load stats.</p>

  const {
    totalUsers, usersWhoOrdered, usersNeverOrdered,
    repeatCustomers, oneTimeCustomers, avgOrdersPerCustomer,
    totalRevenue, top10ByOrders, top10ByRevenue
  } = stats

  const repeatPct = usersWhoOrdered
    ? Math.round((repeatCustomers / usersWhoOrdered) * 100)
    : 0

  const top10 = revenueTab === "orders" ? top10ByOrders : top10ByRevenue

  return (
    <div className="cu-analytics">

      {/* ── SUMMARY STATS ── */}
      <div className="cu-analytics-grid">
        <StatCard label="Registered users"    value={totalUsers} />
        <StatCard label="Placed at least one order" value={usersWhoOrdered} accent />
        <StatCard label="Never ordered"       value={usersNeverOrdered} muted />
        <StatCard label="Repeat customers"    value={repeatCustomers} accent />
        <StatCard label="One-time customers"  value={oneTimeCustomers} />
        <StatCard label="Avg orders / customer" value={avgOrdersPerCustomer} />
        <StatCard label="Gross revenue (orders)" value={`₹${totalRevenue.toLocaleString("en-IN")}`} accent />
        <StatCard label="Repeat customer rate" value={`${repeatPct}%`} accent={repeatPct >= 30} />
      </div>

      {/* ── LOYALTY BREAKDOWN BAR ── */}
      {usersWhoOrdered > 0 && (
        <div className="cu-loyalty-bar-wrap">
          <p className="cu-analytics-section">Customer loyalty breakdown</p>
          <div className="cu-loyalty-bar">
            <div
              className="cu-loyalty-segment cu-loyalty-repeat"
              style={{ width: `${repeatPct}%` }}
              title={`Repeat: ${repeatCustomers}`}
            />
            <div
              className="cu-loyalty-segment cu-loyalty-once"
              style={{ width: `${100 - repeatPct}%` }}
              title={`One-time: ${oneTimeCustomers}`}
            />
          </div>
          <div className="cu-loyalty-legend">
            <span><span className="cu-dot repeat" />Repeat ({repeatCustomers})</span>
            <span><span className="cu-dot once" />One-time ({oneTimeCustomers})</span>
          </div>
        </div>
      )}

      {/* ── TOP 10 CUSTOMERS ── */}
      <div className="cu-top10-header">
        <p className="cu-analytics-section">Top 10 customers</p>
        <div className="cu-top10-toggle">
          <button
            className={revenueTab === "orders" ? "active" : ""}
            onClick={() => setRevenueTab("orders")}
          >By orders</button>
          <button
            className={revenueTab === "revenue" ? "active" : ""}
            onClick={() => setRevenueTab("revenue")}
          >By revenue</button>
        </div>
      </div>

      <div className="cu-top10-list">
        {top10.map((u, i) => (
          <div key={u.userId} className="cu-top10-row">
            <span className="cu-top10-rank">#{i + 1}</span>
            <div className="cu-top10-avatar">{u.name?.[0]?.toUpperCase()}</div>
            <div className="cu-top10-info">
              <p className="cu-top10-name">{u.name}</p>
              <p className="cu-top10-email">{u.email}</p>
            </div>
            <div className="cu-top10-stats">
              <span className="cu-top10-orders">{u.totalOrders} orders</span>
              <span className="cu-top10-revenue">₹{Math.round(u.totalSpent).toLocaleString("en-IN")}</span>
            </div>
            <span className={`cu-badge ${u.totalOrders > 1 ? "cu-badge--repeat" : "cu-badge--once"}`}>
              {u.totalOrders > 1 ? "Repeat" : "One-time"}
            </span>
          </div>
        ))}
        {top10.length === 0 && (
          <p className="cu-analytics-empty">No orders yet</p>
        )}
      </div>

    </div>
  )
}

function StatCard({ label, value, accent, muted }) {
  return (
    <div className={`cu-stat-card ${accent ? "accent" : ""} ${muted ? "muted" : ""}`}>
      <p className="cu-stat-label">{label}</p>
      <p className="cu-stat-value">{value}</p>
    </div>
  )
}

// ── Main Customers component ──────────────────────────────────
function Customers() {
  const [tab, setTab]             = useState("directory") // "directory" | "analytics"
  const [users, setUsers]         = useState([]);
  const [selectedUser, setSelectedUser]   = useState(null);
  const [orders, setOrders]               = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [email, setEmail]                 = useState("");
  const [showEdit, setShowEdit]           = useState(false);
  const [editData, setEditData]           = useState({ name: "", phoneNumber: "" });

  const token = localStorage.getItem("adminToken");

  const loadUsers = async () => {
    const res = await Axios.get(`${import.meta.env.VITE_ADMIN_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setUsers(res.data.data);
  };

  useEffect(() => { loadUsers(); }, []);

  const searchUser = async () => {
    try {
      const res = await Axios.get(
        `${import.meta.env.VITE_ADMIN_URL}/user/search?email=${email}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedUser(res.data.data);
      fetchOrders(res.data.data._id);
    } catch {
      alert("User not found");
    }
  };

  const fetchOrders = async (id) => {
    const res = await Axios.get(`${import.meta.env.VITE_ADMIN_URL}/user/${id}/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setOrders(res.data.data);
  };

  const fetchOrderDetails = async (orderId) => {
    const res = await Axios.get(`${import.meta.env.VITE_ADMIN_URL}/order/${orderId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setSelectedOrder(res.data.data);
  };

  const blockUser = async (user) => {
    await Axios.patch(`${import.meta.env.VITE_ADMIN_URL}/user/block/${user._id}`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    updateUser(user._id, { isBlocked: true });
  };

  const unblockUser = async (user) => {
    await Axios.patch(`${import.meta.env.VITE_ADMIN_URL}/user/unblock/${user._id}`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    updateUser(user._id, { isBlocked: false });
  };

  const updateUser = (id, updates) => {
    setUsers(prev => prev.map(u => u._id === id ? { ...u, ...updates } : u));
    if (selectedUser?._id === id) setSelectedUser(prev => ({ ...prev, ...updates }));
  };

  const openEdit = (user) => {
    setSelectedUser(user);
    setEditData({ name: user.name, phoneNumber: user.phoneNumber || "" });
    setShowEdit(true);
  };

  const saveEdit = async () => {
    const res = await Axios.put(
      `${import.meta.env.VITE_ADMIN_URL}/user/${selectedUser._id}`,
      editData,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    updateUser(selectedUser._id, res.data.data);
    setShowEdit(false);
  };

  return (
    <div className="cu-page">

      <div className="cu-page-header">
        <h2 className="cu-title">Customers</h2>
        <div className="cu-page-tabs">
          <button
            className={tab === "directory" ? "active" : ""}
            onClick={() => setTab("directory")}
          >Directory</button>
          <button
            className={tab === "analytics" ? "active" : ""}
            onClick={() => setTab("analytics")}
          >Analytics</button>
        </div>
      </div>

      {/* ── ANALYTICS TAB ── */}
      {tab === "analytics" && (
        <CustomerAnalytics token={token} />
      )}

      {/* ── DIRECTORY TAB — unchanged ── */}
      {tab === "directory" && (
        <>
          {/* SEARCH */}
          <div className="cu-search">
            <input
              placeholder="Search by email…"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchUser()}
            />
            <button onClick={searchUser}>Search</button>
          </div>

          {/* USER GRID */}
          <div className="cu-grid">
            {users.map(user => (
              <div
                key={user._id}
                className={`cu-card ${selectedUser?._id === user._id ? "cu-card--active" : ""}`}
                onClick={() => { setSelectedUser(user); fetchOrders(user._id); }}
              >
                <div className="cu-card-avatar">{user.name?.[0]?.toUpperCase()}</div>
                <div className="cu-card-body">
                  <p className="cu-card-name">{user.name}</p>
                  <p className="cu-card-email">{user.email}</p>
                  <span className={`cu-badge ${user.isBlocked ? "cu-badge--blocked" : "cu-badge--active"}`}>
                    {user.isBlocked ? "Blocked" : "Active"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* USER DETAILS */}
          {selectedUser && (
            <div className="cu-detail">
              <div className="cu-detail-header">
                <div>
                  <h3 className="cu-detail-name">{selectedUser.name}</h3>
                  <p className="cu-detail-email">{selectedUser.email}</p>
                </div>
                <div className="cu-detail-actions">
                  {selectedUser.isBlocked ? (
                    <button className="cu-btn cu-btn--unblock" onClick={() => unblockUser(selectedUser)}>Unblock</button>
                  ) : (
                    <button className="cu-btn cu-btn--block" onClick={() => blockUser(selectedUser)}>Block</button>
                  )}
                  <button className="cu-btn cu-btn--edit" onClick={() => openEdit(selectedUser)}>Edit</button>
                </div>
              </div>

              <p className="cu-section-label">Order History</p>
              <div className="cu-orders">
                {orders.length === 0 && <p className="cu-no-orders">No orders yet</p>}
                {orders.map(o => (
                  <div key={o._id} className="cu-order-row" onClick={() => fetchOrderDetails(o._id)}>
                    <div>
                      <p className="cu-order-id">#{o._id.slice(-8).toUpperCase()}</p>
                      <p className="cu-order-date">{new Date(o.createdAt).toLocaleDateString("en-GB")}</p>
                    </div>
                    <div className="cu-order-right">
                      <span className={`cu-status cu-status--${o.status.replace(/\s/g, "")}`}>{o.status}</span>
                      <span className="cu-order-amount">₹{o.totalAmount}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* ORDER DETAIL MODAL — unchanged */}
      {selectedOrder && (
        <div className="cu-modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="cu-modal" onClick={e => e.stopPropagation()}>
            <div className="cu-modal-header">
              <h3>Order Details</h3>
              <button className="cu-modal-close" onClick={() => setSelectedOrder(null)}>✕</button>
            </div>
            <div className="cu-modal-body">
              <div className="cu-modal-row"><span>Order ID</span><span className="cu-mono">#{selectedOrder._id.slice(-8).toUpperCase()}</span></div>
              <div className="cu-modal-row"><span>Status</span><span className={`cu-status cu-status--${selectedOrder.status.replace(/\s/g, "")}`}>{selectedOrder.status}</span></div>
              <div className="cu-modal-row"><span>Total</span><span>₹{selectedOrder.totalAmount}</span></div>

              <p className="cu-modal-section">Items</p>
              {selectedOrder.items?.map((item, i) => (
                <div key={i} className="cu-modal-item">
                  <span>{item.productId?.name}</span>
                  <span className="cu-item-qty-tag">{getItemLabel(item)}</span>
                  <span>₹{item.price * item.quantity}</span>
                </div>
              ))}

              <p className="cu-modal-section">Delivery Address</p>
              <p className="cu-modal-addr">
                {[selectedOrder.deliveryAddress?.street, selectedOrder.deliveryAddress?.area, selectedOrder.deliveryAddress?.city, selectedOrder.deliveryAddress?.pincode].filter(Boolean).join(", ")}
              </p>

              <p className="cu-modal-section">Vendor</p>
              <p>{selectedOrder.vendorId?.shopName} — {selectedOrder.vendorId?.name}</p>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL — unchanged */}
      {showEdit && (
        <div className="cu-modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="cu-modal cu-modal--sm" onClick={e => e.stopPropagation()}>
            <div className="cu-modal-header">
              <h3>Edit User</h3>
              <button className="cu-modal-close" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="cu-modal-body">
              <div className="cu-field">
                <label>Name</label>
                <input value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })} />
              </div>
              <div className="cu-field">
                <label>Phone Number</label>
                <input value={editData.phoneNumber} onChange={e => setEditData({ ...editData, phoneNumber: e.target.value })} />
              </div>
              <button className="cu-save-btn" onClick={saveEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Customers;
