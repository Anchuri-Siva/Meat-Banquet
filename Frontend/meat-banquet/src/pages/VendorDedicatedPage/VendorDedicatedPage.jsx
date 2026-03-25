import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import Navbar from '../../components/NavBar/Navbar'
import './VendorDedicatedPage.css'
import { useParams } from 'react-router-dom'
import {useCart} from '../../context/CartContext'
import Logo from '../../assets/logo.png'
function VendorDedicatedPage() {

  const [vendor,setVendor] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const {id} = useParams()
  const {addToCart} = useCart()

  useEffect(()=>{

    const getVendor = async ()=>{
      try{

        const res = await Axios.get(
          `${import.meta.env.VITE_Vendors_VendorId_Url}/${id}`
        )

        setVendor(res.data.vendor)
        

      }catch(err){
        console.log(err) 
      } finally {
        setIsLoading(false)
      }
    }

    getVendor()

  },[id])

  return (
    <>
      <Navbar/>

      {vendor && (
        <>

        <div className="vendor-dedicated-page" key={vendor._id}>

          {/* LEFT SIDE IMAGE */}
          <div className="vendor-image">
            <img src={vendor.shopImage} alt={vendor.name}/>
          </div>


          {/* RIGHT SIDE DETAILS */}
          <div className="vendor-info">
            <div>
                <h1>{vendor.shopName || Logo}</h1>
                <h5>Owner: {vendor.name}</h5>
            </div>
            <div>
                <h6>About Us:</h6>
                <p className="description">
                {vendor.description}
                </p>
                <span className="vendor-badge">Trusted Vendor</span>
            </div>


            {/* <p className="time">
              Preparation Time: {vendor.preparationTime} min
            </p> Thinking about adding the avarage Praparation time */}


          </div>
        </div>
          
          {/* <div className="order-note">

            <p>
              Select your favorite items and proceed to checkout when ready.
            </p>
        </div> */}
        
          <main className=" vendor-menu">
            { 
                (isLoading)?(<h2>Loading...</h2>):
                <>
                    <div className="row g-3 ">
                      <h3 className='menu-heading'>Menu</h3>
                        {vendor.itemMenu?.map((product) => (
                            <div key={product._id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                              
                                <div className={`card h-100 shadow-sm ${!product.isAvailable ? 'out-of-stock' : ''}`}>
                                    <img 
                                        src={product.image} 
                                        alt={product.name}
                                        className="card-img-top"
                                        style={{height: '180px', objectFit: 'cover'}}
                                    />
                                    <div className="card-body">
                                        <h5 className="card-title">{product.name}</h5>
                                        <p className="card-text text-muted">₹{product.price}/{product.unit}</p>
                                        
                                        <button className="add-cart btn btn-sm w-100 " disabled={!product.isAvailable} onClick={()=>addToCart(product, {
                                            _id: vendor._id,
                                            name: vendor.name,
                                            shopName: vendor.shopName
                                          }, 1)}>
                                          {product.isAvailable?"Add to Cart": "Out of Stock"}
                                        </button>

                                        {!product.isAvailable && (
                                          <h6 style={{marginTop:'8px'}}>
                                            <span className="badge text-bg-secondary">
                                              Out of Stock
                                            </span>
                                          </h6>
                                        )}

                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                </>
                
            }
        </main>
        </>

      )}
      
    </>
  )
}

export default VendorDedicatedPage