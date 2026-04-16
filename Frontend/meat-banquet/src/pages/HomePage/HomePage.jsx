import VendorsBanner from "../../components/VendorsBanner/VendorsBanner"
import Axios from 'axios'
import { Link, useLoaderData } from "react-router-dom"
import './HomePage.css'
import Footer from "../Footer/Footer"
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


export const homeLoader = async () => {
  const cached = localStorage.getItem("products")
  const cachedTime = localStorage.getItem("products_time")

  const now = Date.now()
  const TEN_MINUTES = 10 * 60 * 1000

  // ✅ Use cache if it's fresh
  if (cached && cachedTime && (now - cachedTime < TEN_MINUTES)) {
    return JSON.parse(cached)
  }

  try {
    const response = await Axios.get(import.meta.env.VITE_LOWEST_PRODUCT_URL)

    localStorage.setItem("products", JSON.stringify(response.data.products))
    localStorage.setItem("products_time", now)

    return response.data.products
  } catch (error) {
    console.log(error)
    return cached ? JSON.parse(cached) : []
  }
}

function HomePage() {
  const products = useLoaderData();
  return (
    <>

      <main className="container mt-4 body">
          <>
            <div className="hero-text">
              <h1>Fresh Meat <span>From Trusted Local Vendors</span></h1>
              <p>Best quality. Market price. Delivered fresh to your doorstep.</p>
            </div>

            <div className="row g-3">
              {products?.map((product) => {
                const isFixed = product.weightType === 'fixed'
                const weightInfo = isFixed ? fixedWeightLabel(product.fixedWeight) : null

                return (
                  <div key={product.productId} className="col-12 col-sm-6 col-md-4 col-lg-3">
                    <Link to={`/product/${product.productId}`}>
                      <div className="card h-100 shadow-sm">
                        <img
                          src={product.image|| Logo}
                          alt={product.name}
                          className="card-img-top"
                          style={{ height: '180px', objectFit: 'cover' }}
                        />
                        <div className="card-body">
                          <h5 className="card-title">{product.name}</h5>

                          {isFixed ? (
                            <>
                              <p className="card-text text-muted">
                                ₹{product.lowestPrice} / pack
                              </p>
                              {weightInfo && (
                                <p className="card-text" style={{ fontSize: '12px', color: '#888' }}>
                                  📦 {weightInfo}
                                </p>
                              )}
                            </>
                          ) : (
                            <p className="card-text text-muted">
                              Starting from ₹{product.lowestPrice}/{product.unit}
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
              })}
            </div>
          </>
      </main>

      <div className="active-serving-vendors">
        <VendorsBanner />
      </div>
      <Footer />
    </>
  )
}

export default HomePage
