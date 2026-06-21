import VendorsBanner from "../../components/VendorsBanner/VendorsBanner"
import Axios from 'axios'
import { Link, useLoaderData } from "react-router-dom"
import './HomePage.css'
import Footer from "../Footer/Footer"
import Logo from '../../assets/logo.png'
import { useEffect, useState } from "react"


function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ")
}


export const homeLoader = async () => {
  try {
    const response = await Axios.get(import.meta.env.VITE_LOWEST_PRODUCT_URL)
    return response.data.products
  } catch (error) {
    console.log(error)
    return []
  }
}


function HomePage() {
  const products = useLoaderData();

  const [reviews, setReviews] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const [marketPrice, setMarketPrice] = useState(null)

  useEffect(() => {
    fetchReviews(1)
    fetchMarketPrice()
  }, [])

  const fetchReviews = async (pageNum) => {
    try {
      setLoadingMore(true)
      const res = await Axios.get(`${import.meta.env.VITE_BASE_REVIEW_URL}/reviews?page=${pageNum}`)
      if (pageNum === 1) {
        setReviews(res.data.reviews)
      } else {
        setReviews(prev => [...prev, ...res.data.reviews])
      }
      setHasMore(res.data.hasMore)
    } catch (err) {
      console.log(err)
    } finally {
      setLoadingMore(false)
    }
  }

  const fetchMarketPrice = async () => {
    try {
      const res = await Axios.get(
        `${import.meta.env.VITE_BASE_URL}/market-price`
      )
      setMarketPrice(res.data)
    } catch (err) {
      console.log(err)
    }
  }

  const handleLoadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchReviews(nextPage)
  }

  return (
    <>
      <main className="container mt-4 body">

        {/* MARKET PRICE CARD */}
        <div className="market-price-card">
          <h4>🐔 Today Chicken Price</h4>

          {marketPrice ? (
            <>
              <p className="today-price">
                ₹{marketPrice.todayPrice ?? "--"} / kg
              </p>

              {marketPrice.yesterdayPrice !== null && (
                <p className="yesterday-price">
                  Yesterday: ₹{marketPrice.yesterdayPrice}
                </p>
              )}
            </>
          ) : (
            <p style={{ opacity: 0.6 }}>Fetching latest market price...</p>
          )}
        </div>

        {/* PRODUCTS GRID */}
        <div className="row g-3">
          {products && products.length > 0 ? (
            products.map((product) => {
              const isFixed = product.weightType === 'fixed'
              const weightInfo = isFixed ? fixedWeightLabel(product.fixedWeight) : null

              return (
                <div key={product.productId} className="col-12 col-sm-6 col-md-4 col-lg-3">
                  <Link to={`/product/${product.productId}`}>
                    <div className="card h-100 shadow-sm">
                      <img
                        src={product.image ? `${product.image}?v=${new Date(product.updatedAt).getTime()}` : Logo}
                        alt={product.name}
                        className="card-img-top"
                        style={{ height: '180px', objectFit: 'cover' }}
                      />
                      <div className="card-body">
                        <h5 className="card-title">{product.name}</h5>

                        {isFixed ? (
                          <>
                            <p className="card-text text-muted">₹{product.lowestPrice} / pack</p>
                            {weightInfo && (
                              <p className="card-text" style={{ fontSize: '12px', color: '#888' }}>
                                📦 {weightInfo}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="card-text text-muted">
                            Starting from ₹{(product.lowestPrice / 2).toFixed(0)} / 500g
                          </p>
                        )}

                        <button
                          className="btn btn-sm w-100"
                          style={{ background: '#7A1E1E', color: 'white' }}
                        >
                          View Vendors
                        </button>
                      </div>
                    </div>
                  </Link>
                </div>
              )
            })
          ) : (
            <h4>No products available</h4>
          )}
        </div>

        {/* REVIEWS SECTION */}
        <div className="reviews-section">
          <h4 className="section-label">Customer Reviews</h4>

          <div className="reviews-grid">
            {reviews.length > 0 ? (
              reviews.map((rev) => (
                <div key={rev._id} className="review-card">

                  {/* TOP ROW — name + stars */}
                  <div className="review-top">
                    <span className="review-username">{rev.userId?.name || "User"}</span>
                    <span className="review-stars">{"⭐".repeat(rev.rating)}</span>
                  </div>

                  {/* VENDOR NAME */}
                  <p className="review-vendor">{rev.vendorId?.shopName}</p>

                  {/* COMMENT */}
                  {rev.comment && (
                    <p className="review-text">"{rev.comment}"</p>
                  )}

                  {/* DATE */}
                  <p className="review-date">
                    {new Date(rev.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric"
                    })}
                  </p>

                </div>
              ))
            ) : (
              <p className="reviews-empty">No reviews yet. Be the first to review!</p>
            )}
          </div>

          {hasMore && (
            <div className="reviews-load-more">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? "Loading..." : "See More Reviews"}
              </button>
            </div>
          )}
        </div>

      </main>

      <div className="active-serving-vendors">
        <VendorsBanner />
      </div>
      <Footer />
    </>
  )
}

export default HomePage
