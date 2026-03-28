import React, { useEffect, useState } from 'react'
import axios from 'axios'
import './CurrnetOrdersPage.css'

function CurrentOrdersPage() {
  const [orders, setOrders] = useState([])
  const [prevOrders, setPrevOrders] = useState([])
  useEffect(() => {
    fetchOrders()

    const interval = setInterval(fetchOrders, 10000) // every 10 sec

    return () => clearInterval(interval)
  }, [prevOrders])

  const fetchOrders = async () => {
    try {
      const res = await axios.get(import.meta.env.VITE_VENDOR_ORDERS_URL, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('vendorToken')}`
        }
      })

      const newOrders = res.data.orders || []

      // 🔔 Detect new order
      if (newOrders.length > prevOrders.length){
        alert("🔔 New Order Received!")
      }

      setPrevOrders(newOrders)
      setOrders(newOrders)

    } catch (err) {
      console.error(err)
    }
}

  const updateStatus = async (id, status) => {
    try {
      await axios.put(
        `${import.meta.env.VITE_ORDERS_STATUS_UPDATE_URL}/${id}/status`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('vendorToken')}`
          }
        }
      )
      fetchOrders()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="orders-container">
      <h2 className="title">Current Orders</h2>

      {orders.length === 0 && <p>No active orders</p>}

      {orders.map(order => (
        <div className="order-card" key={order._id}>

          {/* Order ID */}
          <p className="order-id">Order ID: {order._id}</p>

          {/* Items */}
          <div className="items">
            {order.items.map((item, index) => (
              <div key={index} className="item">
                <p className="product-name">{item.productId?.name}</p>
                <p>Qty: {item.quantity} kg</p>
                
              </div>
            ))}
          </div>
          <p className="order-total">
                    Items Total: ₹{
                      order.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
                    }
                  </p>

          {/* Time */}
          <p className="time">
            {new Date(order.createdAt).toLocaleString()}
          </p>

          {/* Status */}
          <p className={`status ${order.status}`}>
            {order.status}
          </p>

          {/* Actions */}
          <div className="actions">
            {order.status === 'placed' && (
              <button
                className="btn preparing"
                onClick={() => updateStatus(order._id, 'preparing')}
              >
                Accept Order
              </button>
            )}

            {order.status === 'preparing' && (
              <button
                className="btn delivery"
                onClick={() => updateStatus(order._id, 'out for delivery')}
              >
                Send to Delivery
              </button>
            )}
          </div>

        </div>
      ))}
    </div>
  )
}

export default CurrentOrdersPage