import { useEffect, useState } from 'react'
import Axios from 'axios'
import './CartMultiVendorBanner.css'
import { Link } from 'react-router-dom'

function CartMultiVendorsBanner({ ProductNames, selectedVendorId, onVendorSelect, onClose }) {

    const [activeServingVendors, setActiveServingVendors] = useState([])
    const [loading, setLoading] = useState(true)
    const [selectingId, setSelectingId] = useState(null)

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                const response = await Axios.post(
                    import.meta.env.VITE_Common_Vendors_Url,
                    { productNames: ProductNames }
                )
                setActiveServingVendors(response.data.vendors || [])
            } catch (error) {
                console.log(error)
            } finally {
                setLoading(false)
            }
        }
        fetchVendors()
    }, [JSON.stringify(ProductNames)])

    const handleVendorSelect = async (vendor) => {
        setSelectingId(vendor._id)
        try {
            const res = await Axios.get(
                `${import.meta.env.VITE_Product_Api_Url}/products/${vendor._id}`
            )
            const vendorProducts = res.data.productlist || []

            const matchedProducts = ProductNames.map(name => {
                const found = vendorProducts.find(
                    p => p.name.toLowerCase() === name.toLowerCase()
                )
                return found ? { name: found.name, price: found.price, productId: found._id} : null
            }).filter(Boolean)

            onVendorSelect(vendor._id, vendor.name, vendor.shopName, matchedProducts)
            onClose()
        } catch (err) {
            console.log("Failed to fetch vendor products:", err)
            onVendorSelect(vendor._id, vendor.name, vendor.shopName, [])
            onClose()
        } finally {
            setSelectingId(null)
        }
    }

    return (
        <main className="cmv-page">

            <div className="cmv-header">
                <h2 className="cmv-title">Vendors serving all your items</h2>
                <button className="cmv-close-btn" onClick={onClose}>Close ✖</button>
            </div>

            {loading && (
                <div className="cmv-skeleton">
                    {[1, 2, 3].map(i => <div key={i} className="cmv-skeleton-card" />)}
                </div>
            )}

            {!loading && activeServingVendors.length === 0 && (
                <div className="cmv-empty">
                    <span className="cmv-empty-icon">🚫</span>
                    <p>No vendor is serving all the items you selected.</p>
                    <p className="cmv-empty-sub">Try removing an item, or check back later or call this number for help: 9948978547.</p>
                </div>
            )}

            {!loading && activeServingVendors.length > 0 && (
                <div className="cmv-list">
                    {activeServingVendors.map((vendor) => {
                        const isSelected = vendor._id === selectedVendorId
                        const isSelecting = selectingId === vendor._id

                        return (
                            <div
                                key={vendor._id}
                                className={`cmv-card ${isSelected ? "cmv-card--selected" : ""} ${isSelecting ? "cmv-card--loading" : ""}`}
                                onClick={() => !selectingId && handleVendorSelect(vendor)}
                            >
                                <div className="cmv-avatar">
                                    {vendor.shopImage ? (
                                        <img src={vendor.shopImage} alt={vendor.shopName} />
                                    ) : (
                                        <span className="cmv-avatar-fallback">
                                            {vendor.shopName?.[0]?.toUpperCase() || "V"}
                                        </span>
                                    )}
                                </div>

                                <div className="cmv-info">
                                    <div className="cmv-name-row">
                                        <span className="cmv-name">{vendor.shopName}</span>
                                        {isSelected && <span className="cmv-selected-tag">Selected</span>}
                                    </div>

                                    <div className="cmv-meta">
                                        {vendor.totalRatings > 0 ? (
                                            <span className="cmv-meta-item cmv-meta-item--rating">
                                                ⭐ {vendor.rating?.toFixed(1)} ({vendor.totalRatings})
                                            </span>
                                        ) : (
                                            <span className="cmv-meta-item cmv-meta-item--new">New shop</span>
                                        )}

                                        {vendor.shopAddress?.area && (
                                            <span className="cmv-meta-item">📍 {vendor.shopAddress.area}</span>
                                        )}
                                    </div>

                                    {isSelecting && (
                                        <p className="cmv-fetching">Fetching prices…</p>
                                    )}
                                </div>

                                <div className="cmv-actions">
                                    <Link
                                        to={`/vendor/${vendor._id}`}
                                        className="cmv-view-btn"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        View
                                    </Link>
                                    {isSelected ? (
                                        <span className="cmv-check">✓</span>
                                    ) : (
                                        <span className="cmv-arrow">›</span>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

        </main>
    )
}

export default CartMultiVendorsBanner