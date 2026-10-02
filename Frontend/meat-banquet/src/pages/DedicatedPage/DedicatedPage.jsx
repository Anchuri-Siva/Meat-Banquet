import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import { useParams, useNavigate, useLoaderData, useNavigation } from 'react-router-dom'
import './DedicatedPage.css'
import ProductVendorsBanner from '../../components/ProductVendorBanner/ProductVendorsBanner'
import Logo from '../../assets/logo.png'
import { useCart } from '../../context/CartContext'

function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pieces`)
  return parts.join(" · ")
}

export const dedicatedLoader = async ({ params }) => {
  try {
    const res = await Axios.get(
      `${import.meta.env.VITE_Product_Api_Url}/product/${params.id}`
    )
    return res.data.product
  } catch (err) {
    console.error(err)
    throw new Response("Failed to load product", { status: 500 })
  }
}

function DedicatedPage() {
  const { id } = useParams()
  const [selectedVendor, setSelectedVendor] = useState(null)
  const [selectedQuantity, setSelectedQuantity] = useState(0.5)
  const [addedToCart, setAddedToCart] = useState(false)
  const { cart, addToCart } = useCart()
  const [hasVendors, setHasVendors] = useState(true)
  const navigate = useNavigate()
  const navigation = useNavigation()
  const isLoading = navigation.state === "loading" && navigation.location

  const product = useLoaderData()

  useEffect(() => {
    setSelectedVendor(null)
    setSelectedQuantity(0.5)
    setAddedToCart(false)
  }, [id])

  const isFixed = product?.weightType === 'fixed'
  const activePrice = selectedVendor?.price ?? product?.price ?? 0
  const totalPrice = isFixed ? activePrice : activePrice * selectedQuantity

  const quantityOptions = [
    { value: 0.5, label: '500 g' },
    { value: 1,   label: '1 kg' },
    { value: 1.5, label: '1.5 kg' },
    { value: 2,   label: '2 kg' },
    { value: 2.5, label: '2.5 kg' },
    { value: 3,   label: '3 kg' },
    { value: 3.5, label: '3.5 kg' },
    { value: 4,   label: '4 kg' },
  ]

  const handleAddToCart = () => {
    const effectiveProductId = selectedVendor?.productId || product._id
    const productWithPrice = { ...product, _id: effectiveProductId, price: activePrice }

    if (isFixed) {
      addToCart(productWithPrice, selectedVendor || null, 1)
      setAddedToCart(true)
      setTimeout(() => setAddedToCart(false), 2000)
      return
    }

    // ✅ check against the SAME id we're about to add with
    const existingItem = cart.find(item => item.productId === effectiveProductId)
    const existingQty = existingItem ? existingItem.quantity : 0
    const totalQty = existingQty + selectedQuantity
    const MAX_QTY = 4

    if (existingQty >= MAX_QTY) {
      alert("You already have the maximum (4kg) of this item in your cart.")
      return
    }
    if (totalQty > MAX_QTY) {
      const remaining = MAX_QTY - existingQty
      alert(`You can only add ${remaining}kg more. Your cart already has ${existingQty}kg.`)
      return
    }

    addToCart(productWithPrice, selectedVendor || null, selectedQuantity)
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2000)
}

  const handleBuyNow = () => {
    if (!selectedVendor || !hasVendors) return

    const token = localStorage.getItem("token")
    const qty = isFixed ? 1 : selectedQuantity

    const buyNowCart = [{
      productId: selectedVendor?.productId || product._id,
      name: product.name,
      price: activePrice,
      image: product.image,
      weightType: product.weightType || 'variable',
      fixedWeight: product.fixedWeight || null,
      unit: product.unit || null,
      vendorId: selectedVendor._id,
      vendorName: selectedVendor.name || selectedVendor.shopName,
      vendorShopName: selectedVendor.shopName,
      quantity: qty
    }]

    if (!token) {
      navigate("/signup", { state: { redirectTo: "/checkout", buyNowCart, from: "buyNow" } })
      return
    }
    navigate("/checkout", { state: { from: "buyNow", buyNowCart } })
  }

  if (isLoading) {
    return <div className="dp-skeleton">Loading product...</div>
  }

  return (
    <div className="dp-page">

      {/* ── HERO IMAGE ── */}
      <div className="dp-hero">
        <img src={product.image || Logo} alt={product.name} className="dp-hero-img" />
        <div className="dp-hero-overlay" />
        <span className="dp-badge">{isFixed ? 'Fixed Pack' : 'Fresh'}</span>
      </div>

      {/* ── CONTENT CARD ── */}
      <div className="dp-card">

        {/* NAME + META */}
        <div className="dp-header">
          <div>
            <h1 className="dp-name">{product.name}</h1>
            <div className="dp-meta">
              {product.preparationTime && (
                <span className="dp-meta-chip">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                  {product.preparationTime} min prep
                </span>
              )}
              <span className="dp-meta-chip dp-meta-chip--green">
                <svg width="10" height="10" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="currentColor"/></svg>
                In Stock
              </span>
              {isFixed && <span className="dp-meta-chip dp-meta-chip--blue">📦 Fixed Pack</span>}
            </div>
          </div>
          <div className="dp-price-block">
            <span className="dp-price">₹{isFixed ? activePrice : (activePrice * selectedQuantity)}</span>
            <span className="dp-unit">
              {isFixed ? '/ pack' : selectedQuantity === 0.5 ? '/ 500g' : `/ ${selectedQuantity} kg`}
            </span>
          </div>
        </div>

        {/* FIXED WEIGHT INFO */}
        {isFixed && product.fixedWeight && (
          <div className="dp-fixed-info">
            <span className="dp-fixed-info-icon">⚖️</span>
            <div>
              <p className="dp-fixed-info-label">Pack Details</p>
              <p className="dp-fixed-info-value">{fixedWeightLabel(product.fixedWeight)}</p>
            </div>
          </div>
        )}

        {product.description && <p className="dp-desc">{product.description}</p>}

        <div className="dp-divider" />

        {/* ── HOW TO ORDER GUIDE ── */}
        <div className="dp-how-to">
          <p className="dp-how-to-title">How to order</p>
          <div className="dp-how-to-paths">

            {/* Path A — Buy Now */}
            <div className={`dp-path dp-path--buy ${selectedVendor ? "dp-path--active" : ""}`}>
              <div className="dp-path-header">
                <span className="dp-path-icon">⚡</span>
                <span className="dp-path-label">Order this item now</span>
              </div>
              <ol className="dp-path-steps">
                <li className={!isFixed ? "" : "dp-step--done"}>
                  {!isFixed && <span className="dp-step-num">1</span>}
                  {!isFixed
                    ? <span>Pick a quantity below</span>
                    : <span className="dp-step-done-text">✓ Quantity is fixed</span>
                  }
                </li>
                <li className={selectedVendor ? "dp-step--done" : ""}>
                  {selectedVendor
                    ? <span className="dp-step-done-text">✓ {selectedVendor.shopName} selected</span>
                    : <><span className="dp-step-num">{isFixed ? "1" : "2"}</span><span>Select a vendor below</span></>
                  }
                </li>
                <li>
                  <span className="dp-step-num">{isFixed ? "2" : "3"}</span>
                  <span>Tap <strong>Buy Now</strong> to checkout</span>
                </li>
              </ol>
            </div>

            {/* Divider */}
            <div className="dp-path-or">or</div>

            {/* Path B — Add to Cart */}
            <div className="dp-path dp-path--cart">
              <div className="dp-path-header">
                <span className="dp-path-icon">🛒</span>
                <span className="dp-path-label">Ordering multiple items</span>
              </div>
              <ol className="dp-path-steps">
                {!isFixed && (
                  <li><span className="dp-step-num">1</span><span>Pick a quantity</span></li>
                )}
                <li>
                  <span className="dp-step-num">{isFixed ? "1" : "2"}</span>
                  <span>Tap <strong>Add to Cart</strong></span>
                </li>
                <li>
                  <span className="dp-step-num">{isFixed ? "2" : "3"}</span>
                  <span>Browse more items and add them</span>
                </li>
                <li>
                  <span className="dp-step-num">{isFixed ? "3" : "4"}</span>
                  <span>Go to cart → choose vendors → checkout</span>
                </li>
              </ol>
            </div>

          </div>
        </div>

        <div className="dp-divider" />

        {/* QUANTITY — variable only */}
        {!isFixed && (
          <div className="dp-qty-section">
            <p className="dp-section-label">
              {selectedVendor ? "Step 1 done ✓ — " : "Step 1 — "}
              Choose quantity
            </p>
            <div className="dp-qty-chips">
              {quantityOptions.map((opt) => (
                <button
                  key={opt.value}
                  className={`dp-qty-chip ${selectedQuantity === opt.value ? 'dp-qty-chip--active' : ''}`}
                  onClick={() => setSelectedQuantity(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* PRICE SUMMARY */}
        <div className="dp-price-summary">
          {isFixed ? (
            <div className="dp-summary-row dp-summary-row--total">
              <span>Pack Price</span>
              <span className="dp-total-val">₹{activePrice}</span>
            </div>
          ) : (
            <>
              <div className="dp-summary-row">
                <span>Item price</span>
                <span>₹{activePrice} × {selectedQuantity} kg</span>
              </div>
              <div className="dp-summary-row dp-summary-row--total">
                <span>Total</span>
                <span className="dp-total-val">₹{totalPrice}</span>
              </div>
            </>
          )}
        </div>

        {/* ADD TO CART */}
        <button
          className={`dp-btn-cart ${addedToCart ? "dp-btn-cart--added" : ""}`}
          onClick={handleAddToCart}
        >
          {addedToCart ? (
            <>✓ Added to cart</>
          ) : (
            <>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 01-8 0"/>
              </svg>
              Add to Cart
            </>
          )}
        </button>

        <div className="dp-divider" />

        {/* VENDOR SECTION */}
        <div className="dp-vendor-section">
          <p className="dp-section-label">
            {isFixed ? "Step 1" : "Step 2"} — Choose a vendor
            {selectedVendor && <span className="dp-step-done-inline"> ✓</span>}
          </p>

          {/* Contextual hint — changes based on state */}
          {!selectedVendor ? (
            <div className="dp-vendor-callout">
              <span className="dp-vendor-callout-arrow">👇</span>
              <span>Tap a vendor below, then hit <strong>Buy Now</strong> to order straight away</span>
            </div>
          ) : (
            <div className="dp-vendor-callout dp-vendor-callout--selected">
              <span>✓ <strong>{selectedVendor.shopName}</strong> selected — scroll down and tap Buy Now, or tap another vendor to change</span>
            </div>
          )}

          <div className="dp-vendor-inner">
            <ProductVendorsBanner
              productId={id}
              onVendorSelect={setSelectedVendor}
              selectedVendorId={selectedVendor?._id}
              setHasVendors={setHasVendors}
            />
          </div>
        </div>

      </div>

      {/* ── STICKY BOTTOM BAR ── */}
      <div className="dp-bottom-bar">
        <div className="dp-bottom-summary">
          {isFixed
            ? <span className="dp-bottom-qty">1 pack</span>
            : <span className="dp-bottom-qty">{selectedQuantity} kg</span>
          }
          <span className="dp-bottom-total">₹{totalPrice}</span>
        </div>
        <button
          className={`dp-btn-buy ${selectedVendor && hasVendors ? "dp-btn-buy--ready" : ""}`}
          disabled={!selectedVendor || !hasVendors}
          onClick={handleBuyNow}
        >
          {!hasVendors
            ? 'No vendors available'
            : !selectedVendor
            ? '← Select a vendor first'
            : `Buy Now from ${selectedVendor.shopName} →`}
        </button>
      </div>

    </div>
  )
}

export default DedicatedPage