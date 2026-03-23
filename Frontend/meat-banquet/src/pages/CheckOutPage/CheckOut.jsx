import React, { useState,useEffect } from 'react'
import { useCart } from '../../context/CartContext'
import Navbar from '../../components/NavBar/Navbar'
import './CheckOut.css'
import { useNavigate } from 'react-router-dom'
import Axios from 'axios'
function CheckOut() {

  const navigate = useNavigate()
  const { cart, totalAmount, clearCart } = useCart()

  const [address, setAddress] = useState(()=>{
    const saveAddress = localStorage.getItem("checkoutAddress")
    return saveAddress ? JSON.parse(saveAddress):
    {
      phoneNumber: "",
      street: "",
      area: "",
      city: "",
      pincode: ""
    }
  })

  const [profileAddress,setProfileAddress]=useState(null)

  useEffect(() => {
  localStorage.setItem("checkoutAddress", JSON.stringify(address))
  }, [address])

  useEffect(()=>{
        const fetchProfileAddress=async()=>{
          try {
                const token=localStorage.getItem("token")
                if(!token) return
                const response=await Axios.get(import.meta.env.VITE_User_Info_Url,{headers:{Authorization:`Bearer ${token}`}})
                setProfileAddress({
                  phoneNumber: response.data.phoneNumber || "",
                  street: response.data.address?.street || "",
                  area: response.data.address?.area || "",
                  city: response.data.address?.city || "",
                  pincode: response.data.address?.pincode || ""
                })
              } catch(error){
                console.log("PROFILE FETCH ERROR:", error.response?.data || error.message)
              }

        }

        fetchProfileAddress()

  },[])

  const handleChange = (e) => {
    setAddress({
      ...address,
      [e.target.name]: e.target.value
    })
  }

  const packagingCharge = cart.reduce((total, item) => {
      const baseCharge = 10
      const extraQtyCharge = (item.quantity - 1) * 5

      return total + baseCharge + extraQtyCharge
    }, 0)
  const deliveryCharge = 30

  const finalAmount =
    totalAmount + packagingCharge + deliveryCharge

  const canPlaceOrder = address.phoneNumber?.length === 10 && address.area !== "" &&  cart.length > 0 &&cart[0].vendorId


  const handlePlaceOrder = ()=>{
    const token = localStorage.getItem("token")

    
    if(!token){
      alert("Please login to plase order.")
      navigate('/login', {
      state: { redirectTo: "/checkout" }
    })
    return 
    }
    createOrder()

  }

  const createOrder = async ()=>{
    try {
      const token  = localStorage.getItem("token")
      const orderData = {
        vendorId:cart[0]?.vendorId,
        deliveryAddress:address,
        items: cart.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price
      }))
      }
      const response = await Axios.post(import.meta.env.VITE_Place_Order_Url,orderData,{headers:{Authorization:`Bearer ${token}`}})
      alert(response.data.message)
      localStorage.setItem("lastUsedAddress", JSON.stringify(address))
      localStorage.removeItem("checkoutAddress")
      clearCart()
      navigate("/profile")    
    } catch (error) {
      console.log(error.response?.data?.message || error.message)
      console.log("FULL ERROR:", error)
      console.log("SERVER ERROR:", error.response)
      console.log("SERVER MESSAGE:", error.response?.data)
      alert(error.response?.data?.message ||"Order failed. Try again.")
    }
  }


  return (
    <>
      <Navbar />

      <div className="checkout-container">

        {/* ORDER SUMMARY */}

        <div className="checkout-card">
          <h2>Order Summary</h2>

          {cart.map(item => (
            <div
              key={item.productId}
              className="order-item"
            >

              <p><strong>Product:</strong> {item.name}</p>

              <p>
                <strong>Vendor:</strong>
                {" "}
                {item.vendorShopName || "Select Vendor"}
              </p>

              <p>
                <strong>Quantity:</strong>
                {" "}
                {item.quantity} Kg
              </p>

              <p>
                <strong>Price:</strong>
                {" "}
                ₹{item.price}/kg
              </p>

            </div>
          ))}

        </div>

        <div className="address-options">

          <button
              type="button"
              onClick={()=>{
                if(profileAddress){
                  setAddress(prev => ({
                              ...prev,
                              ...profileAddress
                            }))
                }else{
                  alert("No saved profile address found")
                }
                }}
            >
              Use Profile Address
          </button>
          <button
            type="button"
            onClick={()=>{
              const saved=localStorage.getItem("lastUsedAddress")
              if(saved){                
                  setAddress(JSON.parse(saved))
                } else{
                  alert("No previous checkout address found")
                }
          }}
          >
            Use Last Checkout Address
          </button>
          <button
              type="button"
              onClick={()=>setAddress({
                phoneNumber:"",
                street:"",
                area:"",
                city:"",
                pincode:""
                })}
          >
            Enter New Address
          </button>

          </div>


        {/* ADDRESS FORM */}

        <div className="checkout-card">

          <h2>Delivery Address</h2>

          <form className="address-form">

            <input
              type="tel"
              name="phoneNumber"
              placeholder="Phone Number"
              value={address.phoneNumber||""}
              onChange={(e) => {
                const numbersOnly = e.target.value.replace(/\D/g, "")
                setAddress({
                  ...address,
                  phoneNumber: numbersOnly
                })
              }}
              maxLength={10}
            />

            <input
              type="text"
              name="street"
              placeholder="Street"
              value={address.street || ""}
              onChange={handleChange}
            />

            <input
              type="text"
              name="area"
              placeholder="Area *"
              value={address.area || ""}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="city"
              placeholder="City"
              value={address.city || ""}
              onChange={handleChange}
            />

            <input
              type="text"
              name="pincode"
              placeholder="Pincode"
              value={address.pincode || ""}
              onChange={handleChange}
            />

          </form>

        </div>


        {/* BILL SUMMARY */}

        <div className="checkout-card">

          <h2>Bill Summary</h2>

          <div className="bill-row">
            <span>Item Total</span>
            <span>₹{totalAmount}</span>
          </div>

          <div className="bill-row">
            <span>Packaging Charges</span>
            <span>₹{packagingCharge}</span>
          </div>

          <div className="bill-row">
            <span>Delivery Charges</span>
            <span>₹{deliveryCharge}</span>
          </div>

          <hr />

          <div className="bill-row total">
            <span>Total To Pay</span>
            <span>₹{finalAmount}</span>
          </div>

        </div>


        {/* CANCELLATION POLICY */}

        <div className="checkout-card">

          <h3>Cancellation Policy</h3>

          <p>
            Cancellation rules depend on the vendor.
            Please verify your order before confirming.
            Payment should be made only after checking
            your order at delivery.
          </p>

        </div>


        {/* PLACE ORDER BUTTON */}

        <button className={`place-order-btn ${!canPlaceOrder ? "disabled-btn" : ""}`} onClick={handlePlaceOrder} disabled={!canPlaceOrder}>

          Place Order

        </button>

      </div>

    </>
  )
}

export default CheckOut