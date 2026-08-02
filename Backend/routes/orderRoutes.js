const express = require('express')
const admin = require('../FirebaseAdmin')
const orderRouter = express.Router()
const Order = require('../models/Order')
const Product = require('../models/Product')
const Vendor = require('../models/Vendor')   // ✅ add this import at top
const DliveryAgent = require('../models/DeliveryAgent')
const { authenticateUser, authenticateVendor,verifyAdmin } = require('../middleware/authmiddleware')
const sendPushNotification = require("../utils/sendPushNotification");
const { offerOrderToAgent } = require('../utils/orderAssignment')

// ─── PLACE ORDER ─────────────────────────────────────────────
orderRouter.post('/orders', authenticateUser, async (req, res) => {
    
    try {
        const { vendorId, deliveryAddress, items, packagingCharge } = req.body
        const requestId = req.body.requestId
        const userId = req.user.id

        if (!items || items.length === 0) {
            return res.status(400).json({ message: "Cart is empty" })
        }

        if (!vendorId) {
            return res.status(400).json({ message: "Vendor not selected" })
        }

        // 🚨 DUPLICATE ORDER PROTECTION (ADD HERE)
        // Stronger duplicate check — matches userId + vendorId + totalAmount within 30 seconds
        if (!requestId) {
            return res.status(400).json({ message: "requestId is required" })
            }

        const existingOrder = await Order.findOne({ requestId })

        if (existingOrder) {
            return res.status(200).json({
                success: true,
                message: "Order already placed",
                order: existingOrder
            })
            }


        // Fetch all products in one query for validation only
        const products = await Product.find({
            _id: { $in: items.map(item => item.productId) }
        })

        const productMap = {}
        products.forEach(p => { productMap[p._id.toString()] = p })

        const deliveryCharges = 20
        let itemsTotal = 0
        const orderItems = []

        for (const item of items) {
            const product = productMap[item.productId]

            if (!product) {
                return res.status(400).json({ message: `Product not found: ${item.productId}` })
            }

            if (product.weightType === 'variable') {
                if (item.quantity > 4) {
                    return res.status(400).json({
                        message: `Max 4kg allowed per product (${product.name})`
                    })
                }

                // ✅ FIX: use item.price sent from frontend (vendor-specific price)
                // NOT product.price from DB (which is the base/lowest price)
                const vendorPrice = item.price

                itemsTotal += vendorPrice * item.quantity

                orderItems.push({
                    productId:  item.productId,
                    quantity:   item.quantity,
                    price:      vendorPrice,      // ✅ vendor's actual price
                    weightType: 'variable'
                })

            } else {
                // Fixed: price comes from frontend (vendor-specific), quantity always 1
                const vendorPrice = item.price

                itemsTotal += vendorPrice * 1

                orderItems.push({
                    productId:   item.productId,
                    quantity:    1,
                    price:       vendorPrice,
                    weightType:  'fixed',
                    fixedWeight: {
                        minWeight: product.fixedWeight?.minWeight,
                        maxWeight: product.fixedWeight?.maxWeight,
                        pieces:    product.fixedWeight?.pieces
                    }
                })
            }
        }

        const totalAmount = itemsTotal + deliveryCharges + (packagingCharge || 0)

        const order = new Order({
            requestId,
            userId,
            vendorId,
            deliveryAddress,
            items: orderItems,
            itemsTotal,
            packagingCharge: packagingCharge || 0,
            deliveryCharges,
            totalAmount,
            estimatedDeliveryTime: 20,
            status: "placed"
        })

        const savedOrder = await order.save()

        const io = req.app.get("io")
        io.to(vendorId.toString()).emit("newOrder", savedOrder)
        io.to("admin").emit("newOrder", savedOrder)

        // ✅ NEW — try to auto-offer to an idle agent immediately, no admin permission needed
        try {
            await offerOrderToAgent(savedOrder._id, io)
        } catch (offerErr) {
            console.log("Auto-offer to agent failed:", offerErr.message)
        }

        await sendPushNotification({
            title: "🛒 New Order!",
            body: `You received a new order worth ₹${order.totalAmount}`,
        });

        res.status(201).json({
            success: true,
            message: "Order placed successfully",
            order: savedOrder
        });

    } catch (error) {

    // 🔥 HANDLE duplicate requestId (Mongo unique error)
        if (error.code === 11000) {
            const existingOrder = await Order.findOne({ requestId })

            return res.status(200).json({
                success: true,
                message: "Order already placed (duplicate prevented)",
                order: existingOrder
            })
        }

    res.status(500).json({ message: error.message })
    }
})

// ─── USER ORDER HISTORY ──────────────────────────────────────
orderRouter.get('/order/myorder', authenticateUser, async (req, res) => {
    try {
        const userId = req.user.id
        const myorders = await Order.find({ userId })
            .populate("items.productId", "name weightType fixedWeight")
            .populate("vendorId", "shopName")
            .sort({ createdAt: -1 })

        if (!myorders || myorders.length === 0) {
            return res.status(200).json({ message: "No order Yet" })
        }
        res.status(200).json({ message: "Your Orders details", myorders })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── VENDOR INCOMING ORDERS ──────────────────────────────────
// ─── VENDOR INCOMING ORDERS ──────────────────────────────────
orderRouter.get('/orders/incoming', authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id
        const orders = await Order.find({
            vendorId,
            status: { $in: ['placed', 'preparing'] }
        })
            .populate("items.productId", "name price weightType fixedWeight")
            .populate("userId", "name phoneNumber")                 // ✅ NEW
            .populate("deliveryAgent", "name phoneNumber vehicle")  // ✅ NEW
            .sort({ createdAt: -1 })

        res.status(200).json({ message: "Current orders", orders })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── VENDOR PAST ORDERS ──────────────────────────────────────
orderRouter.get('/orders/vendor/myorders', authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id
        const orders = await Order.find({
            vendorId,
            status: { $in: ['out for delivery', 'delivered', 'cancelled'] }
        })
            .populate("items.productId", "name weightType fixedWeight")
            .sort({ createdAt: -1 })

        res.status(200).json({ orders })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── VENDOR ORDER HISTORY (with itemsTotal) ──────────────────
orderRouter.get("/vendor/orders/history", authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id
        const orders = await Order.find({
            vendorId,
            status: { $in: ["out for delivery", "delivered", "cancelled"] }
        })
            .populate("items.productId", "name weightType fixedWeight")
            .sort({ createdAt: -1 })

        const updatedOrders = orders.map(order => {
            const itemsTotal = order.items.reduce(
                (sum, item) => sum + item.price * item.quantity, 0
            )
            return { ...order._doc, itemsTotal }
        })

        res.json({ orders: updatedOrders })
    } catch (err) {
        console.error(err)
        res.status(500).json({ message: "Server Error" })
    }
})

// ─── VENDOR EARNINGS ─────────────────────────────────────────
orderRouter.get("/vendor/earnings", authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id
        const orders = await Order.find({ vendorId, status: "delivered" })
            .populate("items.productId", "name")

        const grouped = {}
        const COMMISSION_RATE = 0.08

        orders.forEach(order => {
            const date = new Date(order.createdAt).toLocaleDateString()
            const itemsTotal = order.items.reduce(
                (sum, item) => sum + item.price * item.quantity, 0
            )

            const commission = Math.round(itemsTotal * COMMISSION_RATE)
            const netAmount = itemsTotal - commission   // ✅ what the vendor actually receives

            if (!grouped[date]) {
                grouped[date] = {
                    totalAmount: 0,        // ✅ now net, after commission
                    totalCommission: 0,
                    totalOrders: 0,
                    settlementStatus: order.settlementStatus,
                    orders: []
                }
            }

            grouped[date].totalAmount += netAmount
            grouped[date].totalCommission += commission
            grouped[date].totalOrders += 1
            grouped[date].orders.push({
                ...order._doc,
                itemsTotal,
                commission,
                netAmount
            })
        })

        res.json({ earnings: grouped })
    } catch (err) {
        res.status(500).json({ message: "Server error" })
    }
})

// ─── UPDATE ORDER STATUS (vendor) ────────────────────────────
orderRouter.put('/orders/:id/status', authenticateVendor, async (req, res) => {
    try {
        const orderId = req.params.id
        const { status } = req.body

        const order = await Order.findById(orderId)
        if (!order) return res.status(404).json({ message: "No order found" })
        if (order.vendorId.toString() !== req.vendor.id) {
            return res.status(403).json({ message: "Unauthorized" })
        }

        const validTransitions = {
            placed: ["preparing"],
            preparing: ["out for delivery"]
        }

        if (!validTransitions[order.status]?.includes(status)) {
            return res.status(400).json({ message: "Invalid status update" })
        }

        order.status = status
        await order.save()

        const io = req.app.get("io")
        io.to(order.vendorId.toString()).emit("orderUpdated", order)

        res.status(200).json({ message: "Status updated successfully", order })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── UPDATE DELIVERY STATUS ───────────────────────────────────
orderRouter.put('/orders/:id/delivery-status', verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body
        const order = await Order.findById(req.params.id)

        if (!order) return res.status(404).json({ message: "Not found" })
        if (order.status !== 'out for delivery') {
            return res.status(400).json({ message: "Invalid stage" })
        }
        if (!['delivered', 'cancelled'].includes(status)) {
            return res.status(400).json({ message: "Invalid status" })
        }

        order.status = status
        await order.save()

        const io = req.app.get("io")
        io.to(order.vendorId.toString()).emit("orderUpdated", order)

        res.json({ message: "Updated", order })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

module.exports = orderRouter