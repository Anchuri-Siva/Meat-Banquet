import React, { useState, useEffect, useRef } from 'react'
import { useCart } from '../../context/CartContext'
import './CheckOut.css'
import { useNavigate, useLocation, Link } from 'react-router-dom'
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

const EMPTY_ADDRESS = { phoneNumber: "", street: "", area: "", city: "", pincode: "" }

function CheckOut() {
  const navigate = useNavigate()
  const location = useLocation()
  const { cart: contextCart, totalAmount: contextTotal, clearCart } = useCart()

  const isBuyNow   = location.state?.from === 'buyNow'
  const buyNowCart = location.state?.buyNowCart ?? []

  const cart        = isBuyNow ? buyNowCart : contextCart
  const totalAmount = isBuyNow
    ? buyNowCart.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : contextTotal

  const [address, setAddress] = useState(() => {
    const saved = localStorage.getItem("checkoutAddress")
    return saved ? JSON.parse(saved) : EMPTY_ADDRESS
  })
  const [profileAddress, setProfileAddress] = useState(null)
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const isPlacingRef = useRef(false)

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

  const packagingCharge = cart.reduce((total, item) => {
    if (item.weightType === 'fixed') return total + 10
    return total + (item.quantity * 10)
  }, 0)

  const deliveryCharge = 20
  const finalAmount = totalAmount + packagingCharge + deliveryCharge

  const phoneOk = address.phoneNumber?.length === 10
  const areaOk = address.area !== ""
  const canPlaceOrder = phoneOk && areaOk && cart.length > 0 && cart[0]?.vendorId

  const vendorName = cart[0]?.vendorShopName

  // Optional: set VITE_SUPPORT_WHATSAPP=91XXXXXXXXXX (country code + number, digits only)
  const supportWhatsapp = import.meta.env.VITE_SUPPORT_WHATSAPP
  const waLink = supportWhatsapp
    ? `https://wa.me/${supportWhatsapp}?text=${encodeURIComponent(
        "Hello, I have placed an order on Meat Banquet. Sharing my current location to help with delivery."
      )}`
    : null

  const handlePlaceOrder = () => {
    const token = localStorage.getItem("token")
    if (!token) {
      alert("Please login to place order.")
      navigate('/login', { state: { redirectTo: "/checkout" } })
      return
    }
    createOrder()
  }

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

  // Empty state (skipped while an order is being placed, since clearCart empties the cart)
  if (cart.length === 0 && !isPlacingOrder) {
    return (
      <div className="ck-page">
        <div className="ck-empty">
          <div className="ck-empty-icon">🛒</div>
          <h2>Nothing to check out</h2>
          <p>Your cart is empty. Add some items and come back.</p>
          <Link to="/" className="ck-empty-btn">Browse products</Link>
        </div>
      </div>
    )
  }

  const buttonLabel = isPlacingOrder
    ? "Placing order…"
    : !cart[0]?.vendorId
    ? "Choose a vendor first"
    : !phoneOk
    ? "Enter a 10-digit phone number"
    : !areaOk
    ? "Enter your area"
    : "Place Order →"

  return (
    <div className="ck-page">

      {/* ── HEADER ── */}
      <div className="ck-header">
        <button className="ck-back" onClick={() => navigate(-1)} aria-label="Go back">←</button>
        <div>
          <h1 className="ck-title">Checkout</h1>
          {vendorName && <p className="ck-subtitle">Ordering from <strong>{vendorName}</strong></p>}
        </div>
      </div>

      {/* ── ORDER SUMMARY ── */}
      <section className="ck-card">
        <div className="ck-card-head">
          <span className="ck-card-icon">🛒</span>
          <h2>Your order</h2>
          <span className="ck-card-count">{cart.length} item{cart.length > 1 ? "s" : ""}</span>
        </div>

        <div className="ck-items">
          {cart.map((item) => {
            const isFixed = item.weightType === 'fixed'
            const weightInfo = isFixed ? fixedWeightLabel(item.fixedWeight) : null

            return (
              <div key={item.productId} className="ck-item">
                {item.image && <img src={item.image} alt={item.name} className="ck-item-img" />}

                <div className="ck-item-body">
                  <p className="ck-item-name">{item.name}</p>
                  <p className="ck-item-meta">
                    {isFixed
                      ? `1 pack${weightInfo ? ` · ${weightInfo}` : ""}`
                      : `${item.quantity} kg × ₹${item.price}`}
                  </p>
                  {!item.vendorShopName && <p className="ck-item-warn">No vendor selected</p>}
                </div>

                <span className="ck-item-price">₹{item.price * item.quantity}</span>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── DELIVERY ADDRESS ── */}
      <section className="ck-card">
        <div className="ck-card-head">
          <span className="ck-card-icon">📍</span>
          <h2>Delivery address</h2>
        </div>

        <div className="ck-chips">
          <button
            type="button"
            className="ck-chip"
            onClick={() => {
              if (profileAddress) setAddress(prev => ({ ...prev, ...profileAddress }))
              else alert("No saved profile address found")
            }}
          >
            👤 Profile address
          </button>
          <button
            type="button"
            className="ck-chip"
            onClick={() => {
              const saved = localStorage.getItem("lastUsedAddress")
              if (saved) setAddress(JSON.parse(saved))
              else alert("No previous address found")
            }}
          >
            🕘 Last used
          </button>
          <button type="button" className="ck-chip" onClick={() => setAddress(EMPTY_ADDRESS)}>
            ＋ New
          </button>
        </div>

        <div className="ck-form">
          <div className="ck-field">
            <label>Phone number <span className="ck-req">*</span></label>
            <input
              type="tel"
              inputMode="numeric"
              name="phoneNumber"
              placeholder="10-digit mobile number"
              value={address.phoneNumber || ""}
              onChange={(e) => setAddress({ ...address, phoneNumber: e.target.value.replace(/\D/g, "") })}
              maxLength={10}
            />
            <span className="ck-help">Our delivery partner may call this number.</span>
          </div>

          <div className="ck-field">
            <label>Street</label>
            <input type="text" name="street" placeholder="House no., street name" value={address.street || ""} onChange={handleChange} />
          </div>

          <div className="ck-field">
            <label>Area <span className="ck-req">*</span></label>
            <input type="text" name="area" placeholder="Colony / area / locality" value={address.area || ""} onChange={handleChange} />
          </div>

          <div className="ck-field-row">
            <div className="ck-field">
              <label>City</label>
              <input type="text" name="city" placeholder="City" value={address.city || ""} onChange={handleChange} />
            </div>
            <div className="ck-field">
              <label>Pincode</label>
              <input type="text" inputMode="numeric" name="pincode" placeholder="Pincode" value={address.pincode || ""} onChange={handleChange} />
            </div>
          </div>
        </div>

        {/* ── LOCATION NOTE ── */}
        <div className="ck-note">
          <div className="ck-note-icon">📌</div>
          <div className="ck-note-body">
            <p className="ck-note-title">Help us find you faster <span className="ck-note-tag">Optional</span></p>
            <p className="ck-note-text">
              Live location tracking is not available on our platform yet. Once your order is placed,
              you may share your current location on WhatsApp with your delivery partner. This helps
              them locate your address more easily and reach you smoothly. Your location is used only
              for this delivery.
            </p>
            {waLink && (
              <a className="ck-note-btn" href={waLink} target="_blank" rel="noopener noreferrer">
                Open WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ── BILL ── */}
      <section className="ck-card">
        <div className="ck-card-head">
          <span className="ck-card-icon">🧾</span>
          <h2>Bill summary</h2>
        </div>

        <div className="ck-bill-row"><span>Item total</span><span>₹{totalAmount}</span></div>
        <div className="ck-bill-row"><span>Packaging charges</span><span>₹{packagingCharge}</span></div>
        <div className="ck-bill-row"><span>Delivery charges</span><span>₹{deliveryCharge}</span></div>

        <div className="ck-bill-total">
          <span>Total to pay</span>
          <span>₹{finalAmount}</span>
        </div>

        <div className="ck-pay-chip">💵 Pay on delivery</div>
      </section>

      {/* ── POLICY ── */}
      <section className="ck-card ck-card--muted">
        <div className="ck-card-head">
          <span className="ck-card-icon">ℹ️</span>
          <h3>Cancellation policy</h3>
        </div>
        <p className="ck-policy">
          Cancellation rules depend on the vendor. Please verify your order before confirming.
          Payment should be made only after checking your order at delivery.
        </p>
      </section>

      {/* ── STICKY FOOTER ── */}
      <div className="ck-footer">
        <div className="ck-footer-total">
          <span className="ck-footer-label">Total</span>
          <span className="ck-footer-amount">₹{finalAmount}</span>
        </div>
        <button
          className="ck-place-btn"
          disabled={!canPlaceOrder || isPlacingOrder}
          onClick={handlePlaceOrder}
        >
          {buttonLabel}
        </button>
      </div>

    </div>
  )
}

export default CheckOut