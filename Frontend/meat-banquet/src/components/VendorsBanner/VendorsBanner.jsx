import { useEffect, useState } from 'react'
import Axios from 'axios'
import './VendorBanner.css'

function VendorsBanner() {

  const [hasActiveVendor, setHasActiveVendor] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {

    const fetchVendors = async () => {

      try {

        const res = await Axios.get(
          import.meta.env.VITE_Active_Vendors_Url
        )

        const activeVendors = res.data.activeVendors.filter(
          vendor =>
            vendor.status === "approved" &&
            vendor.isActive === true
        )

        setHasActiveVendor(activeVendors.length > 0)

      } catch (error) {

        console.log(error)

      } finally {

        setLoading(false)

      }

    }

    fetchVendors()

  }, [])

  if (loading) {
    return null
  }

  // If at least one vendor is active,
  // don't show anything.
  if (hasActiveVendor) {
    return null
  }

  // No active vendors
  return (
    <section className="no-vendors" role="status">

      <span className="nv-pill">
        <span className="nv-dot" aria-hidden="true" />
        Currently closed
      </span>

      <div className="nv-icon" aria-hidden="true">🏪</div>

      <h2 className="nv-title">No vendors are available right now</h2>
      <p className="nv-sub">
        All vendors are offline at the moment. Orders open again during our daily hours.
      </p>

      <div className="nv-info">
        <div className="nv-info-item">
          <span className="nv-info-icon" aria-hidden="true">🕒</span>
          <div className="nv-info-text">
            <span className="nv-info-label">Ordering hours</span>
            <strong className="nv-info-value">7:00 AM – 6:00 PM</strong>
          </div>
        </div>

        <div className="nv-info-item">
          <span className="nv-info-icon" aria-hidden="true">🛒</span>
          <div className="nv-info-text">
            <span className="nv-info-label">In the meantime</span>
            <strong className="nv-info-value">Add items to your cart and come back during active hours</strong>
          </div>
        </div>
      </div>

    </section>
  )
}

export default VendorsBanner