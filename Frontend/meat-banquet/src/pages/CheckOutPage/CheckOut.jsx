import React, { useState, useEffect, useRef } from 'react'
import { useCart } from '../../context/CartContext'
import './CheckOut.css'
import { useNavigate, useLocation } from 'react-router-dom'
import Axios from 'axios'

function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ")
}

function CheckOut() {
  const navigate = useNavigate()
  const location = useLocation()
  const { cart: contextCart, totalAmount: contextTotal, clearCart } = useCart()

  // ── BUY NOW vs CART flow ─────────────────────────────────
  // When the user clicks "Buy Now" on the dedicated page, we
  // receive a buyNowCart via navigation state.  In that case we
  // render ONLY that single item instead of the full cart.
  const isBuyNow   = location.state?.from === 'buyNow'
  const buyNowCart = location.state?.buyNowCart ?? []

  const cart        = isBuyNow ? buyNowCart : contextCart
  const totalAmount = isBuyNow
    ? buyNowCart.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : contextTotal

  const [address, setAddress] = useState(() => {
    const saved = localStorage.getItem("checkoutAddress")
    return saved ? JSON.parse(saved) : {
      phoneNumber: "", street: "", area: "", city: "", pincode: ""
    }
  })

  const [profileAddress, setProfileAddress] = useState(null)

  useEffect(() => {
    localStorage.setItem("checkoutAddress", JSON.stringify(address))
  }, [address])

  useEffect(() => {
    const fetchProfileAddress = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) return
        const response = await Axios.get(import.meta.env.VITE_User_Info_Url, {
          headers: { Authorization: `Bearer ${token}` }
        })
        setProfileAddress({
          phoneNumber: response.data.phoneNumber || "",
          street: response.data.address?.street || "",
          area: response.data.address?.area || "",
          city: response.data.address?.city || "",
          pincode: response.data.address?.pincode || ""
        })
      } catch (error) {
        console.log("PROFILE FETCH ERROR:", error.response?.data || error.message)
      }
    }
    fetchProfileAddress()
  }, [])

  const handleChange = (e) => setAddress({ ...address, [e.target.name]: e.target.value })

  // Packaging charge
 const packagingCharge = cart.reduce((total, item) => {

    if (item.weightType === 'fixed') {
      return total + 10
    }

    // variable products
    return total + (item.quantity * 10)

  }, 0)

  const deliveryCharge = 20
  const finalAmount = totalAmount + packagingCharge + deliveryCharge

  const canPlaceOrder =
    address.phoneNumber?.length === 10 &&
    address.area !== "" &&
    cart.length > 0 &&
    cart[0].vendorId

  const handlePlaceOrder = () => {
    const token = localStorage.getItem("token")
    if (!token) {
      alert("Please login to place order.")
      navigate('/login', { state: { redirectTo: "/checkout" } })
      return
    }
    createOrder()
  }


  
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const isPlacingRef = useRef(false)

  const createOrder = async () => {
    if (isPlacingRef.current) return
    isPlacingRef.current = true
    setIsPlacingOrder(true)

    try {
      const token = localStorage.getItem("token")
      const requestId = Date.now() + "-" + Math.random().toString(36).substring(2, 9)

      const orderData = {
        requestId,
        vendorId: cart[0]?.vendorId,
        deliveryAddress: address,
        packagingCharge,
        items: cart.map(item => ({
          productId: item.productId,
          price: item.price,
          quantity: item.quantity,
          weightType: item.weightType || 'variable'
        }))
      }

      const response = await Axios.post(
        import.meta.env.VITE_Place_Order_Url,
        orderData,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      localStorage.setItem("lastUsedAddress", JSON.stringify(address))
      if (!isBuyNow) clearCart()
      alert(response.data.message)
      navigate("/profile", { replace: true })

    } catch (error) {
      alert(error.response?.data?.message || "Order failed. Try again.")
      isPlacingRef.current = false
      setIsPlacingOrder(false)
    }
  }
  return (
    <>
      <div className="co-page">

        {/* ── ORDER SUMMARY ── */}
        <section className="co-card">
          <div className="co-card-header">
            <span className="co-card-icon">🛒</span>
            <h2>Order Summary</h2>
          </div>

          {cart.map((item, idx) => {
            const isFixed = item.weightType === 'fixed'
            const weightInfo = isFixed ? fixedWeightLabel(item.fixedWeight) : null

            return (
              <div key={item.productId} className="co-item-block">
                {idx > 0 && <div className="co-item-divider" />}

                <div className="co-row">
                  <span className="co-row-label">Product</span>
                  <span className="co-row-value co-row-value--bold">{item.name}</span>
                </div>

                <div className="co-row">
                  <span className="co-row-label">Vendor</span>
                  <span className="co-row-value">
                    {item.vendorShopName || <span className="co-warn">No vendor selected</span>}
                  </span>
                </div>

                {isFixed ? (
                  <>
                    {weightInfo && (
                      <div className="co-row">
                        <span className="co-row-label">Pack Info</span>
                        <span className="co-row-value">{weightInfo}</span>
                      </div>
                    )}
                    <div className="co-row">
                      <span className="co-row-label">Type</span>
                      <span className="co-row-value">Fixed Pack (Qty: 1)</span>
                    </div>
                    <div className="co-row">
                      <span className="co-row-label">Price</span>
                      <span className="co-row-value">₹{item.price}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="co-row">
                      <span className="co-row-label">Quantity</span>
                      <span className="co-row-value">{item.quantity} kg</span>
                    </div>
                    <div className="co-row">
                      <span className="co-row-label">Rate</span>
                      <span className="co-row-value">₹{item.price}/kg</span>
                    </div>
                  </>
                )}

                <div className="co-row co-row--subtotal">
                  <span className="co-row-label">Subtotal</span>
                  <span className="co-row-value co-row-value--accent">₹{item.price * item.quantity}</span>
                </div>
              </div>
            )
          })}
        </section>

        {/* ── ADDRESS OPTIONS ── */}
        <div className="co-addr-chips">
          <button className="co-chip" onClick={() => {
            if (profileAddress) setAddress(prev => ({ ...prev, ...profileAddress }))
            else alert("No saved profile address found")
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            Profile Address
          </button>
          <button className="co-chip" onClick={() => {
            const saved = localStorage.getItem("lastUsedAddress")
            if (saved) setAddress(JSON.parse(saved))
            else alert("No previous address found")
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>
            Last Used
          </button>
          <button className="co-chip" onClick={() => setAddress({ phoneNumber: "", street: "", area: "", city: "", pincode: "" })}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Address
          </button>
        </div>

        {/* ── DELIVERY ADDRESS ── */}
        <section className="co-card">
          <div className="co-card-header">
            <span className="co-card-icon">📍</span>
            <h2>Delivery Address</h2>
          </div>
          <div className="co-form">
            <div className="co-field">
              <label>Phone Number <span className="co-required">*</span></label>
              <input
                type="tel"
                name="phoneNumber"
                placeholder="10-digit mobile number"
                value={address.phoneNumber || ""}
                onChange={(e) => {
                  const n = e.target.value.replace(/\D/g, "")
                  setAddress({ ...address, phoneNumber: n })
                }}
                maxLength={10}
              />
            </div>
            <div className="co-field">
              <label>Street</label>
              <input type="text" name="street" placeholder="House no., Street name" value={address.street || ""} onChange={handleChange} />
            </div>
            <div className="co-field">
              <label>Area <span className="co-required">*</span></label>
              <input type="text" name="area" placeholder="Colony / Area / Locality" value={address.area || ""} onChange={handleChange} />
            </div>
            <div className="co-field-row">
              <div className="co-field">
                <label>City</label>
                <input type="text" name="city" placeholder="City" value={address.city || ""} onChange={handleChange} />
              </div>
              <div className="co-field">
                <label>Pincode</label>
                <input type="text" name="pincode" placeholder="Pincode" value={address.pincode || ""} onChange={handleChange} />
              </div>
            </div>
          </div>
        </section>

        {/* ── BILL SUMMARY ── */}
        <section className="co-card">
          <div className="co-card-header">
            <span className="co-card-icon">🧾</span>
            <h2>Bill Summary</h2>
          </div>
          <div className="co-item-block">
            <div className="co-row">
              <span className="co-row-label">Item Total</span>
              <span className="co-row-value">₹{totalAmount}</span>
            </div>
            <div className="co-row">
              <span className="co-row-label">Packaging Charges</span>
              <span className="co-row-value">₹{packagingCharge}</span>
            </div>
            <div className="co-row">
              <span className="co-row-label">Delivery Charges</span>
              <span className="co-row-value">₹{deliveryCharge}</span>
            </div>
            <div className="co-bill-dashed" />
            <div className="co-row co-row--total">
              <span>Total To Pay</span>
              <span className="co-row-value--accent">₹{finalAmount}</span>
            </div>
          </div>
        </section>

        {/* ── CANCELLATION POLICY ── */}
        <section className="co-card co-card--muted">
          <div className="co-card-header">
            <span className="co-card-icon">ℹ️</span>
            <h3>Cancellation Policy</h3>
          </div>
          <p className="co-policy-text">
            Cancellation rules depend on the vendor. Please verify your order before confirming.
            Payment should be made only after checking your order at delivery.
          </p>
        </section>

        {/* ── PLACE ORDER ── */}
        <div className="co-footer">
          <div className="co-footer-summary">
            <span className="co-footer-label">Total</span>
            <span className="co-footer-amount">₹{finalAmount}</span>
          </div>
          <button
            className="co-place-btn"
            disabled={!canPlaceOrder || isPlacingOrder}
            onClick={handlePlaceOrder}
          >
            {isPlacingOrder ? "Placing Order..." :
            !canPlaceOrder ? "Fill required fields" :
            "Place Order →"}
          </button>
        </div>

      </div>
    </>
  )
}

export default CheckOut
