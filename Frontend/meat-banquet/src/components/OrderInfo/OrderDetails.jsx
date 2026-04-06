import React, { useState, useEffect } from 'react'
import Axios from 'axios'
import './OrderDetails.css'

function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ")
}

// Builds the quantity/pack label shown per order item
function getItemLabel(item) {
  const weightType = item.weightType || item.productId?.weightType || 'variable'

  if (weightType === 'fixed') {
    // Use snapshot fixedWeight stored on the order item itself first,
    // fall back to populated product fixedWeight
    const fw = item.fixedWeight || item.productId?.fixedWeight
    const label = fixedWeightLabel(fw)
    return label ? `1 pack (${label})` : '1 pack'
  }

  // Variable
  return `${item.quantity} kg`
}

function OrderDetails() {
  const [orders, setOrders] = useState([])

  const getOrderDetails = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await Axios.get(
        import.meta.env.VITE_Order_Details_Url,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setOrders(response.data.myorders)
    } catch (error) {
      console.log(error.response?.data?.message)
    }
  }

  useEffect(() => {
    getOrderDetails()
  }, [])

  const getStatusClass = (status) => {
    switch (status) {
      case "placed":           return "status placed"
      case "preparing":        return "status preparing"
      case "out for delivery": return "status out"
      case "delivered":        return "status delivered"
      case "cancelled":        return "status cancelled"
      default:                 return "status"
    }
  }

  return (
    <>
      <h1 className="orders-title">Your Orders</h1>

      {orders.length > 0 ? (
        orders.map(order => (
          <div className="order-card" key={order._id}>

            <p><strong>Order Id:</strong> {order._id}</p>
            <p><strong>Vendor:</strong> {order.vendorId?.shopName}</p>

            <p>
              <strong>Items:</strong>{" "}
              {order.items.map((item, index) => (
                <span key={item._id || index}>
                  {item.productId?.name} ({getItemLabel(item)}) — ₹{item.price}
                  {index !== order.items.length - 1 && ", "}
                </span>
              ))}
            </p>

            <p><strong>Total Amount:</strong> ₹{order.totalAmount}</p>

            <p>
              <strong>Delivery Address:</strong>{" "}
              {[
                order.deliveryAddress?.street,
                order.deliveryAddress?.area,
                order.deliveryAddress?.city,
                order.deliveryAddress?.pincode
              ].filter(Boolean).join(", ")}
            </p>

            <p className={getStatusClass(order.status)}>
              Status: {order.status}
            </p>

            <p>
              <strong>Date:</strong>{" "}
              {new Date(order.createdAt).toLocaleString('en-GB')}
            </p>

          </div>
        ))
      ) : (
        <p className="no-orders">No Orders Yet</p>
      )}
    </>
  )
}

export default OrderDetails
