import VendorsBanner from "../../components/VendorsBanner/VendorsBanner"
import Axios from 'axios'
import { Link, useLoaderData, useNavigate } from "react-router-dom"
import './HomePage.css'
import Footer from "../Footer/Footer"
import Logo from '../../assets/logo.png'
import { useEffect, useState } from "react"
import { optimizeImage } from '../../utils/optimizeImage'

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
    return { products: response.data.products, category }
  } catch (error) {
    console.log(error)
    return { products: [], category }
  }
}

const CATEGORIES = [
  { key: "chicken", label: "Chicken", emoji: "🐔" },
  { key: "mutton", label: "Mutton", emoji: "🐐" },
]

function HomePage() {
  const { products, category } = useLoaderData()
  const navigate = useNavigate()

  const [reviews, setReviews] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [marketPrice, setMarketPrice] = useState(null)

  useEffect(() => { fetchReviews(1) }, [])
  useEffect(() => { fetchMarketPrice(category) }, [category])

  const fetchReviews = async (pageNum) => {
    try {
      setLoadingMore(true)
      const res = await Axios.get(`${import.meta.env.VITE_BASE_REVIEW_URL}/reviews?page=${pageNum}`)
      if (pageNum === 1) setReviews(res.data.reviews)
      else setReviews(prev => [...prev, ...res.data.reviews])
      setHasMore(res.data.hasMore)
    } catch (err) {
      console.log(err)
    } finally {
      setLoadingMore(false)
    }
  }

  const fetchMarketPrice = async (category) => {
    try {
      setMarketPrice(null)
      const res = await Axios.get(`${import.meta.env.VITE_BASE_URL}/market-price?category=${category}`)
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

  const catLabel = category.charAt(0).toUpperCase() + category.slice(1)

  // ── market price derived values ──
  let dir = "flat", delta = null, timeStr = null
  if (marketPrice && marketPrice.todayPrice !== null) {
    const { todayPrice, yesterdayPrice, updatedAt } = marketPrice
    delta = yesterdayPrice != null ? +(todayPrice - yesterdayPrice).toFixed(2) : null
    dir = delta === null || delta === 0 ? "flat" : delta > 0 ? "up" : "down"
    timeStr = updatedAt
      ? new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : null
  }

  return (
    <>
      <main className="hp-page">
        <div className="hp-inner">

          {/* ── INTRO ── */}
          <section className="hp-intro">
            <h1 className="hp-intro-title">Fresh meat from local vendors, delivered to your door</h1>
            <div className="hp-intro-chips">
              <span>✅ Compare vendors</span>
              <span>💵 Pay on delivery</span>
              <span>📈 Fair daily rates</span>
            </div>
          </section>

          {/* ── MARKET PRICE ── */}
          {marketPrice && marketPrice.todayPrice !== null ? (
            <section className={`hp-market hp-market--${dir}`}>
              <div className="hp-market-left">
                <div className="hp-market-eyebrow">
                  <span className="hp-live-dot" /> Today's rate
                </div>
                <h2 className="hp-market-title">{catLabel} market price</h2>
                <p className="hp-market-note">
                  Our prices follow the daily market rate, so you always know why they change.
                </p>
              </div>

              <div className="hp-market-right">
                <div className="hp-market-price">
                  <span className="hp-rupee">₹</span>
                  <span className="hp-price-num">{marketPrice.todayPrice}</span>
                  <span className="hp-per">/ kg</span>
                </div>

                {delta !== null && (
                  <span className="hp-delta">
                    {delta > 0 && `▲ ₹${delta} from yesterday`}
                    {delta < 0 && `▼ ₹${Math.abs(delta)} from yesterday`}
                    {delta === 0 && `— No change today`}
                  </span>
                )}
                {timeStr && <span className="hp-updated">Updated {timeStr}</span>}
              </div>
            </section>
          ) : (
            <section className="hp-market hp-market--loading">
              <div className="hp-skel hp-skel--a" />
              <div className="hp-skel hp-skel--b" />
            </section>
          )}
          {/* ── CLOSING NOTICE ── */}
<section className="hp-notice" role="status">
  <div className="hp-notice-icon">🙏</div>
  <div className="hp-notice-body">
    <span className="hp-notice-tag">Important notice</span>
    <h2 className="hp-notice-title">Meat Banquet is closed for now</h2>
    <p className="hp-notice-text">
      We are no longer taking orders. Thank you to every customer who ordered,
      every vendor who trusted us, and every delivery partner who showed up.
      Over 300+ orders were delivered in Rajamahendravaram because of you.
    </p>
    <p className="hp-notice-text">
      Thank you for being part of this journey.
    </p>
  </div>
</section>

          {/* ── CATEGORY ── */}
          <div className="hp-cats">
            {CATEGORIES.map(c => (
              <button
                key={c.key}
                className={`hp-cat ${category === c.key ? "hp-cat--active" : ""}`}
                onClick={() => navigate(`/?category=${c.key}`)}
              >
                <span>{c.emoji}</span> {c.label}
              </button>
            ))}
          </div>

          {/* ── PRODUCTS ── */}
<div className="hp-section-head">
  <h2 className="hp-section-title">{catLabel} cuts</h2>
  <p className="hp-section-sub">Tap a product to compare vendors and prices</p>
</div>

{products && products.length > 0 ? (
  <div className="hp-grid">
    {products.map((product) => {
      const isFixed = product.weightType === 'fixed'
      const weightInfo = isFixed ? fixedWeightLabel(product.fixedWeight) : null
      const outOfStock = product.inStock === false

      const imgSrc = product.image
        ? `${optimizeImage(product.image, 400)}${product.updatedAt ? `?v=${new Date(product.updatedAt).getTime()}` : ''}`
        : Logo

      const cardBody = (
        <>
          <div className="hp-card-img-wrap">
            <img src={imgSrc} alt={product.name} className="hp-card-img" loading="lazy" />
            {outOfStock ? (
              <span className="hp-card-badge hp-card-badge--oos">Out of stock</span>
            ) : (
              <span className="hp-card-badge">{isFixed ? "Fixed pack" : "Fresh"}</span>
            )}
          </div>

          <div className="hp-card-body">
            <h3 className="hp-card-title">{product.name}</h3>

            {isFixed ? (
              <>
                <p className="hp-card-price">
                  ₹{product.lowestPrice}<span> / pack</span>
                </p>
                {weightInfo && <p className="hp-card-pack">📦 {weightInfo}</p>}
              </>
            ) : (
              <p className="hp-card-price">
                <em>From</em> ₹{(product.lowestPrice / 2).toFixed(0)}<span> / 500g</span>
              </p>
            )}

            <span className="hp-card-cta">
              {outOfStock ? "Notify me when back" : "View vendors →"}
            </span>
          </div>
        </>
      )

      return outOfStock ? (
        <div key={product.productId} className="hp-card hp-card--oos">
          {cardBody}
        </div>
      ) : (
        <Link key={product.productId} to={`/product/${product.productId}`} className="hp-card">
          {cardBody}
        </Link>
      )
    })}
  </div>
) : (
  <div className="hp-empty">
    <div className="hp-empty-icon">🥩</div>
    <p>No products available right now</p>
  </div>
)}
          

          {/* ── REVIEWS ── */}
          <section className="hp-reviews">
            <div className="hp-section-head">
              <h2 className="hp-section-title">What customers say</h2>
            </div>

            {reviews.length > 0 ? (
              <div className="hp-reviews-grid">
                {reviews.map((rev) => (
                  <div key={rev._id} className="hp-review">
                    <div className="hp-review-top">
                      <div className="hp-review-avatar">
                        {(rev.userId?.name || "U").charAt(0).toUpperCase()}
                      </div>
                      <div className="hp-review-who">
                        <p className="hp-review-name">{rev.userId?.name || "User"}</p>
                        <p className="hp-review-vendor">{rev.vendorId?.shopName}</p>
                      </div>
                      <span className="hp-review-stars">
                        {"★".repeat(rev.rating)}<i>{"★".repeat(5 - rev.rating)}</i>
                      </span>
                    </div>

                    {rev.comment && <p className="hp-review-text">“{rev.comment}”</p>}

                    <p className="hp-review-date">
                      {new Date(rev.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric", month: "short", year: "numeric"
                      })}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="hp-reviews-empty">No reviews yet. Be the first to review!</p>
            )}

            {hasMore && reviews.length > 0 && (
              <div className="hp-load-more">
                <button onClick={handleLoadMore} disabled={loadingMore}>
                  {loadingMore ? "Loading…" : "See more reviews"}
                </button>
              </div>
            )}
          </section>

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