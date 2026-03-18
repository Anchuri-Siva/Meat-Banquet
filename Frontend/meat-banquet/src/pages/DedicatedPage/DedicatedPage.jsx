import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import Navbar from '../../components/NavBar/Navbar'
import { useParams } from 'react-router-dom'
import './DedicatedPage.css'
import ProductVendorsBanner from '../../components/ProductVendorBanner/ProductVendorsBanner'
import Logo from '../../assets/logo.png'
function DedicatedPage() {

  const { id } = useParams()
  const [product,setProduct] = useState(null)
  const [selectedVendor, setSelectedVendor] = useState(null)  

  const handleSelectedVendor = (vendor)=>{
    setSelectedVendor(vendor)
    
  }

  useEffect(()=>{

    const getProduct = async ()=>{
      try{

        const res = await Axios.get(
          `${import.meta.env.VITE_Product_Api_Url}/product/${id}`
        )

        setProduct(res.data.product)

      }catch(err){
        console.log(err)
      }
    }

    getProduct()

  },[id])

  return (
    <>
      <Navbar/>

      {product && (

        <div className="product-page" key={product.productId}>

          {/* LEFT SIDE IMAGE */}
          <div className="product-image">
            <img src={Logo} alt={product.name}/>
          </div>


          {/* RIGHT SIDE DETAILS */}
          <div className="product-info">

            <h1>{product.name}</h1>

            <p className="description">
              {product.description}
            </p>

            <h2 className="price">
              ₹{product.price} / {product.unit}
            </h2>

            <p className="time">
              Preparation Time: {product.preparationTime} min
            </p>


            {/* Add to cart */}
            <button className="add-cart">
              Add To Cart
            </button>

          </div>
          <div className="order-note">

            <p>
            If you want to order now, please select a vendor and click
            <strong> Proceed to Order </strong>
            to add your delivery address.
            </p>
        </div>
        <div>
            <ProductVendorsBanner productId={id} onVendorSelect = {handleSelectedVendor} selectedVendorId = {selectedVendor}/>
        </div>
        <button className="order-now" disabled={!selectedVendor}>
            Proceed To Order
        </button>
        </div>

      )}
      
    </>
  )
}

export default DedicatedPage