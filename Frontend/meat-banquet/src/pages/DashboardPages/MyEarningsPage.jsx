import React, { useEffect, useState } from "react";
import axios from "axios";
import "./MyEarningsPage.css";

function MyEarningsPage() {
  const [earnings, setEarnings] = useState({});
  const [loading, setLoading] = useState(true);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN").format(amount);

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const getItemLabel = (item) => {
    const product = item.productId || {};
    const qty = item.quantity;

    if (product.weightType === "variable") {
      return `${qty} ${product.unit || "kg"}`;
    }

    if (product.weightType === "fixed") {
      const fw = product.fixedWeight || {};

      if (fw.pieces && fw.minWeight && fw.maxWeight) {
        return `${qty} × ${fw.pieces} pcs (${fw.minWeight}-${fw.maxWeight}g)`;
      }

      if (fw.pieces) return `${qty} × Pack of ${fw.pieces}`;
      if (fw.minWeight && fw.maxWeight)
        return `${qty} × (${fw.minWeight}-${fw.maxWeight}g)`;

      return `${qty} pack`;
    }

    return `${qty}`;
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  const fetchEarnings = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        import.meta.env.VITE_VENDOR_EARNINGS_URL,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("vendorToken")}`,
          },
        }
      );

      setEarnings(res.data.earnings || {});
    } catch (err) {
      console.error("Earnings fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const sortedDates = Object.keys(earnings).sort(
    (a, b) => new Date(b) - new Date(a)
  );

  return (
    <div className="earnings-container">
      <h2 className="earnings-title">My Earnings</h2>

      {loading && <p className="no-data">Loading...</p>}

      {!loading && sortedDates.length === 0 && (
        <p className="no-data">No earnings yet</p>
      )}

      {!loading &&
        sortedDates.map((date) => {
          const day = earnings[date];

          return (
            <div key={date} className="earning-card">
              <div className="earning-header">
                <h3>{formatDate(date)}</h3>

                <span
                  className={`settlement-badge ${
                    day.settlementStatus === "paid" ? "paid" : "pending"
                  }`}
                >
                  {day.settlementStatus === "paid"
                    ? "Settled"
                    : "Pending"}
                </span>
              </div>

              <div className="earning-stats">
                <div>
                  <p>Total Orders</p>
                  <h4>{day.totalOrders}</h4>
                </div>

                <div>
                  <p>Total Earnings</p>
                  <h4>₹ {formatCurrency(day.totalAmount)}</h4>
                </div>
              </div>

              <div className="order-list">
                {day.orders.map((order) => (
                  <div key={order._id} className="order-box">
                    <p className="order-id">
                      Order: <span>{order._id}</span>
                    </p>

                    {order.items.map((item, i) => (
                      <div key={i} className="item-row">
                        <span className="item-name">
                          {item.productId?.name || "Product"}
                        </span>

                        <span>{getItemLabel(item)}</span>
                      </div>
                    ))}

                    <p className="order-amount">
                      ₹{" "}
                      {formatCurrency(
                        order.items.reduce(
                          (sum, item) =>
                            sum + item.price * item.quantity,
                          0
                        )
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
    </div>
  );
}

export default MyEarningsPage;