// routes/chickenPriceRoutes.js
const express = require('express')
const router = express.Router()
const Product = require('../models/Product')
const { calculatePrice } = require('../utils/priceCalculator')
const ChickenPrice = require('../models/MarketPrice')
const { authenticateVendor, verifyAdmin } = require('../middleware/authmiddleware')

// ─── GET current chicken price (public) ─────────────────────
router.get('/', async (req, res) => {
  try {
    // default item = chicken
    const record = await ChickenPrice.findOne({ item: 'chicken' }).lean()

    if (!record) {
    return res.status(200).json({
        item: 'chicken',
        todayPrice: null,
        yesterdayPrice: null
    })
    }

    res.status(200).json(record)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})
// ─── For Feature usage ────────────────────
router.get('/:item', async (req, res) => {
  try {
    let { item } = req.params
    item = item.toLowerCase().trim()

    const allowedItems = ['chicken'] // later expand
    if (!allowedItems.includes(item)) {
      return res.status(400).json({ message: "Invalid item type" })
    }

    const record = await ChickenPrice.findOne({ item }).lean()

    if (!record) {
      return res.status(404).json({ message: "No price set yet" })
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

    let record = await ChickenPrice.findOne({ item })

    if (!record) {
      record = new ChickenPrice({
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
    // 🔥 Update all products linked to this item
    const products = await Product.find({ category: item }) // OR better mapping later

    for (let product of products) {

        const calculatedPrice = calculatePrice(product, newPrice)

        product.price = calculatedPrice
        product.lastMarketPrice = newPrice

        await product.save()
    }

    res.status(200).json(record)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router