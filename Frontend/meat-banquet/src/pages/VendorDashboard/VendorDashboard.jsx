import React, { useEffect, useState } from "react";
import Axios from "axios";

// Layout Components
import VendorNavbar from "./VendorNavbar";
import VendorSidebar from "./VendorSidebar";

// Dashboard Pages
import ProfilePage from "../DashboardPages/ProfilePage";
import AddProductPage from "../DashboardPages/AddProductPage";
import MyProductsPage from "../DashboardPages/MyProductsPage";
import CurrentOrdersPage from "../DashboardPages/CurrentOrdersPage";
import MyOrdersPage from "../DashboardPages/MyOrdersPage";
import MyEarningsPage from "../DashboardPages/MyEarningsPage";
import { useLocation } from "react-router-dom"


function VendorDashboard() {

  const location = useLocation()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const page = params.get("page")

    if (page) {
      setActivePage(page)
    }
  }, [location.search])

  // ================= STATE =================

  const [vendor, setVendor] = useState(null);
  const [status, setStatus] = useState("loading");
  const params = new URLSearchParams(location.search)
  const initialPage = params.get("page") || "profile"

  const [activePage, setActivePage] = useState(initialPage)


  // ================= FETCH VENDOR PROFILE =================

  useEffect(() => {

    const fetchProfile = async () => {

      try {

        const token = localStorage.getItem("vendorToken");

        const response = await Axios.get(
          import.meta.env.VITE_VENDOR_PROFILE_URL,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const vendorData = response.data;

        setVendor(vendorData);
        setStatus("approved");

      } catch (error) {

        console.log("Vendor profile fetch error:", error);

      }

    };

    fetchProfile();

  }, []);


  // ================= LOADING SCREEN =================

  if (status === "loading") {
    return <h2>Loading dashboard...</h2>;
  }


  // ================= PENDING APPROVAL SCREEN =================

  if (status === "pending") {
    return (
      <h2>
        ⏳ Your shop is waiting for admin approval
      </h2>
    );
  }


  // ================= REJECTED SCREEN =================

  if (status === "rejected") {
    return (
      <h2>
        ❌ Your registration was rejected
      </h2>
    );
  }


  // ================= PAGE SWITCHING LOGIC =================

  const renderPage = () => {

    switch (activePage) {

      case "profile":
        return <ProfilePage vendor={vendor} />;

      case "addProducts":
        return <AddProductPage vendor={vendor} />;

      case "myProducts":
        return <MyProductsPage vendor={vendor} />;

      case "currentOrders":
        return <CurrentOrdersPage vendor={vendor} />;

      case "myOrders":
        return <MyOrdersPage vendor={vendor} />;

      case "earnings":
        return <MyEarningsPage vendor={vendor} />;

      default:
        return <ProfilePage vendor={vendor} />;

    }

  };


  // ================= MAIN DASHBOARD LAYOUT =================

  return (

    <div className="vendor-dashboard-container">

      {/* Top Navbar */}
      <VendorNavbar />


      {/* Sidebar + Content Layout */}
      <div className="dashboard-layout">

        {/* Sidebar */}
        <VendorSidebar
          vendor={vendor}
        />


        {/* Main Content */}
        <div className="dashboard-content">
          {renderPage()}
        </div>

      </div>

    </div>

  );

}

export default VendorDashboard;