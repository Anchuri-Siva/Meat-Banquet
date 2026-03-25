import React, { useEffect, useState } from "react"
import Axios from "axios"

function VendorDashboard() {

  const [status, setStatus] = useState("loading")

  useEffect(() => {

    const fetchProfile = async () => {

      try {

        const token =
          localStorage.getItem("vendorToken")

        const response =
          await Axios.get(
            import.meta.env.VITE_VENDOR_PROFILE_URL,
            {
              headers: {
                Authorization:
                  `Bearer ${token}`
              }
            }
          )

        setStatus(response.data.status)

      } catch (error) {

        console.log(error)

      }

    }

    fetchProfile()

  }, [])

  if (status === "loading")
    return <h2>Loading dashboard...</h2>

  if (status === "pending")
    return (
      <h2>
        ⏳ Your shop is waiting for admin approval
      </h2>
    )

  if (status === "rejected")
    return (
      <h2>
        ❌ Your registration was rejected
      </h2>
    )

  return (
    <h2>
      ✅ Welcome to Vendor Dashboard
    </h2>
  )

}

export default VendorDashboard