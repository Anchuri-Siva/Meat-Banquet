import {useEffect,useState} from 'react'
import Axios from 'axios'
import './ProductVendorBanner.css'


function ProductVendorsBanner({productId}) {
    
    const [activeServingVendors, setActiveServingVendors] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect( ()=>{
        const fetchVendors = async () =>{
            try {
            const responsive = await Axios.get(`${import.meta.env.VITE_Vendors_ProductId_Url}/${productId}`)
            setActiveServingVendors(responsive.data.vendors || [])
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
                <h3 className="text-center">
                    🚫 No vendors are currently serving this product. Please check again later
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
                    <h2 className="mb-4 text-center text">Active Vendors that are serving this product at this moment.</h2>
                    <div className="row g-3">
                        {activeServingVendors?.map((vendor) => (
                            <div key={vendor._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <div className="card h-100 shadow-sm">
                                    <img 
                                        src={vendor.shopImage} 
                                        alt={vendor.name}
                                        className="card-img-top"
                                        style={{height: '180px', objectFit: 'cover'}}
                                    />
                                    <div className="card-body">
                                        <h5 className="card-title">{vendor.shopName}</h5>
                                        <p className="card-text">{vendor.description}</p>
                                        <button className="btn btn-sm w-100" 
                                            style={{background:'#7A1E1E', color:'white'}}>
                                            View More
                                        </button>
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

export default ProductVendorsBanner





