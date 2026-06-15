import { useEffect, useState } from 'react' 
import Axios from 'axios'
import './CartMultiVendorBanner.css'
import { Link } from 'react-router-dom'

function CartMultiVendorsBanner({ ProductNames, selectedVendorId, onVendorSelect, onClose }) {

    const [activeServingVendors, setActiveServingVendors] = useState([])
    const [loading, setLoading] = useState(true)
    // Track which vendor card is being loaded (price fetch)
    const [selectingId, setSelectingId] = useState(null)

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                console.log("🚀 Sending productNames:", ProductNames) 
                const response = await Axios.post(
                    import.meta.env.VITE_Common_Vendors_Url,
                    { productNames: ProductNames }
                )
                console.log("✅ Backend response:", response.data)
                setActiveServingVendors(response.data.vendors || [])
            } catch (error) {
                console.log(error)
            } finally {
                setLoading(false)
            }
        }
        fetchVendors()
    }, [JSON.stringify(ProductNames)])

    // When a vendor is selected, fetch their actual product prices
    // so Cart.jsx can update each item's price correctly
    const handleVendorSelect = async (vendor) => {
        setSelectingId(vendor._id)
        try {
            // Fetch all products for this vendor
            const res = await Axios.get(
                `${import.meta.env.VITE_Product_Api_Url}/products/${vendor._id}`
            )
            const vendorProducts = res.data.productlist || []

            // Build a list matching ProductNames with their vendor-specific prices
            const matchedProducts = ProductNames.map(name => {
                const found = vendorProducts.find(
                    p => p.name.toLowerCase() === name.toLowerCase()
                )
                return found ? { name: found.name, price: found.price } : null
            }).filter(Boolean)

            // Pass vendor info + per-product prices to Cart.jsx
            onVendorSelect(vendor._id, vendor.name, vendor.shopName, matchedProducts)
            onClose()
        } catch (err) {
            console.log("Failed to fetch vendor products:", err)
            // Fallback: select vendor without price update
            onVendorSelect(vendor._id, vendor.name, vendor.shopName, [])
            onClose()
        } finally {
            setSelectingId(null)
        }
    }

    if (!loading && activeServingVendors.length === 0) {
        return (
            <main className="container mt-4">
                <h3 className="text-center" style={{ color: 'red', marginTop: '10px' }}>
                    🚫 No vendor is serving all the items you selected.
                </h3>
                <button className="close-btn" onClick={onClose}>Close ✖</button>
            </main>
        )
    }

    return (
        <main className="container mt-4 body">
            {loading ? (
                <h2>Loading...</h2>
            ) : (
                <>
                    <div className="banner-header">
                        <h2 className="text">Active Vendors serving all selected products</h2>
                        <button className="close-btn" onClick={onClose}>Close ✖</button>
                    </div>

                    <div className="row g-3">
                        {activeServingVendors.map((vendor) => (
                            <div key={vendor._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <div
                                    className={`card h-100 shadow-sm ${vendor._id === selectedVendorId ? 'selected' : ''}`}
                                    onClick={() => handleVendorSelect(vendor)}
                                    style={{ cursor: selectingId === vendor._id ? 'wait' : 'pointer' }}
                                >
                                    <img
                                        src={vendor?.shopImage}
                                        alt={vendor?.shopName}
                                        className="card-img-top"
                                        style={{ height: '180px', objectFit: 'cover' }}
                                    />
                                    <div className="card-body">
                                        <h5 className="card-title">{vendor.shopName}</h5>
                                        {selectingId === vendor._id && (
                                            <p style={{ fontSize: '12px', color: '#888' }}>Fetching prices...</p>
                                        )}
                                        <Link to={`/vendor/${vendor?._id}`}>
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

export default CartMultiVendorsBanner
