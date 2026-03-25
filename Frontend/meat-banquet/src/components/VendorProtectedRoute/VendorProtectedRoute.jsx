import React from "react"
import { Navigate } from "react-router-dom"

function VendorProtectedRoute({ children }) {

  const token = localStorage.getItem("vendorToken")

  if (!token) {

    return (
      <Navigate
        to="/vendor/login"
      />
    )

  }

  return children
}

export default VendorProtectedRoute