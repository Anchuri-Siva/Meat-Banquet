import { useEffect, useState } from 'react'
import Axios from 'axios'
import './CartVendorBanner.css'
import { Link } from 'react-router-dom'

function CartVendorsBanner({ productId, onVendorSelect, selectedVendorId, setHasVendors, onClose }) {

    const [activeServingVendors, setActiveServingVendors] = useState([])
    const [lowestPrice, setLowestPrice] = useState(0)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                const response = await Axios.get(`${import.meta.env.VITE_Vendors_ProductId_Url}/${productId}`)
                const vendor = response.data.products || []
                setActiveServingVendors(vendor)
                setLowestPrice(response.data.lowestPrice)
                setHasVendors(vendor.length > 0)
            } catch (error) {
                console.log(error)
                setHasVendors(false)
            } finally {
                setLoading(false)
            }
        }
        fetchVendors()
    }, [productId])

    if (!loading && activeServingVendors?.length === 0) {
        return (
            <main className="cvb-page">
                <div className="cvb-empty">
                    <span className="cvb-empty-icon">🚫</span>
                    <p>Currently no vendors available for this product.</p>
                    <p className="cvb-empty-sub">You can add to cart and order later.</p>
                </div>
            </main>
        )
    }

    return (
        <main className="cvb-page">

            <div className="cvb-header">
                <h2 className="cvb-title">Vendors serving this product right now</h2>
                <button className="cvb-close-btn" onClick={onClose}>Close ✖</button>
            </div>

            {loading && (
                <div className="cvb-skeleton">
                    {[1, 2, 3].map(i => <div key={i} className="cvb-skeleton-card" />)}
                </div>
            )}

            {!loading && (
                <div className="cvb-list">
                    {activeServingVendors?.map((vendor) => {
                        const vid = vendor.vendorId._id
                        const isSelected = vid === selectedVendorId
                        const isBest = vendor.price === lowestPrice
                        const priceDiff = vendor.price - lowestPrice

                        return (
                            <div
                                key={vid}
                                className={`cvb-card ${isSelected ? "cvb-card--selected" : ""}`}
                                onClick={() => {
                                    onVendorSelect(vid, vendor.vendorId.name, vendor.vendorId.shopName, vendor.price)
                                    onClose()
                                }}
                            >
                                <div className="cvb-avatar">
                                    {vendor.vendorId?.shopImage ? (
                                        <img src={vendor.vendorId.shopImage} alt={vendor.vendorId.shopName} />
                                    ) : (
                                        <span className="cvb-avatar-fallback">
                                            {vendor.vendorId?.shopName?.[0]?.toUpperCase() || "V"}
                                        </span>
                                    )}
                                </div>

                                <div className="cvb-info">
                                    <div className="cvb-name-row">
                                        <span className="cvb-name">{vendor.vendorId.shopName}</span>
                                        {isBest && <span className="cvb-best">Best price</span>}
                                    </div>

                                    <div className="cvb-meta">
                                        {vendor.vendorId.totalRatings > 0 ? (
                                            <span className="cvb-meta-item cvb-meta-item--rating">
                                                ⭐ {vendor.vendorId.rating?.toFixed(1)} ({vendor.vendorId.totalRatings})
                                            </span>
                                        ) : (
                                            <span className="cvb-meta-item cvb-meta-item--new">New shop</span>
                                        )}

                                        {vendor.vendorId.shopAddress?.area && (
                                            <span className="cvb-meta-item">📍 {vendor.vendorId.shopAddress.area}</span>
                                        )}
                                    </div>
                                </div>

                                <div className="cvb-price-col">
                                    <span className="cvb-price">₹{vendor.price}</span>
                                    {priceDiff > 0 && (
                                        <span className="cvb-price-diff">+₹{priceDiff}</span>
                                    )}
                                    <Link
                                        to={`/vendor/${vendor.vendorId?._id}`}
                                        className="cvb-view-btn"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        View
                                    </Link>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

        </main>
    )
}

export default CartVendorsBanner