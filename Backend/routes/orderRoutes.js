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

productRouter.get('/orders/incoming',authenticateVendor, async (req,res)=>{
    try {
        const today = new Date()
        today.setHours(0,0,0,0)
        const vendorId = req.vendor.id
        const status = req.query.status || 'placed'
        const order = await Order.find({
            vendorId:vendorId,
            createdAt:{ $gte :today},
            status:status
        })
        res.status(200).json({message:"Incoming orders",order})
    } catch (error) {
        res.status(500).json({message: error.message})
    }
})

productRouter.put('/orders/:id/status',authenticateVendor, async(req,res)=>{
    try {
        const orderId = req.params.id
        const {status} = req.body
        const updateOrder = await Order.findByIdAndUpdate(orderId,{status},{new:true})
        if(!updateOrder){
            return res.status(404).json({message:"No order found"})
        }
        res.status(200).json({message:"Status is updated", order:updateOrder})
    } catch (error) {
        res.status(500).json({message:error.message})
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

module.exports = productRouter







