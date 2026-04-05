import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import './Cart.css'
import { useCart } from '../../context/CartContext'
import Navbar from '../../components/NavBar/Navbar'
import CartVendorsBanner from '../../components/CartVendorBanner/CartVendorBanner'
import CartMultiVendorsBanner from '../../components/CartMultiVendorBanner/CartMultiVendorBanner'

// Build a human-readable label for fixed weight info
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
  const uniqueVendorIds = [...new Set(cart.map(item => item.vendorId).filter(Boolean))]
  const multipleVendorsSelected = uniqueVendorIds.length > 1

  // Only variable products support qty increase/decrease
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

  return (
    <>
      <Navbar />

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

                    {/* Weight / piece info for fixed products */}
                    {isFixed && weightInfo && (
                      <p className="fixed-weight-info">📦 {weightInfo}</p>
                    )}

                    <p className="vendor">
                      {item.vendorShopName && `From: ${item.vendorShopName}`}
                      {item.vendorId && (
                        <button className="change-vendor-btn" onClick={() => setShowVendorBanner(true)}>
                          Change Vendor
                        </button>
                      )}
                    </p>

                    {/* Price display */}
                    {isFixed ? (
                      <p>₹{item.price} (fixed price)</p>
                    ) : (
                      <p>₹{item.price} × {item.quantity} kg</p>
                    )}

                    {/* Quantity controls — only for variable products */}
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

            {/* SINGLE PRODUCT vendor picker */}
            {showVendorBanner && cart.length === 1 && (
              <CartVendorsBanner
                productId={cart[0].productId}
                selectedVendorId={cart[0].vendorId}
                onVendorSelect={(vendorId, vendorName, vendorShopName, price) => {
                  updateVendor(cart[0].productId, { _id: vendorId, name: vendorName, shopName: vendorShopName, price })
                }}
                setHasVendors={() => {}}
                onClose={() => setShowVendorBanner(false)}
              />
            )}

            {/* MULTI PRODUCT vendor picker */}
            {showVendorBanner && cart.length > 1 && (
              <CartMultiVendorsBanner
                ProductNames={productNames}
                selectedVendorId={cart[0].vendorId}
                onVendorSelect={(vendorId, vendorName, vendorShopName, vendorProducts) => {
                  cart.forEach(item => {
                    const matched = vendorProducts.find(p => p.name === item.name)
                    if (matched) {
                      updateVendor(item.productId, {
                        _id: vendorId,
                        name: vendorName,
                        shopName: vendorShopName,
                        price: matched.price
                      })
                    }
                  })
                }}
                onClose={() => setShowVendorBanner(false)}
              />
            )}

            {(cart.some(item => !item.vendorId) || multipleVendorsSelected) && !showVendorBanner && (
              <>
                <p className="vendor-warning">
                  {multipleVendorsSelected
                    ? "Items from different vendors are selected. Please choose one vendor who serves all products."
                    : "Please select a vendor to continue with your order."}
                </p>
                <button className="select-vendor-btn" onClick={() => setShowVendorBanner(true)}>
                  Select Vendor To Proceed
                </button>
              </>
            )}

            <div className="cart-summary">
              <h2>Total: ₹{totalAmount}</h2>
              <Link to="/checkout">
                <button
                  className="order-btn"
                  disabled={!cart.every(item => item.vendorId) || multipleVendorsSelected}
                >
                  Proceed To Order
                </button>
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default Cart
