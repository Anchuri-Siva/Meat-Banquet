require('dotenv').config()
const express = require('express')
const vendorRouter = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Vendor = require('../models/Vendor') 
const Product = require('../models/Product')
const { authenticateVendor } = require('../middleware/authmiddleware')

vendorRouter.post('/register',async (req, res)=>{
    try {
        const {name,shopName,email,phoneNumber,password,shopImage,description}= req.body
        const vendorExits = await Vendor.findOne({email})
        if(vendorExits){
            return res.status(400).json({message:"Email already registered. Please login."})
        }
        const hash = await bcrypt.hash(password,13)
        const vendor = new Vendor({name,shopName,email,phoneNumber,password:hash,shopImage,description})
        const saveVendor = await vendor.save()
        const token = jwt.sign({id:saveVendor._id,role:"vendor"},process.env.Jwt_Vendor_Secret,{expiresIn:'7d'})
        res.status(200).json({message:"Registration is successful",token:token})
            
    } catch (err) {
        res.status(500).json({error:err.message})
    }
    
})

vendorRouter.post('/login',async (req,res)=>{
    try {
        const {email,password} = req.body
        const vendor = await Vendor.findOne({email})
        if(!vendor){
            return res.status(400).json({message:"User Not Found"})
        }
        const match = await bcrypt.compare(password,vendor.password)
        if(!match){
            return res.status(400).json({message:"Invaild Password"})
        }
        const token = jwt.sign({id:vendor._id,role:"vendor"},process.env.Jwt_Vendor_Secret,{expiresIn:'7d'})
        res.status(200).json({message:"Login, successful",token:token})
    } catch (err) {
        res.status(500).json({error:err.message})
    }
})

vendorRouter.get('/all', async (req,res)=>{
    try {
        const vendorsData = await Vendor.find()
        if(vendorsData.length === 0){
            return res.status(400).json({message:"No Vendor Found."})
        }
        res.status(200).json({message:"All vendors data", vendorsData})
    } catch (error) {
        res.status(500).json({err: error.message})
    }
})

vendorRouter.get('/active', async (req,res)=>{
    try {
       const activeVendors = await Vendor.find({isActive:true}) 
       if(activeVendors.length === 0){
        return res.status(400).json({message:"Vendors are currently Unavailable"})
       }
       res.status(200).json({message:"Available Venodrs",activeVendors})
    } catch (error) {
        res.status(500).json({err: error.message})
    }
})

vendorRouter.put('/status',authenticateVendor, async(req,res)=>{
    try {
        const vendorId = req.vendor.id
        const {isActive} = req.body
        const updateActiveStatus = await Vendor.findByIdAndUpdate(vendorId,{isActive},{new:true}).select("-password")
        if(!updateActiveStatus){
            return res.status(404).json({message:"Vendor not found"})
        }
        res.status(200).json({message:"Status Updated",updateActiveStatus})
    } catch (error) {
        res.status(500).json({err: error.message})
    }
})
vendorRouter.get('/products/:productId', async (req,res)=>{
    try {
        const {productId} = req.params
        const product = await Product.findById(productId)
        if(!product){
            return res.status(404).json({message:"Product not found"})
        }
        const products = await Product.find({name: product.name})

        const vendorId = products.map(p=>p.vendorId)
        const vendors = await Vendor.find({_id:{$in:vendorId},isActive:true})
        

        res.status(200).json({message:"Vendors list",vendors:vendors})
    } catch (error) {
        res.status(500).json({message:error.message})
    }
})

module.exports = vendorRouter


