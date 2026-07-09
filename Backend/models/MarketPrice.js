// models/Marketprice.js
const mongoose = require('mongoose')

const chickenPriceSchema = new mongoose.Schema({
  todayPrice: {
    type: Number,
    required: true
  },
  yesterdayPrice: {
    type: Number,
    default: null
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor'
  },
  item: {
    type: String, // "chicken", "mutton"
    required: true,
    unique: true,
    index: true
  }
})

// Only ever one document — singleton pattern
const MarketPrice = mongoose.model('MarketPrice', chickenPriceSchema)
module.exports = MarketPrice