import {useEffect,useState} from 'react'
import Axios from 'axios'
import './CartVendorBanner.css'
import {Link} from 'react-router-dom'

function CartVendorsBanner({productId, onVendorSelect, selectedVendorId, setHasVendors, onClose}) {
    
    const [activeServingVendors, setActiveServingVendors] = useState([])
    const [lowestPrice, setLowestPrice] = useState(0)
    const [loading, setLoading] = useState(true)
    

    useEffect( ()=>{
        const fetchVendors = async () =>{
            try {
            const respons = await Axios.get(`${import.meta.env.VITE_Vendors_ProductId_Url}/${productId}`)
            const vendor = respons.data.products || []
            setActiveServingVendors(vendor)
            setLowestPrice(respons.data.lowestPrice)
            if(vendor.length===0 ){
                setHasVendors(false)
            }else{
                setHasVendors(true)
            }
                

            } catch (error) {
            console.log(error)
            } finally {
            setLoading(false)
            }
        }
        fetchVendors()
        
    },[productId])
    if (!loading && activeServingVendors?.length === 0) {
        return (
            <main className="container mt-4">
                <h3 className="text-center" style={{color: 'red', marginTop: '10px'}}>
                    🚫Currently no vendors available. You can add to cart and order later.
                </h3>
            </main>
        )
    }


  return (
    <>
   
        <main className=" container mt-4 body">
            { 
                (loading)?(<h2>Loading...</h2>):
                <>
                    <div className="banner-header">
                        <h2 className="text">
                            Active Vendors that are serving this product at this moment.
                        </h2>

                        <button className="close-btn" onClick={onClose}>
                            Close ✖
                        </button>
                        </div>
                    <div className="row g-3">
                        {activeServingVendors?.map((vendor) => (
                            <div key={vendor.vendorId._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <div className={`card h-100 shadow-sm ${vendor.vendorId._id === selectedVendorId ? 'selected':''}`}  onClick={()=>{onVendorSelect(vendor.vendorId._id,vendor.vendorId.name,vendor.vendorId.shopName,vendor.price ),onClose()}} style={{cursor:'pointer'}}>
                                    <img 
                                        src={vendor.vendorId?.shopImage} 
                                        alt={vendor.vendorId?.shopName}
                                        className="card-img-top"
                                        style={{height: '180px', objectFit: 'cover'}}
                                    />
                                    <div className="card-body">
                                        <h5 className="card-title">{vendor.vendorId.shopName}</h5>
                                        <p className="card-text">
                                                ₹{vendor.price}

                                        {vendor.price === lowestPrice && (
                                            <span style={{color:'green'}}> Best</span>
                                        )}

                                        {vendor.price > lowestPrice && (
                                            <span style={{color:'#888'}}>
                                            +₹{vendor.price - lowestPrice}
                                            </span>
                                        )}
                                        </p>
                                        <Link to={`/vendor/${vendor.vendorId?._id}`}>
                                        <button className="btn btn-sm w-100" 
                                            style={{background:'#7A1E1E', color:'white'}}
                                            onClick={(e)=>{e.stopPropagation()}}>
                                            View More
                                        </button>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                </>
                
            }
        </main>
    </>
  )
}

export default CartVendorsBanner





