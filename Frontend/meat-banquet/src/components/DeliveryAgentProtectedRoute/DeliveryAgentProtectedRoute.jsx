import React from "react";
import { Navigate, useLocation } from "react-router-dom";

function DeliveryProtectedRoute({ children }) {

  const token = localStorage.getItem("deliveryToken");
  const location = useLocation();

  if (!token) {
    return (
      <Navigate
        to={`/delivery-agent/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  return children;
}

export default DeliveryProtectedRoute;