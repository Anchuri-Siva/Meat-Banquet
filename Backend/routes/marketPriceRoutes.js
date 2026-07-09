// routes/chickenPriceRoutes.js
const express = require('express')
const router = express.Router()
const Product = require('../models/Product')
const { calculatePrice } = require('../utils/priceCalculator')
const MarketPrice = require('../models/MarketPrice')
const { authenticateVendor, verifyAdmin } = require('../middleware/authmiddleware')

// ─── GET current market price (public) ─────────────────────
router.get('/', async (req, res) => {
  try {
    let { category } = req.query

    category = category?.toLowerCase().trim() || 'chicken'

    const allowedItems = ['chicken', 'mutton', 'fish']

    if (!allowedItems.includes(category)) {
      return res.status(400).json({ message: "Invalid category" })
    }

    const record = await MarketPrice.findOne({ item: category }).lean()

    if (!record) {
      return res.status(200).json({
        item: category,
        todayPrice: null,
        yesterdayPrice: null
      })
    }

    res.status(200).json(record)

  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})


// ─── UPDATE price (admin auth required) ────────────────────
router.put('/:item', verifyAdmin, async (req, res) => {
  try {
    const { price } = req.body
    let { item } = req.params

    item = item.toLowerCase().trim()

    const allowedItems = ['chicken', 'mutton', 'fish']
    if (!allowedItems.includes(item)) {
      return res.status(400).json({ message: "Invalid item type" })
    }

    const newPrice = Number(price)
    if (!Number.isFinite(newPrice) || newPrice <= 0) {
      return res.status(400).json({ message: "Enter a valid price" })
    }

    // ✅ Update market price
    let record = await MarketPrice.findOne({ item })

    if (!record) {
      record = new MarketPrice({
        item,
        todayPrice: newPrice,
        yesterdayPrice: null,
        updatedBy: req.admin.id,
        updatedAt: new Date()
      })
    } else {
      const isNewDay =
        new Date(record.updatedAt).toDateString() !== new Date().toDateString()

      record.yesterdayPrice = isNewDay
        ? record.todayPrice
        : record.yesterdayPrice

      record.todayPrice = newPrice
      record.updatedBy = req.admin.id
      record.updatedAt = new Date()
    }

    await record.save()

    // ✅ Fetch products
    const products = await Product.find({ category: item })

    console.log("ITEM:", item)
    console.log("PRODUCT COUNT:", products.length)

    // ✅ Safe bulk update
    const bulkOps = products
      .filter(p => p.pricingMode !== 'manual')
      .map(product => {
        try {
          const calculatedPrice = calculatePrice(product, newPrice)

          if (!Number.isFinite(calculatedPrice)) {
            console.log("❌ Invalid price:", product._id)
            return null
          }

          return {
            updateOne: {
              filter: { _id: product._id },
              update: {
                price: calculatedPrice,
                basePrice: calculatedPrice,
                lastMarketPrice: newPrice
              }
            }
          }
        } catch (err) {
          console.log("❌ Error in product:", product._id, err.message)
          return null
        }
      })
      .filter(Boolean) // ✅ VERY IMPORTANT

    if (bulkOps.length > 0) {
      await Product.bulkWrite(bulkOps)
    }

    return res.status(200).json(record)

  } catch (err) {
    console.log("❌ Market price update error:", err.message)
    return res.status(500).json({ message: err.message })
  }
})

module.exports = router