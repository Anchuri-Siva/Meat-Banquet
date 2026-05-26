import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import './VendorDedicatedPage.css'
import { useParams } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import Logo from '../../assets/logo.png'

function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ")
}

function VendorDedicatedPage() {
  const [vendor, setVendor] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const { id } = useParams()
  const { addToCart } = useCart()

  const [reviews, setReviews] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [showAllReviews, setShowAllReviews] = useState(false)

  const visibleReviews = showAllReviews
  ? reviews
  : reviews.slice(0, 5)
  const [showFullDesc, setShowFullDesc] = useState(false)

  const fetchReviews = async () => {
    try {
      const res = await Axios.get(
        `${import.meta.env.VITE_BASE_REVIEW_URL}/reviews/vendor/${id}?page=1`
      )

      setReviews(res.data.reviews)
      setHasMore(res.data.hasMore)
    } catch (err) {
      console.log(err)
    }
  }
  useEffect(() => {
    const getVendor = async () => {
      try {
        const res = await Axios.get(`${import.meta.env.VITE_Vendors_VendorId_Url}/${id}`)
        setVendor(res.data.vendor)
      } catch (err) {
        console.log(err)
      } finally {
        setIsLoading(false)
      }
    }
    if (id) {
    getVendor()
    fetchReviews()
  }
    
  }, [id])
  


  return (
    <>

      {vendor && (
        <>
          <div className="vendor-dedicated-page" key={vendor._id}>

            {/* LEFT SIDE IMAGE */}
            <div className="vendor-image">
              <img src={vendor.shopImage || Logo} alt={vendor.name} />
            </div>

            {/* RIGHT SIDE DETAILS */}
            <div className="vendor-info">
              <div>
                <h1>{vendor.shopName}</h1>
                <h5>Owner: {vendor.name}</h5>
              </div>
              <div>
                <h6>About Us:</h6>
                <p className={`description ${showFullDesc ? "" : "description--clamped"}`}>
                  {vendor.description}
                </p>
                {vendor.description?.length > 200 && (
                  <button
                    className="desc-toggle-btn"
                    onClick={() => setShowFullDesc(!showFullDesc)}
                  >
                    {showFullDesc ? "See Less ▲" : "See More ▼"}
                  </button>
                )}

                <div className="vendor-meta">
                  <span className="vendor-badge">Trusted Vendor</span>

                  <span className="vendor-rating">
                    ⭐ {vendor.rating?.toFixed(1) || "0.0"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <section className="reviews-section">
            <h3>Customer Reviews</h3>

            {reviews.filter(r => r.comment).length === 0 ? (
              <p>No written reviews yet</p>
            ) : (
              <>
                {visibleReviews
                  .filter(r => r.comment)
                  .map((review) => (
                    <div key={review._id} className="review-card">

                      <div className="review-top">
                        <span className="review-user">
                          😊 {review.userId?.name}
                        </span>

                        <span className="verified-badge">✔ Verified</span>

                        <span className="review-rating">
                          ⭐ {review.rating}
                        </span>
                      </div>

                      <p className="review-text">{review.comment}</p>

                      <p className="review-date">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}

                {/* 👇 SEE MORE BUTTON */}
                {reviews.length > 5 && !showAllReviews && (
                  <div style={{ textAlign: 'center', marginTop: '10px' }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => setShowAllReviews(true)}
                    >
                      See More Reviews
                    </button>
                  </div>
                )}

                {/* 👇 SHOW LESS BUTTON */}
                {showAllReviews && (
                  <div style={{ textAlign: 'center', marginTop: '10px' }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => setShowAllReviews(false)}
                    >
                      Show Less
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* MENU */}
          <main className="vendor-menu">
            {isLoading ? (
              <h2>Loading...</h2>
            ) : (
              <div className="row g-3">
                <h3 className="menu-heading">Menu</h3>

                {vendor.itemMenu?.map((product) => {
                  const isFixed = product.weightType === 'fixed'
                  const weightInfo = isFixed ? fixedWeightLabel(product.fixedWeight) : null

                  return (
                    <div key={product._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                      <div className={`card h-100 shadow-sm ${!product.isAvailable ? 'out-of-stock' : ''}`}>
                        <img
                          src={product.image}
                          alt={product.name}
                          className="card-img-top"
                          style={{ height: '180px', objectFit: 'cover' }}
                        />
                        <div className="card-body">
                          <h5 className="card-title">{product.name}</h5>

                          {/* Price line */}
                          {isFixed ? (
                            <p className="card-text text-muted">₹{product.price} / pack</p>
                          ) : (
                            <p className="card-text text-muted">₹{product.price}/{product.unit}</p>
                          )}

                          {/* Fixed weight info */}
                          {isFixed && weightInfo && (
                            <p className="card-text" style={{ fontSize: '12px', color: '#888', marginBottom: '6px' }}>
                              📦 {weightInfo}
                            </p>
                          )}

                          <button
                            className="add-cart btn btn-sm w-100"
                            disabled={!product.isAvailable}
                            onClick={() => addToCart(
                              product,
                              { _id: vendor._id, name: vendor.name, shopName: vendor.shopName },
                              isFixed ? 1 : 1   // fixed always 1, variable defaults to 1 (user can change in cart/dedicated page)
                            )}
                          >
                            {product.isAvailable ? "Add to Cart" : "Out of Stock"}
                          </button>

                          {!product.isAvailable && (
                            <h6 style={{ marginTop: '8px' }}>
                              <span className="badge text-bg-secondary">Out of Stock</span>
                            </h6>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              
            )}
            
          </main>
        </>
      )}
    </>
  )
}

export default VendorDedicatedPage