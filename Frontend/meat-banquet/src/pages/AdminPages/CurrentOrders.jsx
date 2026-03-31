import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./CurrentOrders.css";

function CurrentOrders() {
  const [groupedOrders, setGroupedOrders] = useState({});

  // ✅ FETCH ORDERS
  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem("adminToken");

      const res = await Axios.get(
        import.meta.env.VITE_ADMIN_CURRENT_ORDERS_URL,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const grouped = groupOrdersByDate(res.data.orders);
      setGroupedOrders(grouped);
    } catch (err) {
      console.log(err.message);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // ✅ UPDATE STATUS (NO DISAPPEAR)
  const updateStatus = async (id, status) => {
    try {
      const token = localStorage.getItem("adminToken");

      await Axios.patch(
        `${import.meta.env.VITE_ADMIN_UPDATE_ORDER_STATUS_URL}/${id}`,
        { status },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // 🔥 UPDATE UI INSTANTLY
      setGroupedOrders((prev) => {
        const updated = {};

        for (let date in prev) {
          const updatedOrders = prev[date].orders.map((order) =>
            order._id === id ? { ...order, status } : order
          );

          const stats = {
            placed: 0,
            preparing: 0,
            "out for delivery": 0,
            delivered: 0,
            cancelled: 0,
          };

          updatedOrders.forEach((o) => {
            stats[o.status]++;
          });

          updated[date] = {
            orders: updatedOrders,
            stats,
          };
        }

        return updated;
      });
    } catch (err) {
      console.log(err.message);
    }
  };

  // ✅ GROUP BY DATE
  const groupOrdersByDate = (orders) => {
    return orders.reduce((acc, order) => {
      const date = new Date(order.createdAt).toLocaleDateString();

      if (!acc[date]) {
        acc[date] = {
          orders: [],
          stats: {
            placed: 0,
            preparing: 0,
            "out for delivery": 0,
            delivered: 0,
            cancelled: 0,
          },
        };
      }

      acc[date].orders.push(order);
      acc[date].stats[order.status]++;

      return acc;
    }, {});
  };

  return (
    <div className="orders-container">
      <h2>📦 Current Orders</h2>

      {Object.keys(groupedOrders).length === 0 && (
        <p className="empty">No active orders</p>
      )}

      {Object.keys(groupedOrders).map((date) => {
        const data = groupedOrders[date];

        return (
          <div key={date} className="date-section">
            {/* DATE HEADER */}
            <div className="date-header">
              <h3>{date}</h3>

              <div className="stats">
                <span>Placed: {data.stats.placed}</span>
                <span>Preparing: {data.stats.preparing}</span>
                <span>Out: {data.stats["out for delivery"]}</span>
                <span>Delivered: {data.stats.delivered}</span>
                <span>Cancelled: {data.stats.cancelled}</span>
              </div>
            </div>

            {/* ORDERS */}
            {data.orders.map((order) => (
              <div key={order._id} className="order-card">
                <h4>Order ID: {order._id}</h4>

                {/* STATUS */}
                <p>
                  <b>Status:</b>{" "}
                  <span
                    className={`status ${order.status.replace(/\s/g, "")}`}
                  >
                    {order.status}
                  </span>
                </p>

                <p><b>Customer:</b> {order.userId?.name}</p>
                <p><b>Phone:</b> {order.deliveryAddress?.phoneNumber}</p>

                <p>
                  <b>Address:</b>{" "}
                  {order.deliveryAddress?.street},{" "}
                  {order.deliveryAddress?.area},{" "}
                  {order.deliveryAddress?.city}
                </p>

                <hr />

                <p><b>Vendor:</b> {order.vendorId?.shopName}</p>
                <p><b>Owner:</b> {order.vendorId?.name}</p>
                <p><b>Vendor Phone:</b> {order.vendorId?.phoneNumber}</p>

                <p>
                  <b>Shop Address:</b>{" "}
                  {order.vendorId?.shopAddress?.area}
                </p>

                <hr />

                {order.items.map((item, i) => (
                  <p key={i}>
                    {item.productId?.name} × {item.quantity} kg
                  </p>
                ))}

                <hr />

                <p>Items Total: ₹{order.itemsTotal}</p>
                <p>Delivery Charges: ₹{order.deliveryCharges}</p>
                <p>Packaging Charges: ₹{order.packagingCharge}</p>

                <h3>Total: ₹{order.totalAmount}</h3>

                {/* ACTION BUTTONS */}
                <div className="btns">
                  {order.status === "placed" && (
                    <button
                      className="btn warning"
                      onClick={() => updateStatus(order._id, "preparing")}
                    >
                      Accept
                    </button>
                  )}

                  {order.status === "preparing" && (
                    <button
                      className="btn info"
                      onClick={() =>
                        updateStatus(order._id, "out for delivery")
                      }
                    >
                      Out for Delivery
                    </button>
                  )}

                  {order.status === "out for delivery" && (
                    <button
                      className="btn success"
                      onClick={() => updateStatus(order._id, "delivered")}
                    >
                      Delivered
                    </button>
                  )}

                  {order.status !== "delivered" &&
                    order.status !== "cancelled" && (
                      <button
                        className="btn danger"
                        onClick={() => updateStatus(order._id, "cancelled")}
                      >
                        Cancel
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default CurrentOrders;