require('dotenv').config()
const express = require('express')
const vendorRouter = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Vendor = require('../models/Vendor') 

vendorRouter.post('/register',async (req, res)=>{
    try {
        const {name,shopName,email,phoneNumber,password}= req.body
        const vendorExits = await Vendor.findOne({email})
        if(vendorExits){
            return res.status(400).json({message:"Email already registered. Please login."})
        }
        const hash = await bcrypt.hash(password,13)
        const vendor = new Vendor({name,shopName,email,phoneNumber,password:hash})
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

module.exports = vendorRouter


