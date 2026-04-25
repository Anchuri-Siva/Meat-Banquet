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
    ) : activeVendors.length === 0 ? (
      
      // ✅ EMPTY STATE UI
      <div className="no-vendors">
        <h2>No Vendors Available Right Now 😔</h2>
        <p>
          Currently, no vendors are active.
        </p>
        <p>
          🕒 You can place orders between <strong>7:00 AM – 9:00 PM</strong>
        </p>
        <p>
          🛒 Add items to your cart and come back during active hours!
        </p>
      </div>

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

                  <div className="image-wrapper">
                    <img
                      src={vendor.shopImage}
                      alt={vendor.shopName}
                      className="vendor-img"
                    />

                    <span className={`status-badge ${vendor.isActive ? "open" : "closed"}`}>
                      {vendor.isActive ? "Open" : "Closed"}
                    </span>
                  </div>

                  <div className="vendor-body">
                    <h5 className="vendor-title">
                      {vendor.shopName}
                    </h5>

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