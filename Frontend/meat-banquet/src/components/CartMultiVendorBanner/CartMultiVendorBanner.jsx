import { useEffect, useState } from 'react'
import Axios from 'axios'
import './CartMultiVendorBanner.css'
import { Link } from 'react-router-dom'

function CartMultiVendorsBanner({ cartItems, selectedVendorId, onVendorSelect, onClose }) {

    const [vendors, setVendors] = useState([])
    const [priced, setPriced] = useState([])
    const [loadingVendors, setLoadingVendors] = useState(true)
    const [loadingPrices, setLoadingPrices] = useState(false)

    const productNames = [...new Set(cartItems.map(i => i.name))]

    // Step 1 — find vendors who serve every product name in the cart
    useEffect(() => {
        const fetchVendors = async () => {
            setLoadingVendors(true)
            try {
                const response = await Axios.post(
                    import.meta.env.VITE_Common_Vendors_Url,
                    { productNames }
                )
                setVendors(response.data.vendors || [])
            } catch (error) {
                console.log(error)
                setVendors([])
            } finally {
                setLoadingVendors(false)
            }
        }
        fetchVendors()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [JSON.stringify(productNames)])

    // Step 2 — fetch each qualifying vendor's real product list UP FRONT,
    // so we can show the true cart total per vendor before selection, and
    // so picking a vendor never needs another network call (that's what 404'd before).
    useEffect(() => {
        if (vendors.length === 0) {
            setPriced([])
            return
        }

        let cancelled = false

        const fetchAllPrices = async () => {
            setLoadingPrices(true)

            const results = await Promise.all(
                vendors.map(async (vendor) => {
                    try {
                        const res = await Axios.get(
                            `${import.meta.env.VITE_VENDOR_PRODUCTS_URL}/${vendor._id}`
                        )
                        const vendorProducts = res.data.productlist || []

                        let totalPrice = 0
                        let complete = true

                        const matchedProducts = cartItems.map(item => {
                            const found = vendorProducts.find(
                                p => p.name.toLowerCase() === item.name.toLowerCase()
                            )
                            if (!found) {
                                complete = false
                                return null
                            }
                            totalPrice += found.price * (item.quantity || 1)
                            return {
                                originalProductId: item.productId,
                                name: found.name,
                                price: found.price,
                                productId: found._id
                            }
                        })

                        // defensive — "/common" should already guarantee full coverage,
                        // but never show a vendor as selectable if it turns out incomplete
                        if (!complete) return null

                        return { ...vendor, totalPrice, matchedProducts }
                    } catch (err) {
                        console.log(`Failed to fetch products for ${vendor.shopName}:`, err.message)
                        return null
                    }
                })
            )

            if (cancelled) return

            const valid = results.filter(Boolean).sort((a, b) => a.totalPrice - b.totalPrice)
            setPriced(valid)
            setLoadingPrices(false)
        }

        fetchAllPrices()
        return () => { cancelled = true }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [vendors])

    const lowestTotal = priced.length > 0 ? priced[0].totalPrice : 0
    const loading = loadingVendors || loadingPrices

    const handleVendorSelect = (vendor) => {
        // already have everything we need — no fetch here, nothing to 404
        onVendorSelect(vendor._id, vendor.name, vendor.shopName, vendor.matchedProducts)
        onClose()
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

            {!loading && priced.length === 0 && (
                <div className="cmv-empty">
                    <span className="cmv-empty-icon">🚫</span>
                    <p>No vendor is serving all the items you selected.</p>
                    <p className="cmv-empty-sub">Try removing an item, or check back later or call this number for help: 9948978547.</p>
                </div>
            )}

            {!loading && priced.length > 0 && (
                <div className="cmv-list">
                    {priced.map((vendor) => {
                        const isSelected = vendor._id === selectedVendorId
                        const isBest = vendor.totalPrice === lowestTotal
                        const priceDiff = vendor.totalPrice - lowestTotal

                        return (
                            <div
                                key={vendor._id}
                                className={`cmv-card ${isSelected ? "cmv-card--selected" : ""}`}
                                onClick={() => handleVendorSelect(vendor)}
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
                                        {isBest && <span className="cmv-best">Best price</span>}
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
                                </div>

                                <div className="cmv-price-col">
                                    <span className="cmv-price">₹{Math.round(vendor.totalPrice)}</span>
                                    {priceDiff > 0 && (
                                        <span className="cmv-price-diff">+₹{Math.round(priceDiff)}</span>
                                    )}
                                    <Link
                                        to={`/vendor/${vendor._id}`}
                                        className="cmv-view-btn"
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

export default CartMultiVendorsBanner