import React from 'react'
import './Cart.css'
import { useCart } from '../../context/CartContext'
import Navbar from '../../components/NavBar/Navbar'
function Cart() {

  const { cart, removeFromCart, clearCart, addToCart, totalAmount } = useCart()

  const increaseQty = (item) => {
    addToCart(
      { _id: item.productId, name: item.name, price: item.price, image: item.image },
      {
        _id: item.vendorId,
        name: item.vendorName,
        shopName: item.vendorShopName
      },
      0.5
    )
  }

  const decreaseQty = (item) => {
    if (item.quantity <= 0.5) return

    addToCart(
      { _id: item.productId, name: item.name, price: item.price, image: item.image },
      {
        _id: item.vendorId,
        name: item.vendorName,
        shopName: item.vendorShopName
      },
      -0.5
    )
  }

  return (
    <>
      <Navbar />

      <div className="cart-container">

        <h1>Your Cart</h1>

        {cart.length === 0 ? (
          <div className="empty">
            <p>Your cart is empty</p>
            <p>Visit home page to explore products</p>
          </div>
        ) : (
          <>
            <button className="clear-btn" onClick={clearCart}>
              Clear Cart
            </button>

            {cart.map(item => (
              <div key={item.productId + (item.vendorId||"novendor")} className="cart-item">

                <img 
                  src={item.image} 
                  alt={item.name} 
                  className="cart-img"
                />

                <div className="cart-info">
                  <h3>{item.name}</h3>
                  <p className="vendor">
                    {item.vendorShopName ? `From: ${item.vendorShopName}` : "Select vendor at checkout"}
                  </p>

                  <p>
                    ₹{item.price} × {item.quantity} kg
                  </p>

                  {/* 🔥 QUANTITY CONTROLS */}
                  <div className="qty-controls">
                    <button onClick={() => decreaseQty(item)} disabled={item.quantity <= 0.5}>-</button>
                    <span>{item.quantity} kg</span>
                    <button onClick={() => increaseQty(item)} disabled={item.quantity >= 4}>+</button>
                  </div>

                  <p className="price">
                    ₹{item.price * item.quantity}
                  </p>

                  {/* RETURN POLICY */}
                  <p className="policy">
                    Return policy depends on vendor
                  </p>
                </div>

                <button 
                  className="remove-btn"
                  onClick={() => removeFromCart(item.productId, item.vendorId)}
                >
                  Remove
                </button>

              </div>
            ))}

            {/* 🔥 TOTAL + ORDER */}
            <div className="cart-summary">
              <h2>Total: ₹{totalAmount}</h2>

              <button className="order-btn">
                Proceed To Order
              </button>
            </div>
          </>
        )}

      </div>
    </>
  )
}

export default Cart