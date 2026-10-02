import { useEffect, useState } from 'react'
import Axios from 'axios'
import './ProductVendorBanner.css'

function ProductVendorsBanner({ productId, onVendorSelect, selectedVendorId, setHasVendors }) {

    const [vendors, setVendors]         = useState([])
    const [lowestPrice, setLowestPrice] = useState(0)
    const [loading, setLoading]         = useState(true)

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                const res = await Axios.get(
                    `${import.meta.env.VITE_Vendors_ProductId_Url}/${productId}`
                )
                const list = res.data.products || []
                setVendors(list)
                setLowestPrice(res.data.lowestPrice)
                setHasVendors(list.length > 0)
            } catch {
                setHasVendors(false)
            } finally {
                setLoading(false)
            }
        }
        fetchVendors()
    }, [productId])

    if (loading) return (
        <div className="pvb-skeleton">
            {[1, 2].map(i => <div key={i} className="pvb-skeleton-card" />)}
        </div>
    )

    if (vendors.length === 0) return (
        <div className="pvb-empty">
            <span className="pvb-empty-icon">🏪</span>
            <p>No vendors available right now.</p>
            <p className="pvb-empty-sub">Check back later or add to cart to order when a vendor is online.</p>
        </div>
    )

    return (
        <div className="pvb-list">
            {vendors.map((v, idx) => {
                const vid = v.vendorId._id
                const isSelected = vid === selectedVendorId
                const isBest = v.price === lowestPrice
                const priceDiff = v.price - lowestPrice

                return (
                    <button
                        key={vid}
                        className={`pvb-card ${isSelected ? "pvb-card--selected" : ""}`}
                        onClick={() => onVendorSelect({
                            _id: vid,
                            productId: v._id, 
                            shopName: v.vendorId.shopName,
                            name: v.vendorId.name,
                            price: v.price
                        })}
                        type="button"
                    >
                        {/* Left — rank + selection indicator */}
                        <div className="pvb-rank">
                            {isSelected
                                ? <span className="pvb-check">✓</span>
                                : <span className="pvb-num">{idx + 1}</span>
                            }
                        </div>

                        {/* Center — shop info */}
                        <div className="pvb-info">
                            <div className="pvb-name-row">
                                <span className="pvb-name">{v.vendorId.shopName}</span>
                                {isBest && <span className="pvb-best">Best price</span>}
                            </div>

                            <div className="pvb-meta">
                                {/* Rating */}
                                {v.vendorId.totalRatings > 0 ? (
                                    <span className="pvb-meta-item pvb-meta-item--rating">
                                        ⭐ {v.vendorId.rating?.toFixed(1)} ({v.vendorId.totalRatings})
                                    </span>
                                ) : (
                                    <span className="pvb-meta-item pvb-meta-item--new">New shop</span>
                                )}

                                {/* Location */}
                                {v.vendorId.shopAddress?.area && (
                                    <span className="pvb-meta-item">
                                        📍 {v.vendorId.shopAddress.area}
                                    </span>
                                )}

                                {/* Timings */}
                                {v.vendorId.timings?.openTime && (
                                    <span className="pvb-meta-item">
                                        🕐 {v.vendorId.timings.openTime}–{v.vendorId.timings.closeTime}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Right — price */}
                        <div className="pvb-price-col">
                            <span className="pvb-price">₹{v.price}</span>
                            {priceDiff > 0 && (
                                <span className="pvb-price-diff">+₹{priceDiff}</span>
                            )}
                        </div>
                    </button>
                )
            })}
        </div>
    )
}

export default ProductVendorsBanner