import VendorsBanner from "../../components/VendorsBanner/VendorsBanner"
import Axios from 'axios'
import { Link, useLoaderData } from "react-router-dom"
import './HomePage.css'
import Footer from "../Footer/Footer"
import Logo from '../../assets/logo.png'
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"



function fixedWeightLabel(fw) {
  if (!fw) return ""
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g – ${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ")
}



export const homeLoader = async ({ request }) => {
  const url = new URL(request.url)
  const category = url.searchParams.get("category") || "chicken"

  try {
    const response = await Axios.get(
      `${import.meta.env.VITE_LOWEST_PRODUCT_URL}?category=${category}`
    )
    return {
      products: response.data.products,
      category
    }
  } catch (error) {
    console.log(error)
    return { products: [], category }
  }
}


function HomePage() {

  const { products, category } = useLoaderData()
  const navigate = useNavigate()

  const [reviews, setReviews] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const [marketPrice, setMarketPrice] = useState(null)

  useEffect(() => {
  fetchReviews(1)
  }, [])

  useEffect(() => {
    fetchMarketPrice(category)
  }, [category])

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

  const fetchMarketPrice = async (category) => {
  try {
    const res = await Axios.get(
      `${import.meta.env.VITE_BASE_URL}/market-price?category=${category}`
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
{marketPrice && marketPrice.todayPrice !== null && (() => {
  const { todayPrice, yesterdayPrice, updatedAt } = marketPrice

  const delta =
    yesterdayPrice != null
      ? +(todayPrice - yesterdayPrice).toFixed(2)
      : null

  const dir =
    delta === null
      ? 'price-flat'
      : delta > 0
      ? 'price-up'
      : delta < 0
      ? 'price-down'
      : 'price-flat'

  const timeStr = updatedAt
    ? new Date(updatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    : null

  return (

    
    <div className={`market-price-card ${dir}`}>

      {/* LEFT */}
      <div className="market-left">
        <div className="market-eyebrow">
          <span className="market-live-dot" />
          Today's rate
        </div>

        <div className="market-title">
          {category.charAt(0).toUpperCase() + category.slice(1)} market price
        </div>

        <div className="market-note">
          We set our prices based on the daily market rate — so you always know why they change.
        </div>
      </div>

      {/* RIGHT */}
      <div className="market-right">
        <div className="market-main">
          <span className="market-rupee">₹</span>
          <span className="today-price">{todayPrice}</span>
          <span className="per-kg">/ kg</span>
        </div>

        {delta !== null && (
          <div className="market-change">
            {delta > 0 && `▲ ₹${delta} from yesterday`}
            {delta < 0 && `▼ ₹${Math.abs(delta)} from yesterday`}
            {delta === 0 && `━ No change today`}
          </div>
        )}

        {timeStr && (
          <div className="market-updated">
            Updated {timeStr}
          </div>
        )}
      </div>

    </div>
  )
})()}


  
  {!marketPrice && (
    <div className="market-price-card">
      <p className="loading-text">Fetching latest market price...</p>
    </div>
  )}

      <div className="category-filter">
        <button
          className={category === "chicken" ? "active" : ""}
          onClick={() => navigate("/?category=chicken")}
        >
          Chicken
        </button>

        <button
          className={category === "mutton" ? "active" : ""}
          onClick={() => navigate("/?category=mutton")}
        >
          Mutton
        </button>
      </div>

      {/* THANK YOU + CLOSING NOTICE */}
<div className="thankyou-card">
  <div className="thankyou-left">
    <span className="thankyou-emoji">🙏</span>
    <div>
      <h4 className="thankyou-title">Thank you for being part of this journey</h4>
      <p className="thankyou-body">
        Meat Banquet started as one person's idea to help local vendors go digital — 
        and you made it real with every order. We're proud to have served you.
      </p>
    </div>
  </div>

  <div className="thankyou-divider" />

  <div className="thankyou-right">
    <span className="thankyou-badge">📢 Important notice</span>
    <p className="thankyou-invest">
      We are temporarily pausing operations from <strong>15th September 2026 </strong> 
      to expand, register officially, and come back stronger. 
      We'll be back soon — bigger and better.
    </p>
    <p className="thankyou-invest" style={{ marginTop: '6px' }}>
      For inquiries or investment: <strong>9948978547</strong>
    </p>
  </div>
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
