require('dotenv').config()
const express = require('express')
const router = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const User = require('../models/User.js')
const {authenticateUser} = require('../middleware/authmiddleware')

router.post('/signup',async (req,res)=>{
    try {
        const {name,email,password} = req.body
        const userExits = await User.findOne({email})
        if(userExits){
            return res.status(400).json({message:"Email already registered. Please login."})
        }
        const hash = await bcrypt.hash(password,13)
        const user = new User({name,email,password:hash})
        const saveUser = await user.save()
        const token  = jwt.sign({id:saveUser._id,role:"user"},process.env.Jwt_User_Secret,{expiresIn:'7d'})
        res.status(201).json({message:"Singn is successfull",token:token})
    } catch (err) {
        res.status(500).json({error: err.message})
    }
})

router.post('/login', async (req,res)=>{
    try {
        const {email,password} = req.body
        const user = await User.findOne({email})
        if(!user){
            return res.status(400).json({message:"User not found"})
        }
        const match = await bcrypt.compare(password,user.password)
        if(!match){
            return res.status(400).json({message:"Invalid password"})
        }
        const token = jwt.sign({id:user._id,role:"user"},process.env.Jwt_User_Secret,{expiresIn:"7d"})
        res.status(200).json({message:"Login successful",token:token})
    } catch (err) {
        res.status(500).json({error:err.message})
    }
})

router.post('/update-profile', authenticateUser, async (req,res)=>{
    try{

        const {phoneNumber,street,area,city,pincode}=req.body

        // reject if nothing provided

        if(!phoneNumber && !street && !area && !city && !pincode){
            return res.status(400).json({
                message:"No profile data provided"
            })
        }

        if(phoneNumber && !/^\d{10}$/.test(phoneNumber)){
            return res.status(400).json({
                message:"Please enter vaild phone number."
            })
        }

        // validate pincode (6 digits)

        if(pincode && !/^\d{6}$/.test(pincode)){
            return res.status(400).json({
                message:"Pincode must be exactly 6 digits"
            })
        }
        const user=await User.findById(req.user.id)

        // store previous profile before update

        if(user.phoneNumber || user.address){
            user.profileHistory.push({
                phoneNumber:user.phoneNumber,
                address:user.address,
                updatedAt:new Date()
            })
        }

        // update phone if exists

        if(phoneNumber){
            user.phoneNumber=phoneNumber
        }

        // update address fields safely

        user.address={
            street:street ?? user.address?.street,
            area:area ?? user.address?.area,
            city:city ?? user.address?.city,
            pincode:pincode ?? user.address?.pincode
        }

        await user.save()

        res.status(200).json({
            message:"Profile updated successfully"
        })

    }catch(error){

        res.status(500).json({
            message:error.message
        })

    }
})

router.get('/me',authenticateUser, async (req,res)=>{
    try {
        const user = await User.findById(req.user.id).select("-password")
        res.status(200).json(user)

    } catch (error) {
        res.status(500).json({ message:error.message })
    }

})

module.exports = router
