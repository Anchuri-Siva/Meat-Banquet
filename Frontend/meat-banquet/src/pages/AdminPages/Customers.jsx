import { useEffect, useState } from "react"
import "./Customers.css"
import Axios from "axios"

function Customers() {

  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [orders, setOrders] = useState([])
  const [selectedOrder, setSelectedOrder] = useState(null)

  const [email, setEmail] = useState("") // ✅ SEARCH
  const [showEdit, setShowEdit] = useState(false)
  const [editData, setEditData] = useState({ name: "", phoneNumber: "" })
  

  const token = localStorage.getItem("adminToken")

  // 🔥 LOAD USERS
  const loadUsers = async () => {
    const res = await Axios.get(
      `${import.meta.env.VITE_ADMIN_URL}/users`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    setUsers(res.data.data)
  }

  useEffect(() => {
    loadUsers()
  }, [])

  // 🔍 SEARCH USER
  const searchUser = async () => {
    try {
      const res = await Axios.get(
        `${import.meta.env.VITE_ADMIN_URL}/user/search?email=${email}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setSelectedUser(res.data.data)
      fetchOrders(res.data.data._id)

    } catch {
      alert("User not found")
    }
  }

  // 📦 FETCH ORDERS
  const fetchOrders = async (id) => {
    const res = await Axios.get(
      `${import.meta.env.VITE_ADMIN_URL}/user/${id}/orders`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    setOrders(res.data.data)
  }

  // 🔍 FETCH ORDER DETAILS
  const fetchOrderDetails = async (orderId) => {
    const res = await Axios.get(
      `${import.meta.env.VITE_ADMIN_URL}/order/${orderId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    setSelectedOrder(res.data.data)
  }

  // 🔴 BLOCK
  const blockUser = async (user) => {
    await Axios.patch(
      `${import.meta.env.VITE_ADMIN_URL}/user/block/${user._id}`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    )
    updateUser(user._id, { isBlocked: true })
  }

  // 🟢 UNBLOCK
  const unblockUser = async (user) => {
    await Axios.patch(
      `${import.meta.env.VITE_ADMIN_URL}/user/unblock/${user._id}`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    )
    updateUser(user._id, { isBlocked: false })
  }

  const updateUser = (id, updates) => {
    setUsers(prev => prev.map(u => u._id === id ? { ...u, ...updates } : u))
    if (selectedUser?._id === id) {
      setSelectedUser(prev => ({ ...prev, ...updates }))
    }
  }

  // ✏️ EDIT
  const openEdit = (user) => {
    setSelectedUser(user)
    setEditData({
      name: user.name,
      phoneNumber: user.phoneNumber || ""
    })
    setShowEdit(true)
  }

  const saveEdit = async () => {
    const res = await Axios.put(
      `${import.meta.env.VITE_ADMIN_URL}/user/${selectedUser._id}`,
      editData,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    updateUser(selectedUser._id, res.data.data)
    setShowEdit(false)
  }

  return (
    <div className="customer-page">

      <h2 className="customer-title">Customers</h2>

      {/* 🔍 SEARCH BAR */}
      <div className="search-bar">
        <input
          placeholder="Search by email..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button onClick={searchUser}>Search</button>
      </div>

      {/* USERS */}
      <div className="customer-grid">
        {users.map(user => (
          <div
            key={user._id}
            className="customer-card"
            onClick={() => {
              setSelectedUser(user)
              fetchOrders(user._id)
            }}
          >
            <h4>{user.name}</h4>
            <p>{user.email}</p>
            <span className={user.isBlocked ? "status-blocked" : "status-active"}>
              {user.isBlocked ? "Blocked" : "Active"}
            </span>
          </div>
        ))}
      </div>

      {/* USER DETAILS */}
      {selectedUser && (
        <div className="customer-details">

          <div className="customer-header">
            <h3>{selectedUser.name}</h3>

            <div>
              {!selectedUser.isBlocked ? (
                <button className="customer-btn block" onClick={() => blockUser(selectedUser)}>Block</button>
              ) : (
                <button className="customer-btn unblock" onClick={() => unblockUser(selectedUser)}>Unblock</button>
              )}

              <button className="customer-btn edit" onClick={() => openEdit(selectedUser)}>Edit</button>
            </div>
          </div>

          <p>{selectedUser.email}</p>

          <h4>Orders</h4>

          <div className="order-list">
            {orders.map(o => (
              <div
                key={o._id}
                className="order-item"
                onClick={() => fetchOrderDetails(o._id)}
              >
                <p>{o.status}</p>
                <p>₹{o.totalAmount}</p>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* ORDER MODAL */}
      {selectedOrder && (
        <div className="modal">
          <div className="modal-box large">

            <h3>Order Details</h3>

            <p><b>Status:</b> {selectedOrder.status}</p>
            <p><b>OrderId:</b> {selectedOrder._id}</p>
            <p><b>Total:</b> ₹{selectedOrder.totalAmount}</p>

            <h4>Items</h4>
            {selectedOrder.items?.map((i, idx) => (
              <p key={idx}>{i.productId?.name} x {i.quantity} kg</p>
            ))}

            <h4>Address</h4>
            <p>{selectedOrder.deliveryAddress?.street}</p>
            <p>{selectedOrder.deliveryAddress?.area}</p>
            <p>{selectedOrder.deliveryAddress?.city}</p>

            <h4>Vendor</h4>
            <p>{selectedOrder.vendorId?.name}</p>
            <h4>VendorId</h4>
            <p>{selectedOrder.vendorId?._id}</p>

            <button onClick={() => setSelectedOrder(null)}>Close</button>

          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {/* EDIT MODAL */}
      {showEdit && (
        <div className="modal">
          <div className="modal-box">

            <h3>Edit User</h3>

            <input
              value={editData.name}
              onChange={(e) =>
                setEditData({ ...editData, name: e.target.value })
              }
            />

            <input
              value={editData.phoneNumber}
              onChange={(e) =>
                setEditData({ ...editData, phoneNumber: e.target.value })
              }
            />

            <div className="modal-actions">
              <button onClick={saveEdit}>Save</button>
              <button onClick={() => setShowEdit(false)}>Close</button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}

export default Customers