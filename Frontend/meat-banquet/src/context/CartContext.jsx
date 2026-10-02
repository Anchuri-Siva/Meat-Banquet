import React, { useContext, createContext, useState, useEffect } from 'react'

const CartContext = createContext()

export const CartProvider = ({ children }) => {

  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem("cart")
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart))
  }, [cart])

  // ── ADD TO CART ───────────────────────────────────────────
  // Philosophy:
  // - User can freely add any product from anywhere
  // - Vendor is optional at add time — cart page handles vendor selection
  // - No cross-vendor compatibility checks here (that caused the blocking bug)
  // - For fixed products: quantity is always 1
  // - For variable products: quantity accumulates up to 4kg max
  const addToCart = (product, vendor = null, quantity = 1) => {
    const isFixed = product.weightType === 'fixed'
    const effectiveQty = isFixed ? 1 : quantity

    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.productId === product._id)

      if (existingItem) {
        // Fixed: already in cart — only update vendor/price if a vendor is provided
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

        // Variable: accumulate quantity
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

      // New item — add freely, vendor is optional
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

  // Update vendor + price for a specific product in cart
  const updateVendor = (productId, vendor) => {
    setCart(prevCart =>
      prevCart.map(item =>
        item.productId === productId
          ? {
              ...item,
              productId:      vendor.productId || item.productId, // ✅ switch to the correct vendor's product doc
              vendorId:       vendor._id,
              vendorName:     vendor.name,
              vendorShopName: vendor.shopName,
              price:          vendor.price ?? item.price
            }
          : item
      )
    )
  }

  const removeFromCart = (productId) => {
    setCart(prevCart => prevCart.filter(item => item.productId !== productId))
  }

  const clearCart = () => setCart([])

  const totalAmount = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  return (
    <CartContext.Provider value={{
      cart, addToCart, removeFromCart, clearCart, updateVendor, totalAmount
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
