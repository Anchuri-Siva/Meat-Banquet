import React, { useEffect, useMemo, useState } from 'react'
import './MyProductsPage.css'
import Axios from 'axios'
import { useNavigate } from 'react-router-dom'

function MyProductsPage({ vendor }) {

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("all") // all | available | outOfStock
  const navigate = useNavigate()

  const getDisplayLabel = (product) => {
    if (product.weightType === "variable") {
      return `₹${product.price}/${product.unit}`
    }

    if (product.weightType === "fixed") {
      const fw = product.fixedWeight || {}

      if (fw.pieces && fw.minWeight && fw.maxWeight) {
        return `₹${product.price} • ${fw.pieces} pcs (${fw.minWeight}-${fw.maxWeight}g)`
      }
      if (fw.pieces) {
        return `₹${product.price} • Pack of ${fw.pieces}`
      }
      if (fw.minWeight && fw.maxWeight) {
        return `₹${product.price} • ${fw.minWeight}-${fw.maxWeight}g`
      }
      return `₹${product.price}`
    }

    return `₹${product.price}`
  }

  useEffect(() => {
    if (!vendor?._id) return

    const fetchProducts = async () => {
      try {
        setLoading(true)
        const res = await Axios.get(
          `${import.meta.env.VITE_VENDOR_PRODUCTS_URL}/${vendor._id}`
        )
        setProducts(res.data.productlist || [])
      } catch (err) {
        console.log(err)
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [vendor])

  const handleEdit = (id) => {
    navigate(`/vendor/edit-product/${id}`)
  }

  const handleSwitchType = (id) => {
    navigate(`/vendor/edit-product/${id}?switchType=1`)
  }

  const counts = useMemo(() => ({
    all: products.length,
    available: products.filter(p => p.isAvailable).length,
    outOfStock: products.filter(p => !p.isAvailable).length,
  }), [products])

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return products.filter(p => {
      if (filter === "available" && !p.isAvailable) return false
      if (filter === "outOfStock" && p.isAvailable) return false
      if (term && !p.name?.toLowerCase().includes(term)) return false
      return true
    })
  }, [products, search, filter]);

  return (
    <div className="mp-page">

      <div className="mp-header">
        <h2 className="mp-title">My Products</h2>
        <button className="mp-add-btn" onClick={() => navigate('/vendor/dashboard?page=addProducts')}>
          + Add Product
        </button>
      </div>

      {!loading && products.length > 0 && (
        <div className="mp-toolbar">
          <div className="mp-search">
            <span className="mp-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search your products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="mp-search-clear" onClick={() => setSearch("")}>✕</button>
            )}
          </div>

          <div className="mp-tabs">
            <button
              className={`mp-tab ${filter === "all" ? "mp-tab--active" : ""}`}
              onClick={() => setFilter("all")}
            >
              All <span className="mp-tab-count">{counts.all}</span>
            </button>
            <button
              className={`mp-tab ${filter === "available" ? "mp-tab--active" : ""}`}
              onClick={() => setFilter("available")}
            >
              In Stock <span className="mp-tab-count">{counts.available}</span>
            </button>
            <button
              className={`mp-tab ${filter === "outOfStock" ? "mp-tab--active" : ""}`}
              onClick={() => setFilter("outOfStock")}
            >
              Out of Stock <span className="mp-tab-count">{counts.outOfStock}</span>
            </button>
          </div>
        </div>
      )}

      {loading && <p className="mp-empty">Loading your products…</p>}

      {!loading && products.length === 0 && (
        <div className="mp-empty-state">
          <p className="mp-empty-emoji">📦</p>
          <p className="mp-empty">No products added yet</p>
          <button className="mp-add-btn" onClick={() => navigate('/vendor/dashboard?page=addProducts')}>
            + Add your first product
          </button>
        </div>
      )}

      {!loading && products.length > 0 && filteredProducts.length === 0 && (
        <p className="mp-empty">No products match your search</p>
      )}

      {!loading && filteredProducts.length > 0 && (
        <div className="mp-grid">
          {filteredProducts.map((product) => (
            <div
              key={product._id}
              className={`mp-card ${!product.isAvailable ? "mp-card--oos" : ""}`}
            >
              <div className="mp-card-img-wrap">
                <img
                  src={product.image}
                  alt={product.name}
                  className="mp-card-img"
                />
                {!product.isAvailable && (
                  <span className="mp-oos-badge">Out of Stock</span>
                )}
                <span className={`mp-pricing-badge ${product.pricingMode === "market" ? "mp-pricing-badge--market" : "mp-pricing-badge--manual"}`}>
                  {product.pricingMode === "market" ? "📈 Auto" : "✍️ Manual"}
                </span>
              </div>

              <div className="mp-card-body">
                <h3 className="mp-card-title">{product.name}</h3>
                <p className="mp-card-price">{getDisplayLabel(product)}</p>

                <div className="mp-card-meta-row">
                  <span className={`mp-type-tag ${product.weightType === "fixed" ? "mp-type-tag--fixed" : "mp-type-tag--variable"}`}>
                    {product.weightType === "fixed" ? "📦 Fixed Pack" : "⚖️ Variable"}
                  </span>
                  <button
                    className="mp-switch-btn"
                    onClick={() => handleSwitchType(product._id)}
                    title="Change fixed/variable type"
                  >
                    ⇄ Switch Type
                  </button>
                </div>

                <button
                  className="mp-edit-btn"
                  onClick={() => handleEdit(product._id)}
                >
                  Edit Product
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default MyProductsPage