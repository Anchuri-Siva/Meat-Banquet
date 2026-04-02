import { useEffect, useState } from 'react'
import Axios from 'axios'
import './AllVendors.css'
import { Link } from 'react-router-dom'
import NavBar from '../../components/NavBar/Navbar'

function AllVendors() {

  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {

    const fetchVendors = async () => {
      try {
        const res = await Axios.get(import.meta.env.VITE_ALL_VENDORS_URL)

        // ✅ Filter only APPROVED vendors (important)
        const approvedVendors = res.data.vendorsData.filter(
          v => v.status === "approved"
        )

        setVendors(approvedVendors)

      } catch (error) {
        console.log(error)
      } finally {
        setLoading(false)
      }
    }

    fetchVendors()

  }, [])

  return (
    <>
      <NavBar />

      <main className="allvendors-wrapper">

        {loading ? (
          <h2>Loading Vendors...</h2>
        ) : (
          <>
            <h2 className="allvendors-title">
              All Registered Vendors
            </h2>

            <div className="row g-3">

              {vendors.map((vendor) => (

                <div key={vendor._id} className="col-12 col-sm-6 col-md-4 col-lg-3">

                  <Link to={`/vendor/${vendor._id}`}>

                    <div className="allvendor-card">

                      {/* IMAGE */}
                      <div className="image-wrapper">

                        <img
                          src={vendor.shopImage}
                          alt={vendor.shopName}
                          className="allvendor-img"
                        />

                        {/* ✅ STATUS BADGE USING isActive */}
                        <span className={`status-badge ${vendor.isActive ? "open" : "closed"}`}>
                          {vendor.isActive ? "Open" : "Closed"}
                        </span>

                      </div>

                      {/* BODY */}
                      <div className="allvendor-body">

                        <h5 className="allvendor-title-text">
                          {vendor.shopName}
                        </h5>

                        <p className="allvendor-desc">
                          {vendor.description}
                        </p>

                        <p className="vendor-city">
                          📍 {vendor.shopAddress?.area}, {vendor.shopAddress?.city}
                        </p>

                        <button className="allvendor-btn">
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
    </>
  )
}

export default AllVendors