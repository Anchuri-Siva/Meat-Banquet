import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./AllOrders.css";

function AllOrders() {

  const [groupedOrders, setGroupedOrders] = useState({});

  // GROUP ORDERS BY DATE
  const groupOrdersByDate = (orders) => {

    return orders.reduce((acc, order) => {

      const date = new Date(order.createdAt).toLocaleDateString();

      if (!acc[date]) {

        acc[date] = {
          orders: [],
          stats: {
            total: 0,
            delivered: 0,
            cancelled: 0
          }
        };

      }

      acc[date].orders.push(order);

      acc[date].stats.total++;

      if (order.status === "delivered") {
        acc[date].stats.delivered++;
      }

      if (order.status === "cancelled") {
        acc[date].stats.cancelled++;
      }

      return acc;

    }, {});

  };


  // FETCH HISTORY ORDERS
  const fetchOrders = async () => {

    try {

      const token = localStorage.getItem("adminToken");

      const res = await Axios.get(
        import.meta.env.VITE_ADMIN_HISTORY_ORDERS_URL,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const grouped = groupOrdersByDate(res.data.orders);

      setGroupedOrders(grouped);

    } catch (err) {

      console.log("Fetch error:", err.message);

    }

  };


  useEffect(() => {

    fetchOrders();

  }, []);


  return (

    <div className="orders-container">

      <h2>📦 Orders History</h2>

      {Object.keys(groupedOrders).length === 0 && (

        <p className="empty">No completed orders found</p>

      )}


      {Object.keys(groupedOrders).map((date) => {

        const data = groupedOrders[date];

        return (

          <div key={date} className="date-section">

            {/* HEADER */}
            <div className="date-header">

              <h3>{date}</h3>

              <div className="stats">

                <span>Total: {data.stats.total}</span>

                <span>Delivered: {data.stats.delivered}</span>

                <span>Cancelled: {data.stats.cancelled}</span>

              </div>

            </div>


            {/* ORDER CARD */}
            {data.orders.map((order) => (

              <div key={order._id} className="order-card">

                <h4>Order ID: {order._id}</h4>

                <p>
                  <b>Status:</b>
                  <span
                    className={`status ${order.status.replace(/\s/g, "")}`}
                  >
                    {order.status}
                  </span>
                </p>


                {/* CUSTOMER */}
                <p><b>Customer:</b> {order.userId?.name}</p>

                <hr />


                {/* VENDOR */}
                <p><b>Vendor:</b> {order.vendorId?.shopName}</p>
                <p><b>Owner:</b> {order.vendorId?.name}</p>

                <hr />


                {/* ITEMS */}
                {order.items.map((item, i) => (

                  <p key={i}>
                    {item.productId?.name} × {item.quantity} kg
                  </p>

                ))}

                <hr />


                {/* PRICING */}
                <p>Items Total: ₹{order.itemsTotal}</p>
                <p>Delivery Charges: ₹{order.deliveryCharges}</p>
                <p>Packaging Charges: ₹{order.packagingCharge}</p>

                <h3>Total: ₹{order.totalAmount}</h3>

              </div>

            ))}

          </div>

        );

      })}

    </div>

  );

}

export default AllOrders;