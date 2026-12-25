import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import './VendorDedicatedPage.css'
import { useParams } from 'react-router-dom'
import { useCart } from '../../../../context/CartContext'
import Logo from '../../../../assets/logo.png'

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
    <main className="vdp-page">
      {vendor && (
        <div className="vdp-inner">

          {/* ── HERO ── */}
          <section className="vdp-hero" key={vendor._id}>
            <div className="vdp-hero-img">
              <img src={vendor.shopImage || Logo} alt={vendor.name} />
            </div>

            <div className="vdp-hero-info">
              <div className="vdp-chips">
                <span>✅ Trusted Vendor</span>
                <span>⭐ {vendor.rating?.toFixed(1) || "0.0"}</span>
              </div>

              <h1 className="vdp-hero-title">{vendor.shopName}</h1>
              <p className="vdp-hero-owner">Owner: {vendor.name}</p>

              <div className="vdp-about">
                <h2 className="vdp-about-head">About us</h2>
                <p className={`vdp-about-text ${showFullDesc ? "" : "vdp-about-text--clamped"}`}>
                  {vendor.description}
                </p>
                {vendor.description?.length > 200 && (
                  <button
                    type="button"
                    className="vdp-about-toggle"
                    onClick={() => setShowFullDesc(!showFullDesc)}
                  >
                    {showFullDesc ? "See Less ▲" : "See More ▼"}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* ── REVIEWS ── */}
          <section className="vdp-reviews">
            <div className="vdp-section-head">
              <h2 className="vdp-section-title">Customer Reviews</h2>
            </div>

            {reviews.filter(r => r.comment).length === 0 ? (
              <p className="vdp-reviews-empty">No written reviews yet</p>
            ) : (
              <>
                <div className="vdp-reviews-grid">
                  {visibleReviews
                    .filter(r => r.comment)
                    .map((review) => (
                      <div key={review._id} className="vdp-review">
                        <div className="vdp-review-top">
                          <div className="vdp-review-avatar">
                            {(review.userId?.name || "U").charAt(0).toUpperCase()}
                          </div>
                          <div className="vdp-review-who">
                            <p className="vdp-review-name">{review.userId?.name}</p>
                            <p className="vdp-review-verified">✔ Verified</p>
                          </div>
                          <span className="vdp-review-stars">⭐ {review.rating}</span>
                        </div>

                        <p className="vdp-review-text">{review.comment}</p>

                        <p className="vdp-review-date">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                </div>

                {reviews.length > 5 && !showAllReviews && (
                  <div className="vdp-load-more">
                    <button type="button" onClick={() => setShowAllReviews(true)}>
                      See More Reviews
                    </button>
                  </div>
                )}

                {showAllReviews && (
                  <div className="vdp-load-more">
                    <button type="button" onClick={() => setShowAllReviews(false)}>
                      Show Less
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* ── MENU ── */}
          <section className="vdp-menu">
            <div className="vdp-section-head">
              <h2 className="vdp-section-title">Menu</h2>
              <p className="vdp-section-sub">Add items to your cart from this vendor</p>
            </div>

            {isLoading ? (
              <h2 className="vdp-loading">Loading...</h2>
            ) : (
              <div className="vdp-grid">
                {vendor.itemMenu?.map((product) => {
                  const isFixed = product.weightType === 'fixed'
                  const weightInfo = isFixed ? fixedWeightLabel(product.fixedWeight) : null

                  return (
                    <div
                      key={product._id}
                      className={`vdp-card ${!product.isAvailable ? 'vdp-card--oos' : ''}`}
                    >
                      <div className="vdp-card-img-wrap">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="vdp-card-img"
                          loading="lazy"
                        />
                        {!product.isAvailable ? (
                          <span className="vdp-card-badge vdp-card-badge--oos">Out of stock</span>
                        ) : (
                          <span className="vdp-card-badge">{isFixed ? "Fixed pack" : "Fresh"}</span>
                        )}
                      </div>

                      <div className="vdp-card-body">
                        <h3 className="vdp-card-title">{product.name}</h3>

                        {isFixed ? (
                          <p className="vdp-card-price">₹{product.price}<span> / pack</span></p>
                        ) : (
                          <p className="vdp-card-price">₹{product.price}<span>/{product.unit}</span></p>
                        )}

                        {isFixed && weightInfo && (
                          <p className="vdp-card-pack">📦 {weightInfo}</p>
                        )}

                        <button
                          type="button"
                          className="vdp-cart-btn"
                          disabled={!product.isAvailable}
                          onClick={() => addToCart(
                            product,
                            { _id: vendor._id, name: vendor.name, shopName: vendor.shopName },
                            isFixed ? 1 : 1   // fixed always 1, variable defaults to 1 (user can change in cart/dedicated page)
                          )}
                        >
                          {product.isAvailable ? "Add to Cart" : "Out of Stock"}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

        </div>
      )}
    </main>
  )
}

export default VendorDedicatedPage