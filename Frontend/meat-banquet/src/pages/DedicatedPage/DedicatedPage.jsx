import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import Navbar from '../../components/NavBar/Navbar'
import { useParams, useNavigate } from 'react-router-dom'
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

function DedicatedPage() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [selectedVendor, setSelectedVendor] = useState(null)
  const [selectedQuantity, setSelectedQuantity] = useState(1)
  const { cart, addToCart, clearCart } = useCart()
  const [hasVendors, setHasVendors] = useState(true)
  const navigate = useNavigate()

  const handleSelectedVendor = (vendor) => setSelectedVendor(vendor)

  useEffect(() => {
    const getProduct = async () => {
      try {
        const res = await Axios.get(`${import.meta.env.VITE_Product_Api_Url}/product/${id}`)
        setProduct(res.data.product)
      } catch (err) {
        console.error(err)
      }
    }
    getProduct()
  }, [id])

  useEffect(() => {
    setSelectedVendor(null)
    setSelectedQuantity(1)
  }, [id])

  const isFixed = product?.weightType === 'fixed'

  // For fixed: price is flat. For variable: price × quantity
  const totalPrice = product
    ? isFixed
      ? product.price
      : product.price * selectedQuantity
    : 0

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
    if (isFixed) {
      // Fixed: always qty 1, no max check needed
      addToCart(product, selectedVendor || null, 1)
      return
    }

    // Variable: check cart limits
    const existingItem = cart.find(item => item.productId === product._id)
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

    addToCart(product, selectedVendor || null, selectedQuantity)
  }

  return (
    <>
      <Navbar />

      {product && (
        <div className="dp-page">

          {/* ── HERO IMAGE ── */}
          <div className="dp-hero">
            <img src={product.image || Logo} alt={product.name} className="dp-hero-img" />
            <div className="dp-hero-overlay" />
            <span className="dp-badge">{isFixed ? 'Fixed Pack' : 'Fresh'}</span>
          </div>

          {/* ── CONTENT CARD ── */}
          <div className="dp-card">

            {/* NAME + META ROW */}
            <div className="dp-header">
              <div>
                <h1 className="dp-name">{product.name}</h1>
                <div className="dp-meta">
                  {product.preparationTime && (
                    <span className="dp-meta-chip">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      {product.preparationTime} min prep
                    </span>
                  )}
                  <span className="dp-meta-chip dp-meta-chip--green">
                    <svg width="10" height="10" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="currentColor"/></svg>
                    In Stock
                  </span>
                  {isFixed && (
                    <span className="dp-meta-chip dp-meta-chip--blue">
                      📦 Fixed Pack
                    </span>
                  )}
                </div>
              </div>
              <div className="dp-price-block">
                <span className="dp-price">₹{product.price}</span>
                {isFixed ? (
                  <span className="dp-unit">/ pack</span>
                ) : (
                  <span className="dp-unit">/ {product.unit}</span>
                )}
              </div>
            </div>

            {/* FIXED WEIGHT INFO — shown only for fixed products */}
            {isFixed && product.fixedWeight && (
              <div className="dp-fixed-info">
                <span className="dp-fixed-info-icon">⚖️</span>
                <div>
                  <p className="dp-fixed-info-label">Pack Details</p>
                  <p className="dp-fixed-info-value">{fixedWeightLabel(product.fixedWeight)}</p>
                </div>
              </div>
            )}

            {/* DESCRIPTION */}
            {product.description && <p className="dp-desc">{product.description}</p>}

            <div className="dp-divider" />

            {/* QUANTITY — only for variable products */}
            {!isFixed && (
              <div className="dp-qty-section">
                <p className="dp-section-label">Select Quantity</p>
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
                  <span className="dp-total-val">₹{product.price}</span>
                </div>
              ) : (
                <>
                  <div className="dp-summary-row">
                    <span>Item price</span>
                    <span>₹{product.price} × {selectedQuantity} kg</span>
                  </div>
                  <div className="dp-summary-row dp-summary-row--total">
                    <span>Total</span>
                    <span className="dp-total-val">₹{totalPrice}</span>
                  </div>
                </>
              )}
            </div>

            <button className="dp-btn-cart" onClick={handleAddToCart}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
              Add to Cart
            </button>

            <div className="dp-divider" />

            {/* VENDOR SECTION */}
            <div className="dp-vendor-section">
              <p className="dp-section-label">Choose a Vendor</p>
              <p className="dp-vendor-hint">Select a nearby vendor to place your order</p>
              <div className="dp-vendor-inner">
                <ProductVendorsBanner
                  productId={id}
                  onVendorSelect={handleSelectedVendor}
                  selectedVendorId={selectedVendor?._id}
                  setHasVendors={setHasVendors}
                />
              </div>
            </div>

          </div>

          {/* ── STICKY BOTTOM BAR ── */}
          <div className="dp-bottom-bar">
            <div className="dp-bottom-summary">
              {isFixed ? (
                <span className="dp-bottom-qty">1 pack</span>
              ) : (
                <span className="dp-bottom-qty">{selectedQuantity < 1 ? '500g' : `${selectedQuantity}kg`}</span>
              )}
              <span className="dp-bottom-total">₹{totalPrice}</span>
            </div>
            <button
              className="dp-btn-buy"
              disabled={!selectedVendor || !hasVendors}
              onClick={() => {
                clearCart()
                addToCart(product, selectedVendor, isFixed ? 1 : selectedQuantity)
                navigate('/checkout', { state: { from: 'buyNow' } })
              }}
            >
              {!hasVendors
                ? 'No vendors available'
                : !selectedVendor
                ? 'Select a vendor'
                : 'Place Order →'}
            </button>
          </div>

        </div>
      )}
    </>
  )
}

export default DedicatedPage
