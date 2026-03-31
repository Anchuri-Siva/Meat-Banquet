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

      const res = await Axios.get(
        import.meta.env.VITE_VENDOR_SETTLEMENT_URL,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setData(res.data.data || {});
    } catch (err) {
      console.log("Fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, []);

  const markAsPaid = async (vendorId, date) => {
    try {
      const token = localStorage.getItem("adminToken");

      await Axios.post(
        import.meta.env.VITE_MARK_SETTLEMENT_URL,
        { vendorId, date },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      alert("✅ Settlement marked as paid");
      fetchSettlements();
    } catch (err) {
      console.log("Update error:", err.message);
    }
  };

  const sortedDates = Object.keys(data).sort(
    (a, b) => new Date(b) - new Date(a)
  );

  return (
    <div className="settlement-container">
      <h2 className="title">💳 Vendor Settlements</h2>

      {loading && <p className="loading">Loading...</p>}

      {!loading && sortedDates.length === 0 && (
        <p className="empty">No settlements found</p>
      )}

      {!loading &&
        sortedDates.map((date) => {
          const vendors = data[date];

          return (
            <div key={date} className="date-section">
              <h3 className="date-title">📅 {date}</h3>

              {Object.keys(vendors).map((vendorId) => {
                const v = vendors[vendorId];

                return (
                  <div key={vendorId} className="vendor-card">

                    {/* HEADER */}
                    <div className="vendor-header">
                      <h4>{v.vendor?.shopName}</h4>

                      <span className={`status ${v.settlementStatus}`}>
                        {v.settlementStatus === "paid"
                          ? "Paid"
                          : "Pending"}
                      </span>
                    </div>

                    {/* SUMMARY */}
                    <div className="vendor-stats">
                      <div>
                        <p>Total Orders</p>
                        <h4>{v.totalOrders}</h4>
                      </div>

                      <div>
                        <p>Vendor Payout</p>
                        <h4>₹ {Math.round(v.totalVendorAmount)}</h4>
                      </div>

                      <div>
                        <p>Your Commission</p>
                        <h4>₹ {Math.round(v.totalCommission)}</h4>
                      </div>
                    </div>

                    {/* ORDERS */}
                    <div className="orders-list">
                      {v.orders.map((order) => (
                        <div key={order._id} className="order-box">

                          <p className="order-id">
                            Order ID: <span>{order._id}</span>
                          </p>

                          {order.items.map((item, i) => (
                            <div key={i} className="item-row">
                              <span>{item.productId?.name}</span>
                            </div>
                          ))}

                          <div className="amount-breakdown">
                            <p>Items Total: ₹ {Math.round(order.itemsTotal)}</p>
                            <p>Commission (8%): ₹ {Math.round(order.commission)}</p>
                            <p className="vendor-amount">
                              Vendor Payout: ₹ {Math.round(order.vendorAmount)}
                            </p>
                          </div>

                        </div>
                      ))}
                    </div>

                    {/* BUTTON */}
                    {v.settlementStatus === "pending" && (
                      <button
                        className="pay-btn"
                        onClick={() => markAsPaid(vendorId, date)}
                      >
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