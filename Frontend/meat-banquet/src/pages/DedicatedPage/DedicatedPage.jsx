import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import Navbar from '../../components/NavBar/Navbar'
import { useParams, useNavigate } from 'react-router-dom'
import './DedicatedPage.css'
import ProductVendorsBanner from '../../components/ProductVendorBanner/ProductVendorsBanner'
import Logo from '../../assets/logo.png'
import { useCart } from '../../context/CartContext'
function DedicatedPage() {

  const { id } = useParams()
  const [product,setProduct] = useState(null)
  const [selectedVendor, setSelectedVendor] = useState(null)  
  const [selectedQuantity, setSelectedQuantity] = useState(1)
  const {addToCart,clearCart} = useCart()
  const [hasVendors, setHasVendors] = useState(true)
  const navigate = useNavigate()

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
  useEffect(() => {
    setSelectedVendor(null)
  }, [id])
  const totalPrice = product ? product.price * selectedQuantity : 0

  return (
    <>
      <Navbar/>

      {product && (

        <div className="product-page" key={product.productId}>

          {/* LEFT SIDE IMAGE */}
          <div className="product-image">
            <img src={product.image || Logo} alt={product.name}/>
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

            <div className="cart-actions">
                    <button 
                      className="add-cart"
                      onClick={() => {
                        addToCart(product, selectedVendor || null, selectedQuantity)}}
                    >
                      Add To Cart
                    </button>

                    <div className="quantity-section">
                      <label>Select Quantity:</label>
                      <select
                        value={selectedQuantity}
                        onChange={(e) => setSelectedQuantity(Number(e.target.value))}
                        className="quantity-dropdown"
                      >
                        <option value={0.5}>500g</option>
                        <option value={1}>1 kg</option>
                        <option value={1.5}>1.5 kg</option>
                        <option value={2}>2 kg</option>
                        <option value={2.5}>2.5 kg</option>
                        <option value={3}>3 kg</option>
                        <option value={3.5}>3.5 kg</option>
                        <option value={4}>4 kg</option>
                      </select>
                    </div>
                  </div>
            
            <p>
                ₹{product.price} × {selectedQuantity} kg
              </p>

            <h3 className="total-price">
                Total: ₹{totalPrice}
              </h3>
          </div>
          <div className="order-note">

            <p>
            If you want to order now, please select a vendor and click
            <strong> Proceed to Order </strong>
            to add your delivery address.
            </p>
        </div>
        <div>
            <ProductVendorsBanner 
              productId={id} 
              onVendorSelect={handleSelectedVendor} 
              selectedVendorId={selectedVendor?._id} 
              setHasVendors={setHasVendors}
            />
        </div>
        <button 
          className="order-now" 
          disabled={!selectedVendor || !hasVendors}
          onClick={() => {
              clearCart() // 🔥 REMOVE OLD ITEMS

              addToCart(product, selectedVendor, selectedQuantity) // 🔥 ADD ONLY THIS PRODUCT

              navigate('/checkout', { state: { from: 'buyNow' } })
            }}
        >
          Buy Now
        </button>
        </div>

      )}
      
    </>
  )
}

export default DedicatedPage