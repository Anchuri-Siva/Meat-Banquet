import {useEffect,useState} from 'react'
import Axios from 'axios'
import './VendorBanner.css'
import {Link} from 'react-router-dom'
function VendorsBanner() {
    
    const [activeVendors, setActiveVendors] = useState([])
    const [loading, setLoading] = useState(true)
    
    useEffect( ()=>{
        const fetchVendors = async () =>{
            try {
            const responsive = await Axios.get(import.meta.env.VITE_Active_Vendors_Url)
            setActiveVendors(responsive.data.activeVendors)
            } catch (error) {
            console.log(error)
            } finally {
            setLoading(false)
            }
        }
        fetchVendors()
        
    },[])

  return (
    <>
   
        <main className=" container mt-4 body">
            { 
                (loading)?(<h2>Loading...</h2>):
                <>
                    <h2 className="mb-4 text-center text">Active Vendors At this moment.</h2>
                    <div className="row g-3">
                        {activeVendors.map((vendor) => (
                            <div key={vendor._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <Link to={`/vendor/${vendor._id}`}>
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
                                </Link>
                            </div>
                        ))}
                    </div>

                </>
                
            }
        </main>
    </>
  )
}

export default VendorsBanner





