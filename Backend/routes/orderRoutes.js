const express = require('express')
const productRouter = express.Router()
const Order = require('../models/Order')
const Product = require('../models/Product')
const { authenticateUser, authenticateVendor } = require('../middleware/authmiddleware')

// ─── PLACE ORDER ─────────────────────────────────────────────
productRouter.post('/orders', authenticateUser, async (req, res) => {
    try {
        const { vendorId, deliveryAddress, items, packagingCharge } = req.body
        const userId = req.user.id

        if (!items || items.length === 0) {
            return res.status(400).json({ message: "Cart is empty" })
        }

        // Fetch all products in one query
        const products = await Product.find({
            _id: { $in: items.map(item => item.productId) }
        })

        // Build a map for quick lookup
        const productMap = {}
        products.forEach(p => { productMap[p._id.toString()] = p })

        // Validate all items belong to same vendor
        const allSameVendor = products.every(
            product => product.vendorId.toString() === vendorId
        )
        if (!allSameVendor) {
            return res.status(400).json({ message: "All items must be from same vendor" })
        }

        const deliveryCharges = 30

        // Build order items + validate + calculate total
        let itemsTotal = 0
        const orderItems = []

        for (const item of items) {
            const product = productMap[item.productId]

            if (!product) {
                return res.status(400).json({ message: `Product not found: ${item.productId}` })
            }

            if (product.weightType === 'variable') {
                // Only variable products have quantity limits
                if (item.quantity > 4) {
                    return res.status(400).json({
                        message: `Max 4kg allowed per product (${product.name})`
                    })
                }
                itemsTotal += item.price * item.quantity

                orderItems.push({
                    productId: item.productId,
                    quantity:  item.quantity,
                    price:     item.price,
                    weightType: 'variable'
                })

            } else {
                // Fixed weight product — quantity is always 1, price is fixed
                // Snapshot fixedWeight for order history
                itemsTotal += item.price * 1

                orderItems.push({
                    productId:   item.productId,
                    quantity:    1,
                    price:       item.price,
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
            userId,
            vendorId,
            deliveryAddress,
            items: orderItems,
            itemsTotal,
            packagingCharge: packagingCharge || 0,
            deliveryCharges,
            totalAmount,
            estimatedDeliveryTime: 30,
            status: "placed"
        })

        const savedOrder = await order.save()

        // Socket emit
        const io = req.app.get("io")
        io.to(vendorId.toString()).emit("newOrder", savedOrder)
        io.to("admin").emit("newOrder", savedOrder)

        res.status(201).json({ message: "Order placed successfully", order: savedOrder })

    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── USER ORDER HISTORY ──────────────────────────────────────
productRouter.get('/order/myorder', authenticateUser, async (req, res) => {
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
productRouter.get('/orders/incoming', authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id
        const orders = await Order.find({
            vendorId,
            status: { $in: ['placed', 'preparing'] }
        })
            .populate("items.productId", "name price weightType fixedWeight")
            .sort({ createdAt: -1 })

        res.status(200).json({ message: "Current orders", orders })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── VENDOR PAST ORDERS ──────────────────────────────────────
productRouter.get('/orders/vendor/myorders', authenticateVendor, async (req, res) => {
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
productRouter.get("/vendor/orders/history", authenticateVendor, async (req, res) => {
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
productRouter.get("/vendor/earnings", authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id
        const orders = await Order.find({ vendorId, status: "delivered" })
            .populate("items.productId", "name")

        const grouped = {}

        orders.forEach(order => {
            const date = new Date(order.createdAt).toLocaleDateString()
            const itemsTotal = order.items.reduce(
                (sum, item) => sum + item.price * item.quantity, 0
            )

            if (!grouped[date]) {
                grouped[date] = {
                    totalAmount: 0,
                    totalOrders: 0,
                    settlementStatus: order.settlementStatus,
                    orders: []
                }
            }

            grouped[date].totalAmount += itemsTotal
            grouped[date].totalOrders += 1
            grouped[date].orders.push({ ...order._doc, itemsTotal })
        })

        res.json({ earnings: grouped })
    } catch (err) {
        res.status(500).json({ message: "Server error" })
    }
})

// ─── UPDATE ORDER STATUS (vendor) ────────────────────────────
productRouter.put('/orders/:id/status', authenticateVendor, async (req, res) => {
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

// ─── UPDATE DELIVERY STATUS (delivery partner) ───────────────
productRouter.put('/orders/:id/delivery-status', async (req, res) => {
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

module.exports = productRouter
