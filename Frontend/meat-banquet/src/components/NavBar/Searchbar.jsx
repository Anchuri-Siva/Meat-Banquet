import React, { useEffect, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import Axios from 'axios'
import { useCart } from '../../context/CartContext'
import './Search.css'

function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g–${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ")
}

function SkeletonCard() {
  return (
    <div className="sr-card sr-skeleton">
      <div className="sr-skeleton-img" />
      <div className="sr-card-body">
        <div className="sr-skeleton-line sr-skeleton-line--title" />
        <div className="sr-skeleton-line sr-skeleton-line--sub" />
        <div className="sr-skeleton-line sr-skeleton-line--btn" />
      </div>
    </div>
  )
}

function ProductCard({ product, onAddToCart }) {
  const [added, setAdded] = useState(false)
  const isFixed = product.weightType === 'fixed'
  const packInfo = isFixed ? fixedWeightLabel(product.fixedWeight) : ""

  const handleAdd = () => {
    onAddToCart(product, null, isFixed ? 1 : 0.5)
    setAdded(true)
    setTimeout(() => setAdded(false), 1400)
  }

  return (
    <div className="sr-card">
      <Link to={`/product/${product._id}`} className="sr-card-img-wrap">
        <img src={product.image} alt={product.name} className="sr-card-img" loading="lazy" />
        <span className="sr-badge">{isFixed ? "Fixed pack" : "Fresh"}</span>
      </Link>

      <div className="sr-card-body">
        <h3 className="sr-card-title">{product.name}</h3>
        <p className="sr-card-price">
          ₹{product.price}
          <span className="sr-card-unit">{isFixed ? " / pack" : ` / ${product.unit || "kg"}`}</span>
        </p>
        {packInfo && <p className="sr-card-pack">📦 {packInfo}</p>}

        <div className="sr-card-actions">
          <button className={`sr-btn sr-btn--primary ${added ? 'sr-btn--added' : ''}`} onClick={handleAdd}>
            {added ? '✓ Added' : 'Add to cart'}
          </button>
          <Link to={`/product/${product._id}`} className="sr-btn sr-btn--outline">Details</Link>
        </div>
      </div>
    </div>
  )
}

function VendorCard({ vendor }) {
  return (
    <Link to={`/vendor/${vendor._id}`} className="sr-card sr-card--vendor">
      <div className="sr-card-img-wrap">
        {vendor.shopImage
          ? <img src={vendor.shopImage} alt={vendor.shopName} className="sr-card-img" loading="lazy" />
          : <div className="sr-card-img sr-card-img--empty">🏪</div>}
        <span className="sr-badge sr-badge--vendor">Vendor</span>
      </div>
      <div className="sr-card-body">
        <h3 className="sr-card-title">{vendor.shopName}</h3>
        <div className="sr-vendor-meta">
          {vendor.totalRatings > 0
            ? <span className="sr-rating">⭐ {vendor.rating?.toFixed(1)} ({vendor.totalRatings})</span>
            : <span className="sr-new">New shop</span>}
          {vendor.shopAddress?.area && <span className="sr-area">📍 {vendor.shopAddress.area}</span>}
        </div>
        {vendor.description && <p className="sr-card-desc">{vendor.description}</p>}
        <div className="sr-btn sr-btn--dark sr-btn--full">Visit store →</div>
      </div>
    </Link>
  )
}

function SearchResults() {
  const [products, setProducts] = useState([])
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const location = useLocation()
  const { addToCart } = useCart()

  useEffect(() => {
    const fetchResults = async () => {
      setLoading(true)
      try {
        const q = new URLSearchParams(location.search).get('q') || ''
        setQuery(q)
        if (!q.trim()) { setProducts([]); setVendors([]); return }

        const res = await Axios.get(
          `${import.meta.env.VITE_API_URL}/search?q=${encodeURIComponent(q)}`
        )
        setProducts(res.data.products || [])
        setVendors(res.data.vendors || [])
      } catch (err) {
        console.error(err)
        setProducts([]); setVendors([])
      } finally {
        setLoading(false)
      }
    }
    fetchResults()
  }, [location.search])

  const total = products.length + vendors.length

  return (
    <div className="sr-page">
      <div className="sr-inner">

        {!loading && query && (
          <div className="sr-header">
            <h1 className="sr-heading">
              {total > 0 ? <>Results for <em>"{query}"</em></> : <>No results for <em>"{query}"</em></>}
            </h1>
            {total > 0 && <p className="sr-count">{total} result{total !== 1 ? 's' : ''} found</p>}
          </div>
        )}

        {!loading && !query && (
          <div className="sr-empty">
            <div className="sr-empty-icon">🔍</div>
            <h2 className="sr-empty-title">What are you craving?</h2>
            <p className="sr-empty-sub">Search for chicken, mutton, or a vendor near you.</p>
          </div>
        )}

        {loading && (
          <div className="sr-grid">
            {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {!loading && query && (
          <>
            {products.length > 0 && (
              <section className="sr-section">
                <div className="sr-section-label">
                  <h2>Products</h2><span className="sr-section-count">{products.length}</span>
                </div>
                <div className="sr-grid">
                  {products.map((p) => <ProductCard key={p._id} product={p} onAddToCart={addToCart} />)}
                </div>
              </section>
            )}

            {vendors.length > 0 && (
              <section className="sr-section">
                <div className="sr-section-label">
                  <h2>Vendors</h2><span className="sr-section-count">{vendors.length}</span>
                </div>
                <div className="sr-grid">
                  {vendors.map((v) => <VendorCard key={v._id} vendor={v} />)}
                </div>
              </section>
            )}

            {total === 0 && (
              <div className="sr-empty">
                <div className="sr-empty-icon">😕</div>
                <h2 className="sr-empty-title">Nothing found</h2>
                <p className="sr-empty-sub">Try a different keyword, or browse our categories.</p>
                <Link to="/" className="sr-btn sr-btn--primary sr-btn--lg">Back to home</Link>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  )
}

export default SearchResults