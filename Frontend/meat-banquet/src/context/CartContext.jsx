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
    const addToCart = async (product, vendor = null, quantity = 1) => {

        const selectedVendor = cart.find(item => item.vendorId)

        // Edge Case 3 logic
        if (!vendor && selectedVendor) {

            try {

                const response = await fetch(
                    import.meta.env.VITE_Common_Vendors_Url,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            productNames: [
                                    ...new Set([
                                        ...cart.map(item => item.name),
                                        product.name
                                    ])
                                    ]
                        })
                    }
                )

                const data = await response.json()

                const compatibleVendor = data.vendors?.find(
                    v => v._id === selectedVendor.vendorId
                )

                if (!compatibleVendor) {

                    alert(
                        `This vendor (${selectedVendor.vendorShopName}) is not serving ${product.name} right now`
                    )

                    return
                }

                vendor = {
                    _id: selectedVendor.vendorId,
                    name: selectedVendor.vendorName,
                    shopName: selectedVendor.vendorShopName
                }

            } catch (error) {

                console.log(error)

            }

        }


        setCart(prevCart => {

            const existingCart = prevCart.find(
                item =>item.productId === product._id)

            const MAX_QTY = 4

            if (existingCart) {

                return prevCart
                    .map(item => {

                    if (item.productId === product._id) {

                        const newQty = item.quantity + (quantity ?? 1)

                        if (newQty > MAX_QTY) {
                        alert("Maximum 4kg allowed per item")
                        return item
                        }

                        if (newQty <= 0) {
                        return null
                        }

                        return {
                        ...item,
                        vendorId: vendor?._id || item.vendorId,
                        vendorName: vendor?.name || item.vendorName,
                        vendorShopName: vendor?.shopName || item.vendorShopName,
                        quantity: newQty
                        }
                    }

                    return item
                    })
                    .filter(Boolean)
            }
            return [

                ...prevCart,

                {
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    image: product.image,

                    vendorId: vendor?._id || null,
                    vendorName: vendor?.name || null,
                    vendorShopName: vendor?.shopName || null,

                    quantity,
                    unit: "kg"
                }

            ]

        })

        }

    const updateVendor = (productId, vendor) =>{
        setCart(prevCart=>
            prevCart.map(item=>
                item.productId === productId?
                {
                    ...item,
                    vendorId:vendor._id,
                    vendorName:vendor.name,
                    vendorShopName:vendor.shopName,
                    price: vendor.price 
                }:item
            )
        )
    }

    const removeFromCart = (productId)=>{
        setCart(prevCart=>
            prevCart.filter(item =>item.productId !== productId )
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
                updateVendor,
                totalAmount
            }
        }>
            {children}
        </CartContext.Provider>
    )
}

export const useCart =()=> useContext(CartContext) 