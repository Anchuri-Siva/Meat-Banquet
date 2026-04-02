import { useEffect, useState } from 'react'
import Axios from 'axios'
import './VendorBanner.css'
import { Link } from 'react-router-dom'

function VendorsBanner() {

  const [activeVendors, setActiveVendors] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const res = await Axios.get(import.meta.env.VITE_Active_Vendors_Url)

        // ✅ Only approved vendors (safety)
        const filtered = res.data.activeVendors.filter(
          v => v.status === "approved"
        )

        setActiveVendors(filtered)

      } catch (error) {
        console.log(error)
      } finally {
        setLoading(false)
      }
    }

    fetchVendors()
  }, [])

  return (
    <main className="vendors-wrapper">

      {loading ? (
        <h2>Loading...</h2>
      ) : (
        <>
          <h2 className="vendors-title">
            Active Vendors At this moment
          </h2>

          <div className="row g-3">

            {activeVendors.map((vendor) => (

              <div key={vendor._id} className="col-12 col-sm-6 col-md-4 col-lg-3">

                <Link to={`/vendor/${vendor._id}`}>

                  <div className="vendor-card">

                    {/* IMAGE */}
                    <div className="image-wrapper">

                      <img
                        src={vendor.shopImage}
                        alt={vendor.shopName}
                        className="vendor-img"
                      />

                      {/* ✅ STATUS BADGE */}
                      <span className={`status-badge ${vendor.isActive ? "open" : "closed"}`}>
                        {vendor.isActive ? "Open" : "Closed"}
                      </span>

                    </div>

                    {/* BODY */}
                    <div className="vendor-body">

                      <h5 className="vendor-title">
                        {vendor.shopName}
                      </h5>

                      <p className="vendor-desc">
                        {vendor.description}
                      </p>

                      <p className="vendor-city">
                        📍 {vendor.shopAddress?.area}, {vendor.shopAddress?.city}
                      </p>

                      <button className="vendor-btn">
                        View Shop
                      </button>

                    </div>

                  </div>

                </Link>

              </div>

            ))}

          </div>
        </>
      )}

    </main>
  )
}

export default VendorsBanner