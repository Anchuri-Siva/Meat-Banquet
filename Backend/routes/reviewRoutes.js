const express = require('express')
const reviewRouter = express.Router()
const Review = require('../models/Review')
const Order = require('../models/Order')
const Vendor = require('../models/Vendor')
const { authenticateUser, verifyAdmin } = require('../middleware/authmiddleware')

// ─── USER: SUBMIT REVIEW ─────────────────────────────────────
// Only allowed if order is delivered and belongs to this user
reviewRouter.post('/review', authenticateUser, async (req, res) => {
  try {
    const { orderId, rating, comment } = req.body
    const userId = req.user.id

    if (!orderId || !rating) {
      return res.status(400).json({ message: "orderId and rating are required" })
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" })
    }

    // Verify order belongs to this user and is delivered
    const order = await Order.findOne({
      _id: orderId,
      userId,
      status: 'delivered'
    })

    if (!order) {
      return res.status(403).json({
        message: "You can only review delivered orders"
      })
    }

    // Check already reviewed
    const existing = await Review.findOne({ orderId, userId })
    if (existing) {
      return res.status(409).json({ message: "You already reviewed this order" })
    }

    // Save review
    const review = new Review({
      userId,
      vendorId: order.vendorId,
      orderId,
      rating,
      comment
    })

    await review.save()

    // Update vendor's average rating
    const allReviews = await Review.find({
      vendorId: order.vendorId,
      isVisible: true
    })

    const avgRating = allReviews.length? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length: 0;

    await Vendor.findByIdAndUpdate(order.vendorId, {
      rating: Math.round(avgRating * 10) / 10,  // round to 1 decimal
      totalRatings: allReviews.length
    })

    res.status(201).json({ success: true, message: "Review submitted", review })

  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "You already reviewed this order" })
    }
    res.status(500).json({ message: err.message })
  }
})

// ─── PUBLIC: GET VENDOR REVIEWS ──────────────────────────────
reviewRouter.get('/reviews/vendor/:vendorId', async (req, res) => {
  try {
    const { vendorId } = req.params
    const page = Number(req.query.page) || 1
    const limit = 10
    const skip = (page - 1) * limit

    const reviews = await Review.find({
      vendorId,
      isVisible: true
    })
      .populate('userId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Review.countDocuments({ vendorId, isVisible: true })

    res.json({
      success: true,
      reviews,
      hasMore: skip + reviews.length < total,
      total
    })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ─── USER: CHECK IF ORDER IS REVIEWED ────────────────────────
reviewRouter.get('/review/check/:orderId', authenticateUser, async (req, res) => {
  try {
    const review = await Review.findOne({
      orderId: req.params.orderId,
      userId: req.user.id
    })

    res.json({ success: true, reviewed: !!review, review })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ─── PUBLIC: GET ALL REVIEWS (FOR HOMEPAGE) ───────────────
reviewRouter.get('/reviews', async (req, res) => {
  try {
    const page = Number(req.query.page) || 1
    const limit = 5   // 🔥 homepage limit
    const skip = (page - 1) * limit

    const reviews = await Review.find({ isVisible: true })
      .populate('userId', 'name')
      .populate('vendorId', 'shopName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Review.countDocuments({ isVisible: true })

    res.json({
      success: true,
      reviews,
      hasMore: skip + reviews.length < total
    })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ─── ADMIN: GET ALL REVIEWS ───────────────────────────────────
reviewRouter.get('/admin/reviews', verifyAdmin, async (req, res) => {
  try {
    const page = Number(req.query.page) || 1
    const limit = 10
    const skip = (page - 1) * limit

    const reviews = await Review.find()
      .populate('userId', 'name email')
      .populate('vendorId', 'shopName')
      .populate('orderId', 'totalAmount createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Review.countDocuments()

    res.json({ success: true, reviews, hasMore: skip + reviews.length < total })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ─── ADMIN: GET APPROVED VENDORS WITH THEIR REVIEWS ──────────
reviewRouter.get('/admin/reviews/by-vendor', verifyAdmin, async (req, res) => {
  try {
    const vendors = await Vendor.find({ status: 'approved' })
      .select('shopName name rating totalRatings shopImage isActive')
      .sort({ shopName: 1 })

    const result = await Promise.all(
      vendors.map(async (vendor) => {
        const reviews = await Review.find({ vendorId: vendor._id })
          .populate('userId', 'name')
          .populate('orderId', 'totalAmount createdAt')
          .sort({ createdAt: -1 })

        return {
          vendor,
          reviews,
          totalReviews: reviews.length,
          visibleCount: reviews.filter(r => r.isVisible).length
        }
      })
    )

    res.json({ success: true, data: result })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ─── ADMIN: HIDE/SHOW REVIEW ──────────────────────────────────
reviewRouter.patch('/admin/review/:id/visibility', verifyAdmin, async (req, res) => {
  try {
    const { isVisible } = req.body

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isVisible },
      { new: true }
    )

    if (!review) {
      return res.status(404).json({ message: "Review not found" })
    }

    // Recalculate vendor rating after visibility change
    const allReviews = await Review.find({
      vendorId: review.vendorId,
      isVisible: true
    })

    const avgRating = allReviews.length
      ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
      : 0

    await Vendor.findByIdAndUpdate(review.vendorId, {
      rating: Math.round(avgRating * 10) / 10,
      totalRatings: allReviews.length
    })

    res.json({ success: true, review })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ─── ADMIN: DELETE REVIEW ─────────────────────────────────────
reviewRouter.delete('/admin/review/:id', verifyAdmin, async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id)

    if (!review) {
      return res.status(404).json({ message: "Review not found" })
    }

    // Recalculate vendor rating
    const allReviews = await Review.find({
      vendorId: review.vendorId,
      isVisible: true
    })

    const avgRating = allReviews.length
      ? allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length
      : 0

    await Vendor.findByIdAndUpdate(review.vendorId, {
      rating: Math.round(avgRating * 10) / 10,
      totalRatings: allReviews.length
    })

    res.json({ success: true, message: "Review deleted" })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = reviewRouter