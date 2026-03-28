const express = require('express')
const productRouter = express.Router()
const Order = require('../models/Order')
const Product = require('../models/Product')
const {authenticateUser,authenticateVendor} = require('../middleware/authmiddleware')

productRouter.post('/orders',authenticateUser, async (req,res)=>{
    try {
        const {vendorId,deliveryAddress,items} = req.body
        const userId = req.user.id
        const products = await Product.find({_id: { $in: items.map(item => item.productId) }})

        const allSameVendor = products.every(product => product.vendorId.toString() === vendorId)

        if(!allSameVendor){
            return res.status(400).json({ message: "All items must be from the same vendor" })
        }
        const deliveryCharges = 30
        const totalAmount = items.reduce((total,item)=>{
            return total + (item.price*item.quantity)
        },0) + deliveryCharges
        const order = new Order({userId,vendorId,deliveryAddress,items,totalAmount,status:'placed'})
        const saveOrder = await order.save()
        res.status(201).json({message:"Order placed successfully",order:saveOrder})
    } catch (error) {
        res.status(500).json({message: error.message})
    }
    
})
productRouter.get('/order/myorder',authenticateUser, async(req,res)=>{
    try {
        const userId = req.user.id
        const myorders = await Order.find({userId:userId}).populate("items.productId","name").populate("vendorId","shopName").sort({createdAt:-1})
        if(!myorders || myorders.length === 0){
            return res.status(200).json({message:"No order Yet"})
        }
        res.status(200).json({message:"Your Orders details",myorders})
    } catch (error) {
        res.status(500).json({message:error.message})
    }
    
})

productRouter.get('/orders/incoming', authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id;

        const orders = await Order.find({
            vendorId: vendorId,
            status: { $in: ['placed', 'preparing'] } // ✅ only active vendor orders
        })
        .populate("items.productId", "name price")
        .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Current orders",
            orders
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


productRouter.get('/orders/vendor/myorders', authenticateVendor, async (req, res) => {
  try {
    const vendorId = req.vendor.id

    const orders = await Order.find({
      vendorId,
      status: { $in: ['out for delivery', 'delivered', 'cancelled'] }
    })
    .populate("items.productId", "name")
    .sort({ createdAt: -1 })

    res.status(200).json({ orders })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

productRouter.put('/orders/:id/status', authenticateVendor, async (req, res) => {
    try {
        const orderId = req.params.id;
        const { status } = req.body;

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({ message: "No order found" });
        }

        // ✅ Ensure vendor owns the order
        if (order.vendorId.toString() !== req.vendor.id) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        // ✅ Valid transitions for vendor
        const validTransitions = {
            placed: ['preparing'],
            preparing: ['out for delivery']
        };

        const allowedNextStatuses = validTransitions[order.status];

        if (!allowedNextStatuses || !allowedNextStatuses.includes(status)) {
            return res.status(400).json({
                message: `Invalid status update from '${order.status}' to '${status}'`
            });
        }

        order.status = status;
        await order.save();

        res.status(200).json({
            message: "Status updated successfully",
            order
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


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

    res.json({ message: "Updated", order })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})
module.exports = productRouter







