import React, { useContext, createContext, useState, useEffect } from 'react'
import Axios from 'axios'

const CartContext = createContext()

export const CartProvider = ({ children }) => {

  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem("cart")
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart))
  }, [cart])

  const addToCart = (product, vendor = null, quantity = 1) => {
    const isFixed = product.weightType === 'fixed'
    const effectiveQty = isFixed ? 1 : quantity

    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.productId === product._id)

      if (existingItem) {
        if (isFixed) {
          return prevCart.map(item =>
            item.productId === product._id
              ? {
                  ...item,
                  ...(vendor?._id    && { vendorId: vendor._id }),
                  ...(vendor?.name   && { vendorName: vendor.name }),
                  ...(vendor?.shopName && { vendorShopName: vendor.shopName }),
                  ...(vendor?.price  && { price: vendor.price })
                }
              : item
          )
        }

        const MAX_QTY = 4
        return prevCart.map(item => {
          if (item.productId !== product._id) return item

          const newQty = item.quantity + effectiveQty

          if (newQty > MAX_QTY) {
            alert("Maximum 4kg allowed per item")
            return item
          }
          if (newQty <= 0) return null

          return {
            ...item,
            quantity: newQty,
            ...(vendor?._id      && { vendorId: vendor._id }),
            ...(vendor?.name     && { vendorName: vendor.name }),
            ...(vendor?.shopName && { vendorShopName: vendor.shopName }),
            ...(vendor?.price    && { price: vendor.price })
          }
        }).filter(Boolean)
      }

      return [
        ...prevCart,
        {
          productId:      product._id,
          name:           product.name,
          price:          vendor?.price ?? product.price,
          image:          product.image,
          weightType:     product.weightType || 'variable',
          fixedWeight:    product.fixedWeight || null,
          unit:           product.unit || null,
          vendorId:       vendor?._id       || null,
          vendorName:     vendor?.name      || null,
          vendorShopName: vendor?.shopName  || null,
          quantity:       effectiveQty
        }
      ]
    })
  }

  const updateVendor = (productId, vendor) => {
    setCart(prevCart =>
      prevCart.map(item =>
        item.productId === productId
          ? {
              ...item,
              productId:      vendor.productId || item.productId,
              vendorId:       vendor._id,
              vendorName:     vendor.name,
              vendorShopName: vendor.shopName,
              price:          vendor.price ?? item.price
            }
          : item
      )
    )
  }

  const updateCartItem = (productId, vendorId, updates) => {
    setCart(prevCart =>
      prevCart.map(item =>
        item.productId === productId && item.vendorId === vendorId
          ? { ...item, ...updates }
          : item
      )
    )
  }

  const removeFromCart = (productId) => {
    setCart(prevCart => prevCart.filter(item => item.productId !== productId))
  }

  const clearCart = () => setCart([])

  // ── VALIDATE CART AGAINST THE SERVER ──────────────────────
  // Re-checks every item's vendor match, stock, and price right before checkout.
  // Returns { valid, issues, cart } — `cart` is the corrected list (stale items removed,
  // prices synced), so callers should use the RETURNED cart, not the pre-call closure value.
  const validateCart = async () => {
    if (cart.length === 0) return { valid: true, issues: [], cart: [] }

    try {
      const res = await Axios.post(
        `${import.meta.env.VITE_Product_Api_Url}/product/validate-cart`,
        {
          items: cart.map(item => ({
            productId: item.productId,
            price: item.price,
            name: item.name,
            vendorId: item.vendorId
          }))
        }
      )

      const { issues, items: validatedItems } = res.data
      const validMap = {}
      validatedItems.forEach(v => { validMap[v.productId] = v })

      const updatedCart = cart
        .filter(item => validMap[item.productId])
        .map(item => ({ ...item, price: validMap[item.productId].price }))

      setCart(updatedCart)

      return { valid: issues.length === 0, issues, cart: updatedCart }
    } catch (err) {
      console.log("Cart validation failed:", err.message)
      // Fail open here — the order route's own server-side check is the real backstop,
      // so a network blip during validation shouldn't trap the user.
      return { valid: true, issues: [], cart }
    }
  }

  const totalAmount = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  return (
    <CartContext.Provider value={{
      cart, addToCart, removeFromCart, clearCart, updateVendor, updateCartItem, validateCart, totalAmount
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)