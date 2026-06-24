import React, { useEffect, useState } from 'react'
import './MyProductsPage.css'
import Axios from 'axios'
import { useNavigate } from 'react-router-dom'

function MyProductsPage({ vendor }) {

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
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
        const res = await Axios.get(
          `${import.meta.env.VITE_VENDOR_PRODUCTS_URL}/${vendor._id}`
        )
        setProducts(res.data.productlist)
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

  return (
    <div className="container mt-4 body">

      <h2 className="text text-center mb-4">My Products</h2>

      {loading ? (
        <h3>Loading...</h3>
      ) : products.length === 0 ? (
        <h4 className="text-center">No products added yet</h4>
      ) : (
        <div className="row g-3">
          {products.map((product) => (
            <div
              key={product._id}
              className="col-12 col-sm-6 col-md-4 col-lg-3"
            >
              <div className={`card h-100 shadow-sm ${!product.isAvailable ? "card-out-of-stock" : ""}`}>

                {/* IMAGE */}
                <div className="card-img-wrapper">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="card-img-top"
                  />

                  {!product.isAvailable && (
                    <span className="product-oos-badge">Out of Stock</span>
                  )}
                </div>

                {/* BODY */}
                <div className="card-body">
                  <h5 className="card-title">{product.name}</h5>

                  <p className="card-text text-muted">
                    {getDisplayLabel(product)}
                  </p>


                  {/* OPTIONAL META */}
                  <p className="product-meta">
                    {product.weightType === "fixed" ? "Fixed Pack" : "Variable"}
                    <span style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      color: product.pricingMode === "market" ? "#1565c0" : "#5c1515"
                    }}>
                      {product.pricingMode === "market" ? "📈 Auto-price" : "✍️ Manual"}
                    </span>
                  </p>

                  <button
                    className="btn btn-sm w-100 edit-btn"
                    onClick={() => handleEdit(product._id)}
                  >
                    Edit Product
                  </button>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default MyProductsPage