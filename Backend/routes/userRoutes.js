require('dotenv').config()
const express = require('express')
const router = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const User = require('../models/User.js')


router.post('/singin',async (req,res)=>{
    try {
        const {name,email,phoneNumber,password} = req.body
        const userExits = await User.findOne({email})
        if(userExits){
            return res.status(400).json({message:"Email already registered. Please login."})
        }
        const hash = await bcrypt.hash(password,13)
        const user = new User({name,email,password:hash,phoneNumber})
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

module.exports = router
