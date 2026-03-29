import { useEffect, useState } from 'react'
import Axios from 'axios'
import './CartMultiVendorBanner.css'
import { Link } from 'react-router-dom'

function CartMultiVendorsBanner({ ProductNames, selectedVendorId, onVendorSelect, onClose }) {

    const [activeServingVendors, setActiveServingVendors] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchVendors = async () => {
            try {
                const response = await Axios.post(
                    import.meta.env.VITE_Common_Vendors_Url,
                    { productNames: ProductNames }
                )

                const vendors = response.data.vendors || []
                setActiveServingVendors(vendors)

            } catch (error) {
                console.log(error)
            } finally {
                setLoading(false)
            }
        }

        fetchVendors()

    }, [JSON.stringify(ProductNames)]) // ✅ FIXED

    if (!loading && activeServingVendors.length === 0) {
        return (
            <main className="container mt-4">
                <h3 className="text-center" style={{ color: 'red', marginTop: '10px' }}>
                    🚫 No vendor is serving all the items you selected.
                </h3>

                <button className="close-btn" onClick={onClose}>
                    Close ✖
                </button>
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
                        <h2 className="text">
                            Active Vendors serving all selected products
                        </h2>

                        <button className="close-btn" onClick={onClose}>
                            Close ✖
                        </button>
                    </div>

                    <div className="row g-3">
                        {activeServingVendors.map((vendor) => (
                            <div key={vendor._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <div
                                    className={`card h-100 shadow-sm ${vendor._id === selectedVendorId ? 'selected' : ''}`}
                                    onClick={() => {
                                        onVendorSelect(vendor._id, vendor.name, vendor.shopName) // ✅ FIXED
                                        onClose()
                                    }}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <img
                                        src={vendor?.shopImage}
                                        alt={vendor?.shopName}
                                        className="card-img-top"
                                        style={{ height: '180px', objectFit: 'cover' }}
                                    />

                                    <div className="card-body">
                                        <h5 className="card-title">{vendor.shopName}</h5>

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