import React, { useEffect, useRef, useState } from 'react'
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

const STEPS = ["Review cart", "Choose vendor", "Checkout"]

const ISSUE_LABELS = {
  vendor_mismatch: { text: "vendor changed", cls: "ct-issue-reason--vendor" },
  out_of_stock:    { text: "out of stock",   cls: "ct-issue-reason--stock" },
  removed:         { text: "no longer available", cls: "ct-issue-reason--removed" },
  price_changed:   { text: "price updated",  cls: "ct-issue-reason--price" },
}

function Cart() {
  const { cart, removeFromCart, clearCart, addToCart, updateVendor, validateCart, totalAmount } = useCart()
  const [showVendorBanner, setShowVendorBanner] = useState(false)
  const [cartIssues, setCartIssues] = useState([])
  const [validating, setValidating] = useState(false)
  const vendorRef = useRef(null)
  const navigate = useNavigate()

  // Silent check on load — catches a stale cart the moment the page opens,
  // not just when the user tries to pay.
  useEffect(() => {
    if (cart.length === 0) return
    (async () => {
      const { issues } = await validateCart()
      if (issues.length > 0) setCartIssues(issues)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const productNames = cart.map(item => item.name)

  const uniqueVendorIds = [...new Set(cart.map(item => item.vendorId).filter(Boolean))]
  const multipleVendorsSelected = uniqueVendorIds.length > 1
  const allHaveVendor = cart.every(item => item.vendorId)
  const canCheckout = allHaveVendor && !multipleVendorsSelected

  const chosenVendorName = canCheckout ? cart[0]?.vendorShopName : null
  const currentStep = canCheckout ? 2 : 1

  const openVendorPicker = () => {
    setCartIssues([])
    setShowVendorBanner(true)
    setTimeout(() => {
      vendorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 50)
  }

  const vendorArg = (item) =>
    item.vendorId
      ? { _id: item.vendorId, name: item.vendorName, shopName: item.vendorShopName }
      : null

  const increaseQty = (item) => {
    if (item.weightType === 'fixed') return
    if (item.quantity + 0.5 > 4) return
    addToCart(
      { _id: item.productId, name: item.name, price: item.price, image: item.image, weightType: 'variable' },
      vendorArg(item),
      0.5
    )
  }

  const decreaseQty = (item) => {
    if (item.weightType === 'fixed') return
    if (item.quantity <= 0.5) return
    addToCart(
      { _id: item.productId, name: item.name, price: item.price, image: item.image, weightType: 'variable' },
      vendorArg(item),
      -0.5
    )
  }

  const handleClear = () => {
    if (window.confirm("Remove all items from your cart?")) {
      clearCart()
      setCartIssues([])
    }
  }

  const handleProceed = async () => {
    if (!canCheckout) {
      openVendorPicker()
      return
    }

    setValidating(true)
    const { valid, issues, cart: latestCart } = await validateCart()
    setValidating(false)

    if (!valid) {
      setCartIssues(issues)
      window.scrollTo({ top: 0, behavior: "smooth" })
      return
    }

    setCartIssues([])

    const token = localStorage.getItem("token")

    const checkoutCart = latestCart.map(item => ({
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

    if (!token) {
      navigate("/signup", {
        state: { redirectTo: "/checkout", buyNowCart: checkoutCart, from: "cart" }
      })
      return
    }

    navigate("/checkout", { state: { from: "cart", buyNowCart: checkoutCart } })
  }

  const proceedLabel = validating
    ? "Checking cart…"
    : !allHaveVendor
    ? "Choose a vendor"
    : multipleVendorsSelected
    ? "Fix vendor selection"
    : "Proceed to order →"

  const hasBlockingIssues = cartIssues.some(i => i.reason !== "price_changed")

  return (
    <div className="ct-page">

      {cart.length === 0 ? (
        <div className="ct-empty">
          <div className="ct-empty-icon">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Browse fresh meat and seafood, add what you like, and it will show up here.</p>
          <Link to="/" className="ct-btn-primary">Start shopping</Link>
        </div>
      ) : (
        <>
          {/* ── HEADER ── */}
          <div className="ct-header">
            <div>
              <h1 className="ct-title">Your Cart</h1>
              <p className="ct-count">{cart.length} item{cart.length > 1 ? "s" : ""}</p>
            </div>
            <button className="ct-clear" onClick={handleClear}>Clear cart</button>
          </div>

          {/* ── VALIDATION ISSUES BANNER ── */}
          {cartIssues.length > 0 && (
            <div className="ct-issues">
              <div className="ct-issues-header">
                <span className="ct-issues-title">⚠️ Your cart changed since you added these items</span>
                <button className="ct-issues-dismiss" onClick={() => setCartIssues([])}>Dismiss</button>
              </div>

              <div className="ct-issue-list">
                {cartIssues.map((issue, i) => {
                  const label = ISSUE_LABELS[issue.reason] || { text: issue.reason, cls: "ct-issue-reason--removed" }
                  return (
                    <div key={i} className="ct-issue-row">
                      <span>
                        <strong>{issue.name}</strong>
                        {issue.reason === "price_changed" && (
                          <> — was ₹{issue.oldPrice}, now ₹{issue.newPrice}</>
                        )}
                      </span>
                      <span className={`ct-issue-reason ${label.cls}`}>{label.text}</span>
                    </div>
                  )
                })}
              </div>

              {hasBlockingIssues && (
                <button className="ct-issues-cta" onClick={openVendorPicker}>
                  Choose a vendor again
                </button>
              )}
            </div>
          )}

          {/* ── PROGRESS STEPS ── */}
          <div className="ct-steps">
            {STEPS.map((label, i) => {
              const done = i < currentStep
              const active = i === currentStep
              return (
                <div
                  key={label}
                  className={`ct-step ${done ? "ct-step--done" : ""} ${active ? "ct-step--active" : ""}`}
                >
                  <span className="ct-step-dot">{done ? "✓" : i + 1}</span>
                  <span className="ct-step-label">{label}</span>
                </div>
              )
            })}
          </div>

          <div className="ct-layout">

            {/* ── LEFT: ITEMS + VENDOR ── */}
            <div className="ct-main">

              <div className="ct-items">
                {cart.map(item => {
                  const isFixed = item.weightType === 'fixed'
                  const weightInfo = isFixed ? fixedWeightLabel(item.fixedWeight) : null

                  return (
                    <div key={item.productId} className="ct-item">
                      <img src={item.image} alt={item.name} className="ct-item-img" />

                      <div className="ct-item-body">
                        <div className="ct-item-top">
                          <h3 className="ct-item-name">{item.name}</h3>
                          <button
                            className="ct-remove"
                            onClick={() => removeFromCart(item.productId)}
                            aria-label={`Remove ${item.name}`}
                          >
                            ✕
                          </button>
                        </div>

                        {isFixed && weightInfo && (
                          <p className="ct-item-pack">📦 {weightInfo}</p>
                        )}

                        <p className="ct-item-unit">
                          {isFixed ? `₹${item.price} per pack` : `₹${item.price} per kg`}
                        </p>

                        <div className="ct-item-bottom">
                          {isFixed ? (
                            <span className="ct-qty-fixed">1 pack</span>
                          ) : (
                            <div className="ct-qty">
                              <button onClick={() => decreaseQty(item)} disabled={item.quantity <= 0.5}>−</button>
                              <span>{item.quantity} kg</span>
                              <button onClick={() => increaseQty(item)} disabled={item.quantity + 0.5 > 4}>+</button>
                            </div>
                          )}
                          <span className="ct-item-price">₹{item.price * item.quantity}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              <Link to="/" className="ct-add-more">＋ Add more items</Link>

              {/* ── VENDOR SECTION ── */}
              <div className="ct-vendor" ref={vendorRef}>

                {!showVendorBanner && (
                  <>
                    {canCheckout ? (
                      <div className="ct-callout ct-callout--ready">
                        <div className="ct-callout-icon">✓</div>
                        <div className="ct-callout-text">
                          <p className="ct-callout-title">Ordering from {chosenVendorName}</p>
                          <p className="ct-callout-sub">Everything in your cart will be prepared by this vendor.</p>
                        </div>
                        <button className="ct-btn-ghost" onClick={openVendorPicker}>Change</button>
                      </div>
                    ) : multipleVendorsSelected ? (
                      <div className="ct-callout ct-callout--warn">
                        <div className="ct-callout-icon">⚠️</div>
                        <div className="ct-callout-text">
                          <p className="ct-callout-title">Items are from different vendors</p>
                          <p className="ct-callout-sub">Pick one vendor who serves all your items.</p>
                        </div>
                        <button className="ct-btn-primary ct-btn-sm" onClick={openVendorPicker}>Fix now</button>
                      </div>
                    ) : (
                      <div className="ct-callout ct-callout--next">
                        <div className="ct-callout-icon">👉</div>
                        <div className="ct-callout-text">
                          <p className="ct-callout-title">Next: choose your vendor</p>
                          <p className="ct-callout-sub">
                            Pick the shop that will prepare your order. Prices update based on the vendor you choose.
                          </p>
                        </div>
                        <button className="ct-btn-primary ct-btn-sm" onClick={openVendorPicker}>Choose</button>
                      </div>
                    )}
                  </>
                )}

                {showVendorBanner && cart.length === 1 && (
                  <div className="ct-picker">
                    <CartVendorsBanner
                      productId={cart[0].productId}
                      selectedVendorId={cart[0].vendorId}
                      onVendorSelect={(vendorId, vendorName, vendorShopName, price, newProductId) => {
                        updateVendor(cart[0].productId, {
                          _id: vendorId,
                          productId: newProductId,
                          name: vendorName,
                          shopName: vendorShopName,
                          price
                        })
                        setShowVendorBanner(false)
                      }}
                      setHasVendors={() => {}}
                      onClose={() => setShowVendorBanner(false)}
                    />
                  </div>
                )}
                {showVendorBanner && cart.length > 1 && (
                  <div className="ct-picker">
                    <CartMultiVendorsBanner
                      cartItems={cart}
                      selectedVendorId={uniqueVendorIds.length === 1 ? uniqueVendorIds[0] : null}
                      onVendorSelect={(vendorId, vendorName, vendorShopName, matchedProducts) => {
                        matchedProducts.forEach(matched => {
                          updateVendor(matched.originalProductId, {
                            _id: vendorId,
                            productId: matched.productId,
                            name: vendorName,
                            shopName: vendorShopName,
                            price: matched.price
                          })
                        })
                      }}
                      onClose={() => setShowVendorBanner(false)}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* ── RIGHT: SUMMARY (desktop) ── */}
            <aside className="ct-summary">
              <h2 className="ct-summary-title">Order summary</h2>

              <div className="ct-summary-row">
                <span>Items ({cart.length})</span>
                <span>₹{totalAmount}</span>
              </div>
              <p className="ct-summary-note">Delivery and packaging charges are added at checkout.</p>

              <div className="ct-summary-row ct-summary-total">
                <span>Subtotal</span>
                <span>₹{totalAmount}</span>
              </div>

              <button
                className={`ct-btn-proceed ${canCheckout ? "ct-btn-proceed--ready" : "ct-btn-proceed--needs"}`}
                onClick={handleProceed}
                disabled={validating}
              >
                {proceedLabel}
              </button>

              {!canCheckout && (
                <p className="ct-summary-hint">Choose a vendor to unlock checkout.</p>
              )}
            </aside>
          </div>

          {/* ── STICKY BAR (mobile) ── */}
          <div className="ct-bar">
            <div className="ct-bar-total">
              <span className="ct-bar-label">Subtotal</span>
              <span className="ct-bar-amount">₹{totalAmount}</span>
            </div>
            <button
              className={`ct-btn-proceed ${canCheckout ? "ct-btn-proceed--ready" : "ct-btn-proceed--needs"}`}
              onClick={handleProceed}
              disabled={validating}
            >
              {proceedLabel}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default Cart