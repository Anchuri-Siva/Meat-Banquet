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
    <div className="no-vendors">
        <h2>No Vendors Available Right Now 😔</h2>
        <p>
          Currently, no vendors are active.
        </p>
        <p>
          🕒 You can place orders between <strong>7:00 AM – 6:00 PM</strong>
        </p>
        <p>
          🛒 Add items to your cart and come back during active hours!
        </p>
      </div>
  )
}

export default VendorsBanner