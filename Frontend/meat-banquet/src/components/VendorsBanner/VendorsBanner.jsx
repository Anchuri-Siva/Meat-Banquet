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
   
        <main className="vendors-wrapper">
            { 
                (loading)?(<h2>Loading...</h2>):
                <>
                    <h2 className="vendors-title">Active Vendors At this moment.</h2>
                    <div className="row g-3">
                        {activeVendors.map((vendor) => (
                            <div key={vendor._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <Link to={`/vendor/${vendor._id}`}>
                                    <div className="vendor-card">
                                        <img 
                                            src={vendor.shopImage} 
                                            alt={vendor.name}
                                            className="vendor-img"
                                            style={{height: '180px', objectFit: 'cover'}}
                                        />
                                        <div className="vendor-body">
                                            <h5 className="vendor-title">{vendor.shopName}</h5>
                                            <p className="vendor-desc">{vendor.description}</p>
                                            
                                            <button className="vendor-btn" 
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





