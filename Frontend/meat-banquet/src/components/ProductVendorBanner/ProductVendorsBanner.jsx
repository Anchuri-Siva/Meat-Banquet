import { useEffect, useState } from 'react'
import Axios from 'axios'
import './ProductVendorBanner.css'
import { Link } from 'react-router-dom'

function ProductVendorsBanner({ productId, onVendorSelect, selectedVendorId, setHasVendors }) {

    const [activeServingVendors, setActiveServingVendors] = useState([])
    const [lowestPrice, setLowestPrice] = useState(0)
    const [loading, setLoading] = useState(true)

    useEffect(() => { 
        const fetchVendors = async () => {
            try {
                const response = await Axios.get(
                    `${import.meta.env.VITE_Vendors_ProductId_Url}/${productId}`
                )
                const vendors = response.data.products || []
                setActiveServingVendors(vendors)
                setLowestPrice(response.data.lowestPrice) 
                setHasVendors(vendors.length > 0)
            } catch (error) {
                console.log(error)
                setHasVendors(false)
            } finally {
                setLoading(false)
            }
        }
        fetchVendors()
    }, [productId])

    // ── NO AUTO-SELECT ───────────────────────────────────────
    // Removed the useEffect that automatically called onVendorSelect
    // with the lowest-price vendor. That was silently pushing a vendor
    // into the cart whenever the user just viewed a product page.
    // The user must explicitly tap a vendor card to select one.

    if (!loading && activeServingVendors.length === 0) {
        return (
            <main className="container mt-4">
                <h3 className="text-center" style={{ color: 'red', marginTop: '10px' }}>
                    🚫 Currently no vendors available. You can add to cart and order later.
                </h3>
            </main>
        )
    }

    return (
        <main className="container mt-4 body">
            {loading ? (
                <h2 className="text-center">Loading vendors...</h2>
            ) : (
                <>
                    <h2 className="mb-4 text-center text">
                        Active vendors serving this product right now
                    </h2>

                    <div className="row g-3">
                        {activeServingVendors.map((vendor) => (
                            <div key={vendor.vendorId._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <div
                                    className={`card h-100 shadow-sm ${vendor.vendorId._id === selectedVendorId ? 'selected' : ''}`}
                                    onClick={() => onVendorSelect({
                                        _id: vendor.vendorId._id,
                                        shopName: vendor.vendorId.shopName,
                                        price: vendor.price
                                    })}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <img
                                        src={vendor.vendorId?.shopImage}
                                        alt={vendor.vendorId?.shopName}
                                        className="card-img-top"
                                        style={{ height: '180px', objectFit: 'cover' }}
                                    />
                                    <div className="card-body">
                                        <h5 className="card-title">{vendor.vendorId.shopName}</h5>
                                        <p className="card-text">
                                            ₹{vendor.price}
                                            {vendor.price === lowestPrice && (
                                                <span style={{
                                                    color: 'white',
                                                    background: 'green',
                                                    padding: '2px 6px',
                                                    borderRadius: '6px',
                                                    fontSize: '12px',
                                                    marginLeft: '6px'
                                                }}>
                                                    BEST
                                                </span>
                                            )}
                                            {vendor.price > lowestPrice && (
                                                <span style={{ color: '#888' }}>
                                                    {' '}+₹{vendor.price - lowestPrice}
                                                </span>
                                            )}
                                        </p>
                                        {/* ⭐ Rating Section */}
                                        <div style={{ marginTop: '6px' }}>
                                        {vendor.vendorId.totalRatings > 0 ? (
                                            <span style={{ fontSize: '14px' }}>
                                            ⭐ {vendor.vendorId.rating} ({vendor.vendorId.totalRatings})
                                            </span>
                                        ) : (
                                            <span style={{
                                            fontSize: '12px',
                                            color: '#777',
                                            background: '#f1f1f1',
                                            padding: '2px 6px',
                                            borderRadius: '6px'
                                            }}>
                                            ⭐ New
                                            </span>
                                        )}
                                        </div>

                                        <Link to={`/vendor/${vendor.vendorId?._id}`}>
                                            <button
                                                className="btn btn-sm w-100"
                                                style={{ background: '#7A1E1E', color: 'white' }}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                View More
                                            </button>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </main>
    )
}

export default ProductVendorsBanner
