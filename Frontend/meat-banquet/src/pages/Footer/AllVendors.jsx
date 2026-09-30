import { useEffect, useMemo, useState } from 'react'
import Axios from 'axios'
import './AllVendors.css'
import { Link } from 'react-router-dom'

function SkeletonCard() {
  return (
    <div className="av-card av-skeleton">
      <div className="av-skeleton-img" />
      <div className="av-card-body">
        <div className="av-skeleton-line av-skeleton-line--title" />
        <div className="av-skeleton-line av-skeleton-line--sub" />
      </div>
    </div>
  )
}

function AllVendors() {
  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const res = await Axios.get(import.meta.env.VITE_ALL_VENDORS_URL)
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

  const filteredVendors = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return vendors
    return vendors.filter(v =>
      v.shopName?.toLowerCase().includes(term) ||
      v.shopAddress?.area?.toLowerCase().includes(term) ||
      v.shopAddress?.city?.toLowerCase().includes(term)
    )
  }, [vendors, search])

  const openCount = vendors.filter(v => v.isActive).length

  return (
    <main className="av-page">
      <div className="av-inner">

        <div className="av-header">
          <h1 className="av-title">All Vendors</h1>
          <p className="av-subtitle">
            {loading
              ? "Loading vendors near you…"
              : `${vendors.length} vendor${vendors.length !== 1 ? "s" : ""} · ${openCount} open right now`}
          </p>
        </div>

        {!loading && vendors.length > 0 && (
          <div className="av-search">
            <span className="av-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search by shop name or area…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="av-search-clear" onClick={() => setSearch("")}>✕</button>
            )}
          </div>
        )}

        {loading && (
          <div className="av-grid">
            {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {!loading && vendors.length === 0 && (
          <div className="av-empty">
            <div className="av-empty-icon">🏪</div>
            <p className="av-empty-title">No vendors yet</p>
            <p className="av-empty-sub">Check back soon — new vendors are joining regularly.</p>
          </div>
        )}

        {!loading && vendors.length > 0 && filteredVendors.length === 0 && (
          <p className="av-no-match">No vendors match "{search}"</p>
        )}

        {!loading && filteredVendors.length > 0 && (
          <div className="av-grid">
            {filteredVendors.map((vendor) => (
              <Link key={vendor._id} to={`/vendor/${vendor._id}`} className="av-card">

                <div className="av-card-img-wrap">
                  {vendor.shopImage ? (
                    <img src={vendor.shopImage} alt={vendor.shopName} className="av-card-img" loading="lazy" />
                  ) : (
                    <div className="av-card-img av-card-img--empty">🏪</div>
                  )}
                  <span className={`av-status ${vendor.isActive ? "av-status--open" : "av-status--closed"}`}>
                    {vendor.isActive ? "Open" : "Closed"}
                  </span>
                </div>

                <div className="av-card-body">
                  <h3 className="av-card-title">{vendor.shopName}</h3>

                  <div className="av-card-meta">
                    {vendor.totalRatings > 0 ? (
                      <span className="av-rating">⭐ {vendor.rating?.toFixed(1)} ({vendor.totalRatings})</span>
                    ) : (
                      <span className="av-new">New shop</span>
                    )}
                  </div>

                  {(vendor.shopAddress?.area || vendor.shopAddress?.city) && (
                    <p className="av-card-address">
                      📍 {[vendor.shopAddress?.area, vendor.shopAddress?.city].filter(Boolean).join(", ")}
                    </p>
                  )}

                  <span className="av-card-cta">View shop →</span>
                </div>

              </Link>
            ))}
          </div>
        )}

      </div>
    </main>
  )
}

export default AllVendors