import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Cart.css'
import { useCart } from '../../context/CartContext'
import CartVendorsBanner from '../../components/CartVendorBanner/CartVendorBanner'
import CartMultiVendorsBanner from '../../components/CartMultiVendorBanner/CartMultiVendorBanner'

function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ")
}


function Cart() {
  const { cart, removeFromCart, clearCart, addToCart, updateVendor, totalAmount } = useCart()
  const [showVendorBanner, setShowVendorBanner] = useState(false)

  const productNames = cart.map(item => item.name)
  const navigate = useNavigate()

  // How many distinct vendors are assigned across cart items
  const uniqueVendorIds = [...new Set(cart.map(item => item.vendorId).filter(Boolean))]
  const multipleVendorsSelected = uniqueVendorIds.length > 1

  // Cart is ready to checkout when every item has the same single vendor
  const allHaveVendor = cart.every(item => item.vendorId)
  const canCheckout = allHaveVendor && !multipleVendorsSelected

  // Variable-only qty controls
  const increaseQty = (item) => {
    if (item.weightType === 'fixed') return
    if (item.quantity + 0.5 > 4) return
    addToCart(
      { _id: item.productId, name: item.name, price: item.price, image: item.image, weightType: 'variable' },
      { _id: item.vendorId, name: item.vendorName, shopName: item.vendorShopName },
      0.5
    )
  }

  const decreaseQty = (item) => {
    if (item.weightType === 'fixed') return
    if (item.quantity <= 0.5) return
    addToCart(
      { _id: item.productId, name: item.name, price: item.price, image: item.image, weightType: 'variable' },
      { _id: item.vendorId, name: item.vendorName, shopName: item.vendorShopName },
      -0.5
    )
  }

  // Message to show below cart items
  const vendorWarningMessage = () => {
    if (multipleVendorsSelected)
      return "Items from different vendors are selected. Choose one vendor who serves all products."
    if (!allHaveVendor)
      return "Please select a vendor to continue with your order."
    return null
  }

  return (
    <>

      <div className="cart-container">
        <h1>Your Cart</h1>

        {cart.length === 0 ? (
          <div className="empty">
            <p>Your cart is empty</p>
            <p>Visit home page to explore products</p>
          </div>
        ) : (
          <>
            <button className="clear-btn" onClick={clearCart}>Clear Cart</button>

            {cart.map(item => {
              const isFixed = item.weightType === 'fixed'
              const weightInfo = isFixed ? fixedWeightLabel(item.fixedWeight) : null

              return (
                <div key={item.productId} className="cart-item">
                  <img src={item.image} alt={item.name} className="cart-img" />

                  <div className="cart-info">
                    <h3>{item.name}</h3>

                    {isFixed && weightInfo && (
                      <p className="fixed-weight-info">📦 {weightInfo}</p>
                    )}

                    <p className="vendor">
                      {item.vendorShopName
                        ? `From: ${item.vendorShopName}`
                        : <span style={{ color: '#f59e0b', fontWeight: 600 }}>No vendor selected</span>
                      }
                      {/* Show change button only when cart has a vendor assigned */}
                      {item.vendorId && (
                        <button className="change-vendor-btn" onClick={() => setShowVendorBanner(true)}>
                          Change Vendor
                        </button>
                      )}
                    </p>

                    {isFixed ? (
                      <p>₹{item.price} (fixed price)</p>
                    ) : (
                      <p>₹{item.price} × {item.quantity} kg</p>
                    )}

                    {!isFixed && (
                      <div className="qty-controls">
                        <button onClick={() => decreaseQty(item)} disabled={item.quantity <= 0.5}>-</button>
                        <span>{item.quantity} kg</span>
                        <button onClick={() => increaseQty(item)} disabled={item.quantity + 0.5 > 4}>+</button>
                      </div>
                    )}

                    <p className="price">₹{item.price * item.quantity}</p>
                    <p className="policy">Return policy depends on vendor</p>
                  </div>

                  <button className="remove-btn" onClick={() => removeFromCart(item.productId)}>
                    Remove
                  </button>
                </div>
              )
            })}

            {/* ── VENDOR PICKERS ── */}

            {/* Single product in cart */}
            {showVendorBanner && cart.length === 1 && (
              <CartVendorsBanner
                productId={cart[0].productId}
                selectedVendorId={cart[0].vendorId}
                onVendorSelect={(vendorId, vendorName, vendorShopName, price) => {
                  updateVendor(cart[0].productId, {
                    _id: vendorId,
                    name: vendorName,
                    shopName: vendorShopName,
                    price
                  })
                  setShowVendorBanner(false)
                }}
                setHasVendors={() => {}}
                onClose={() => setShowVendorBanner(false)}
              />
            )}

            {/* Multiple products — find vendor serving ALL of them */}
            {showVendorBanner && cart.length > 1 && (
              <CartMultiVendorsBanner
                ProductNames={productNames}
                selectedVendorId={uniqueVendorIds.length === 1 ? uniqueVendorIds[0] : null}
                onVendorSelect={(vendorId, vendorName, vendorShopName, vendorProducts) => {
                  cart.forEach(item => {
                    const matched = vendorProducts.find(
                      p => p.name.toLowerCase() === item.name.toLowerCase()
                    )
                    updateVendor(item.productId, {
                      _id: vendorId,
                      name: vendorName,
                      shopName: vendorShopName,
                      price: matched?.price ?? item.price
                    })
                  })
                }}
                onClose={() => setShowVendorBanner(false)}
              />
            )}

            {/* ── VENDOR WARNING + SELECT BUTTON ── */}
            {!showVendorBanner && vendorWarningMessage() && (
              <>
                <p className="vendor-warning">{vendorWarningMessage()}</p>
                <button className="select-vendor-btn" onClick={() => setShowVendorBanner(true)}>
                  Select Vendor To Proceed
                </button>
              </>
            )}

            {/* ── CART SUMMARY ── */}
            <div className="cart-summary">
              <h2>Total: ₹{totalAmount}</h2>
              
                <button
                  className="order-btn"
                  disabled={!canCheckout}
                  onClick={(e) => {
                    if (!canCheckout) {
                      setShowVendorBanner(true)
                      return
                    }

                    const token = localStorage.getItem("token")

                    // Convert cart → checkout format (same as buyNowCart)
                    const checkoutCart = cart.map(item => ({
                      productId: item.productId,
                      name: item.name,
                      price: item.price,
                      image: item.image,
                      weightType: item.weightType,
                      fixedWeight: item.fixedWeight || null,
                      unit: item.unit || null,
                      vendorId: item.vendorId,
                      vendorName: item.vendorName,
                      vendorShopName: item.vendorShopName,
                      quantity: item.quantity
                    }))

                    // 🚨 NOT LOGGED IN
                    if (!token) {
                      navigate("/signup", {
                        state: {
                          redirectTo: "/checkout",
                          buyNowCart: checkoutCart,
                          from: "cart"  
                        }
                      })
                      return
                    }

                    // ✅ LOGGED IN
                    navigate("/checkout", {
                      state: {
                        from: "cart",
                        buyNowCart: checkoutCart
                        
                      }
                    })
                  }}
                >
                  Proceed To Order
                </button>
              
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default Cart
