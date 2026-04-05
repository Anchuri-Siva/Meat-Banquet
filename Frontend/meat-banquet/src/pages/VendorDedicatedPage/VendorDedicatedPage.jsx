import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import Navbar from '../../components/NavBar/Navbar'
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
    getVendor()
  }, [id])

  return (
    <>
      <Navbar />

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
                <p className="description">{vendor.description}</p>
                <span className="vendor-badge">Trusted Vendor</span>
              </div>
            </div>
          </div>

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
