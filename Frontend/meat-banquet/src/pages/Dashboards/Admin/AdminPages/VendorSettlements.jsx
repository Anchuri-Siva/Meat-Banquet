import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./VendorSettlements.css";

function VendorSettlements() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchSettlements = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("adminToken");
      const res = await Axios.get(import.meta.env.VITE_VENDOR_SETTLEMENT_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data.data || {});
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSettlements(); }, []);

  const markAsPaid = async (vendorId, date) => {
    try {
      const token = localStorage.getItem("adminToken");
      await Axios.post(
        import.meta.env.VITE_MARK_SETTLEMENT_URL,
        { vendorId, date },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Settlement marked as paid");
      fetchSettlements();
    } catch (err) {
      console.log(err.message);
    }
  };

  const sortedDates = Object.keys(data).sort((a, b) => new Date(b) - new Date(a));

  return (
    <div className="vs-page">

      <div className="vs-header">
        <h2 className="vs-title">Vendor Settlements</h2>
      </div>

      {loading && <p className="vs-empty">Loading…</p>}
      {!loading && sortedDates.length === 0 && <p className="vs-empty">No settlements found</p>}

      {!loading && sortedDates.map((date) => {
        const vendors = data[date];
        return (
          <div key={date} className="vs-date-section">
            <div className="vs-date-label">📅 {date}</div>

            {Object.keys(vendors).map((vendorId) => {
              const v = vendors[vendorId];
              const isPaid = v.settlementStatus === "paid";

              return (
                <div key={vendorId} className="vs-card">

                  {/* CARD HEADER */}
                  <div className="vs-card-header">
                    <div>
                      <p className="vs-shop-name">{v.vendor?.shopName}</p>
                      <p className="vs-vendor-owner">{v.vendor?.name}</p>
                    </div>
                    <span className={`vs-status ${isPaid ? "vs-status--paid" : "vs-status--pending"}`}>
                      {isPaid ? "✓ Paid" : "Pending"}
                    </span>
                  </div>

                  {/* SUMMARY STATS */}
                  <div className="vs-stats">
                    <div className="vs-stat-box">
                      <p className="vs-stat-label">Orders</p>
                      <p className="vs-stat-val">{v.totalOrders}</p>
                    </div>
                    <div className="vs-stat-box">
                      <p className="vs-stat-label">Vendor Payout</p>
                      <p className="vs-stat-val">₹{Math.round(v.totalVendorAmount)}</p>
                    </div>
                    <div className="vs-stat-box vs-stat-box--accent">
                      <p className="vs-stat-label">Your Commission</p>
                      <p className="vs-stat-val">₹{Math.round(v.totalCommission)}</p>
                    </div>
                  </div>

                  {/* ORDERS */}
                  <div className="vs-orders">
                    {v.orders.map((order) => (
                      <div key={order._id} className="vs-order">
                        <div className="vs-order-top">
                          <span className="vs-order-id">#{order._id.slice(-8).toUpperCase()}</span>
                          <span className="vs-order-items-count">{order.items.length} item{order.items.length !== 1 ? "s" : ""}</span>
                        </div>
                        <div className="vs-order-items">
                          {order.items.map((item, i) => (
                            <p key={i} className="vs-order-item-name">
                              {item.productId?.name}
                            </p>
                          ))}
                        </div>
                        <div className="vs-order-amounts">
                          <span>Items ₹{Math.round(order.itemsTotal)}</span>
                          <span className="vs-commission">Commission ₹{Math.round(order.commission)}</span>
                          <span className="vs-payout">Payout ₹{Math.round(order.vendorAmount)}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ACTION */}
                  {!isPaid && (
                    <button className="vs-pay-btn" onClick={() => markAsPaid(vendorId, date)}>
                      Mark as Paid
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

export default VendorSettlements;
