import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./AdminReviews.css";

function StarDisplay({ rating }) {
  return (
    <span>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ color: s <= rating ? "gold" : "#ccc" }}>★</span>
      ))}
    </span>
  );
}

function AdminReviews() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedVendor, setExpandedVendor] = useState(null);

  const [price, setPrice] = useState("")
  const [updating, setUpdating] = useState(false)

  const token = localStorage.getItem("adminToken");
  const [category, setCategory] = useState("chicken")

  const fetchReviews = async () => {
    try {
      const res = await Axios.get(
        `${import.meta.env.VITE_BASE_REVIEW_URL}/admin/reviews/by-vendor`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setData(res.data.data || []);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };
  const updateMarketPrice = async () => {
    try {
      setUpdating(true)

      await Axios.put(
        `${import.meta.env.VITE_BASE_URL}/market-price/${category}`,
        { price },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      alert("Price updated successfully")
      setPrice("")
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update price")
    } finally {
      setUpdating(false)
    }
  }

  useEffect(() => {
    fetchReviews();
  }, []);
  // Add this function inside AdminReviews, after fetchReviews
    const toggleVendorActive = async (vendorId, currentStatus) => {
    try {
        const fd = new FormData()
        fd.append("isActive", !currentStatus)
        await Axios.put(
        `${import.meta.env.VITE_UPDATE_VENDOR_URL}/${vendorId}`,
        fd,
        { headers: { Authorization: `Bearer ${token}` } }
        )
        fetchReviews()
    } catch (err) {
        alert(err.response?.data?.message || "Failed to update vendor")
    }
    }

  const toggleVisibility = async (reviewId, current) => {
    try {
      await Axios.patch(
        `${import.meta.env.VITE_BASE_REVIEW_URL}/admin/review/${reviewId}/visibility`,
        { isVisible: !current },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchReviews();
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  const deleteReview = async (reviewId) => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      await Axios.delete(
        `${import.meta.env.VITE_BASE_REVIEW_URL}/admin/review/${reviewId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchReviews();
    } catch (err) {
      alert(err.response?.data?.message || "Failed");
    }
  };

  if (loading) return <p className="ar-empty">Loading reviews...</p>;

  return (
    
    <div className="ar-page">
      <div className="market-update-box">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="chicken">Chicken</option>
          <option value="mutton">Mutton</option>
        </select>
        <h3>Update {category.charAt(0).toUpperCase() + category.slice(1)} Price</h3>

        <input
          type="number"
          placeholder="Enter price (₹/kg)"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <button onClick={updateMarketPrice} disabled={updating}>
          {updating ? "Updating..." : "Update Price"}
        </button>
      </div>
      <div className="ar-header">
        <h2 className="ar-title">Reviews Management</h2>
        <p className="ar-sub">{data.length} approved vendors</p>
      </div>

      {data.length === 0 && (
        <p className="ar-empty">No approved vendors found.</p>
      )}

      {data.map(({ vendor, reviews, totalReviews, visibleCount }) => (
        <div key={vendor._id} className="ar-vendor-card">

          {/* VENDOR HEADER — click to expand */}
          <div
            className="ar-vendor-header"
            onClick={() =>
              setExpandedVendor(
                expandedVendor === vendor._id ? null : vendor._id
              )
            }
          >
            <div className="ar-vendor-left">
              <img
                src={vendor.shopImage || "/logo.png"}
                alt={vendor.shopName}
                className="ar-vendor-img"
              />
              <div>
                <p className="ar-vendor-name">{vendor.shopName}</p>
                <p className="ar-vendor-owner">{vendor.name}</p>
              </div>
            </div>

            <div className="ar-vendor-stats">
                <span className="ar-stat">
                    ⭐ {vendor.rating?.toFixed(1) || "0.0"}
                </span>
                <span className="ar-stat">{totalReviews} reviews</span>
                <span className="ar-stat ar-visible">{visibleCount} visible</span>

                {/* ── ACTIVE TOGGLE ── */}
                <button
                    className={`ar-active-btn ${vendor.isActive ? "ar-active-btn--on" : "ar-active-btn--off"}`}
                    onClick={(e) => {
                    e.stopPropagation() // prevent expanding/collapsing vendor
                    toggleVendorActive(vendor._id, vendor.isActive)
                    }}
                >
                    {vendor.isActive ? "🟢 Active" : "🔴 Inactive"}
                </button>

                <span className="ar-chevron">
                    {expandedVendor === vendor._id ? "▲" : "▼"}
                </span>
                </div>
          </div>

          {/* REVIEWS LIST — shown when expanded */}
          {expandedVendor === vendor._id && (
            <div className="ar-reviews-list">
              {reviews.length === 0 ? (
                <p className="ar-no-reviews">No reviews yet for this vendor.</p>
              ) : (
                reviews.map((review) => (
                  <div
                    key={review._id}
                    className={`ar-review-row ${!review.isVisible ? "ar-hidden" : ""}`}
                  >
                    <div className="ar-review-top">
                      <div>
                        <span className="ar-reviewer">
                          👤 {review.userId?.name || "Unknown"}
                        </span>
                        <StarDisplay rating={review.rating} />
                        {!review.isVisible && (
                          <span className="ar-hidden-badge">Hidden</span>
                        )}
                      </div>
                      <span className="ar-review-date">
                        {new Date(review.createdAt).toLocaleDateString("en-GB")}
                      </span>
                    </div>

                    {review.comment && (
                      <p className="ar-review-comment">"{review.comment}"</p>
                    )}

                    <div className="ar-review-meta">
                      <span className="ar-order-info">
                        Order ₹{review.orderId?.totalAmount || "—"}
                      </span>
                    </div>

                    <div className="ar-review-actions">
                      <button
                        className={`ar-btn ${review.isVisible ? "ar-btn--hide" : "ar-btn--show"}`}
                        onClick={() => toggleVisibility(review._id, review.isVisible)}
                      >
                        {review.isVisible ? "🙈 Hide" : "👁 Show"}
                      </button>
                      <button
                        className="ar-btn ar-btn--delete"
                        onClick={() => deleteReview(review._id)}
                      >
                        🗑 Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default AdminReviews;