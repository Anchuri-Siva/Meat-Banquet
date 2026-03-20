import React from 'react'
import { useContext,createContext,useState } from 'react'
import { useEffect } from 'react'
const CartContext = createContext()

export const CartProvider = ({children})=>{
    
    const [cart, setCart] = useState(()=>{
        const cartSaved = localStorage.getItem("cart")
        return cartSaved? JSON.parse(cartSaved):[]
    })

    useEffect(()=>{
        localStorage.setItem("cart", JSON.stringify(cart))
    },[cart])
    const addToCart = (product,vendor,quantity) =>{
        setCart(prevCart=>{
            const existingCart = prevCart.find((item)=>item.productId === product._id && item.vendorId === (vendor?._id||null))

            if(existingCart){
                return prevCart.map(
                    item=>item.productId === product._id  && item.vendorId === (vendor?._id||null)? {...item, quantity: item.quantity + (quantity||1)}:item
                )
            } else{
                return [
                    ...prevCart,{
                        productId:product._id,
                        name:product.name,
                        price:product.price,
                        image:product.image,
                        vendorId:vendor?._id|| null,
                        vendorName:vendor?.name||null,
                        vendorShopName:vendor?.shopName||null,
                        quantity: quantity || 1,
                        unit:'kg'
                    }
                ]
            }
        })
    }

    const removeFromCart = (productId,vendorId)=>{
        setCart(prevCart=>
            prevCart.filter(item =>!(item.productId === productId && item.vendorId === vendorId))
        )
    }
    const clearCart = ()=>{
        setCart([])
    }
    const totalAmount = cart.reduce((total,item)=>
    {
        return total + (item.price * item.quantity)
    },0)
    return(
        <CartContext.Provider value ={
            {
                cart,
                addToCart,
                removeFromCart,
                clearCart,
                totalAmount
            }
        }>
            {children}
        </CartContext.Provider>
    )
}

export const useCart =()=> useContext(CartContext)