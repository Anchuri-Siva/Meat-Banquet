import { useEffect, useState } from "react"
import Navbar from "../../components/NavBar/Navbar"
import VendorsBanner from "../../components/VendorsBanner/VendorsBanner"
import Axios from 'axios'
import { Link } from "react-router-dom"
import './HomePage.css'
import Footer from "../Footer/Footer"

function HomePage(){

    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(()=>{
        const fetchProducts = async () => {
            try {
                const response = await Axios.get(import.meta.env.VITE_LOWEST_PRODUCT_URL)
                setProducts(response.data.products)
                
            } catch (error) {
                console.log(error)
            } finally{
                setLoading(false)
            }
            
        }
        fetchProducts()
    },[])



    return(
        <>
        <header>
            <Navbar/>
        </header>

        <main className=" container mt-4 body">
            { 
                (loading)?( <p className="loading-text">Finding fresh meat near you...</p>):
                <>
                    <div className="hero-text">
                        <h1>
                            Fresh Meat <span>From Trusted Local Vendors</span>
                        </h1>
                        <p>Best quality. Market price. Delivered fresh to your doorstep.</p>
                    </div>
                    <div className="row g-3">
                        {products?.map((product) => (
                            
                            <div key={product.productId} className="col-12 col-sm-6 col-md-4 col-lg-3">
                                <Link to={`/product/${product.productId}`}>
                                <div className="card h-100 shadow-sm">
                                    <img 
                                        src={product.image} 
                                        alt={product.name}
                                        className="card-img-top"
                                        style={{height: '180px', objectFit: 'cover'}}
                                    />
                                    
                                    <div className="card-body">
                                        <h5 className="card-title">{product.name}</h5>
                                        <p className="card-text text-muted">
                                            Starting from ₹{product.lowestPrice}/{product.unit}
                                        </p>
                                        
                                        <button className="btn btn-sm w-100" 
                                            style={{background:'#7A1E1E', color:'white'}}>
                                            View Vendors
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
        <div className="active-serving-vendors">
            <VendorsBanner/>
        </div>
        <Footer/>
        </>



    )
}

export default HomePage





