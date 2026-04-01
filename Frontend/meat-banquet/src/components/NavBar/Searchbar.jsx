import React, { useEffect, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import Axios from 'axios'
import Navbar from './Navbar'
import { useCart } from '../../context/CartContext'
import './Search.css'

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

  const handleAdd = () => {
    onAddToCart(product)
    setAdded(true)
    setTimeout(() => setAdded(false), 1400)
  }

  return (
    <div className="sr-card">
      <div className="sr-card-img-wrap">
        <img
          src={product.image}
          alt={product.name}
          className="sr-card-img"
          loading="lazy"
        />
        <span className="sr-badge sr-badge--product">Fresh</span>
      </div>
      <div className="sr-card-body">
        <h5 className="sr-card-title">{product.name}</h5>
        <p className="sr-card-price">₹{product.price}</p>
        <div className="sr-card-actions">
          <button
            className={`sr-btn sr-btn--primary ${added ? 'sr-btn--added' : ''}`}
            onClick={handleAdd}
          >
            {added ? '✓ Added' : 'Add to Cart'}
          </button>
          <Link to={`/product/${product._id}`} className="sr-btn sr-btn--outline">
            Details
          </Link>
        </div>
      </div>
    </div>
  )
}

function VendorCard({ vendor }) {
  return (
    <Link to={`/vendor/${vendor._id}`} className="sr-card sr-card--vendor">
      <div className="sr-card-img-wrap">
        <img
          src={vendor.shopImage}
          alt={vendor.shopName}
          className="sr-card-img"
          loading="lazy"
        />
        <span className="sr-badge sr-badge--vendor">Vendor</span>
      </div>
      <div className="sr-card-body">
        <h5 className="sr-card-title">{vendor.shopName}</h5>
        <p className="sr-card-desc">{vendor.description}</p>
        <div className="sr-btn sr-btn--primary sr-btn--full">Visit Store</div>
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
        if (!q.trim()) { setLoading(false); return }

        const res = await Axios.get(
          `${import.meta.env.VITE_API_URL}/search?q=${encodeURIComponent(q)}`
        )
        setProducts(res.data.products || [])
        setVendors(res.data.vendors || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchResults()
  }, [location.search])

  const total = products.length + vendors.length

  return (
    <>
      <Navbar />

      <div className="sr-page">

        <div className="sr-header">
          {!loading && query && (
            <>
              <h1 className="sr-heading">
                {total > 0
                  ? <>Results for <em>"{query}"</em></>
                  : <>No results for <em>"{query}"</em></>
                }
              </h1>
              {total > 0 && (
                <p className="sr-count">{total} item{total !== 1 ? 's' : ''} found</p>
              )}
            </>
          )}
        </div>

        {loading && (
          <section className="sr-section">
            <div className="sr-grid">
              {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </section>
        )}

        {!loading && (
          <>
            {products.length > 0 && (
              <section className="sr-section">
                <div className="sr-section-label">
                  <span className="sr-section-tag">Products</span>
                  <span className="sr-section-count">{products.length}</span>
                </div>
                <div className="sr-grid">
                  {products.map((product) => (
                    <ProductCard
                      key={product._id}
                      product={product}
                      onAddToCart={addToCart}
                    />
                  ))}
                </div>
              </section>
            )}

            {vendors.length > 0 && (
              <section className="sr-section">
                <div className="sr-section-label">
                  <span className="sr-section-tag">Vendors</span>
                  <span className="sr-section-count">{vendors.length}</span>
                </div>
                <div className="sr-grid">
                  {vendors.map((vendor) => (
                    <VendorCard key={vendor._id} vendor={vendor} />
                  ))}
                </div>
              </section>
            )}

            {total === 0 && (
              <div className="sr-empty">
                <div className="sr-empty-icon">🔍</div>
                <h3 className="sr-empty-title">Nothing found</h3>
                <p className="sr-empty-sub">Try different keywords or browse our categories</p>
                <Link to="/" className="sr-btn sr-btn--primary sr-btn--lg">Back to Home</Link>
              </div>
            )}
          </>
        )}

      </div>
    </>
  )
}

export default SearchResults
