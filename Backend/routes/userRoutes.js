require('dotenv').config()
const express = require('express')
const router = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const User = require('../models/User.js')
const {authenticateUser} = require('../middleware/authmiddleware')
const crypto = require("crypto")
const sendEmail = require("../utils/sendEmail")
const generateOTP = require("../utils/generateOtp.js")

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
        const token  = jwt.sign({id:saveUser._id,role:"user"},process.env.Jwt_User_Secret,{expiresIn:'30d'})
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
        const token = jwt.sign({id:user._id,role:"user"},process.env.Jwt_User_Secret,{expiresIn:"30d"})
        res.status(200).json({message:"Login successful",token:token})
    } catch (err) {
        res.status(500).json({error:err.message})
    }
})


router.post("/forgot-password", async (req, res) => {
    try {
        const { email } = req.body

        const user = await User.findOne({ email })
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }

        const otp = generateOTP()

        user.otp = otp
        user.otpExpire = Date.now() + 5 * 60 * 1000 // 5 min

        await user.save()

        const message = `
            <div style="font-family: Arial; text-align:center;">
                <h2>Password Reset</h2>
                <p>Your OTP is:</p>
                <h1 style="color:blue;">${otp}</h1>
                <p>This OTP is valid for 5 minutes</p>
            </div>
        `

        await sendEmail(user.email, "Password Reset OTP", message)

        res.status(200).json({ message: "OTP sent to email" })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.post("/verify-otp", async (req, res) => {
    try {
        const { email, otp } = req.body

        const user = await User.findOne({ email })

        if (!user || user.otp !== otp || user.otpExpire < Date.now()) {
            return res.status(400).json({ message: "Invalid or expired OTP" })
        }

        res.status(200).json({ message: "OTP verified" })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.post("/reset-password", async (req, res) => {
    try {
        const { email, otp, password } = req.body

        const user = await User.findOne({ email })

        if (!user || user.otp !== otp || user.otpExpire < Date.now()) {
            return res.status(400).json({ message: "Invalid or expired OTP" })
        }

        const hash = await bcrypt.hash(password, 13)

        user.password = hash
        user.otp = undefined
        user.otpExpire = undefined

        await user.save()

        res.status(200).json({ message: "Password reset successful" })

    } catch (err) {
        res.status(500).json({ message: err.message })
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

router.post('/google-login', async (req, res) => {
    try {
        const admin = require('../FirebaseAdmin')  // adjust path to match your project structure
        const { idToken } = req.body

        if (!idToken) {
            return res.status(400).json({ message: "idToken is required" })
        }

        const decoded = await admin.auth().verifyIdToken(idToken)
        const { email, name } = decoded

        if (!email) {
            return res.status(400).json({ message: "Google account has no email" })
        }

        let user = await User.findOne({ email })

        if (!user) {
            // New user via Google — password field is required by the schema,
            // so store a random hash the user will never need or use.
            const randomPassword = crypto.randomBytes(24).toString('hex')
            const hash = await bcrypt.hash(randomPassword, 13)

            user = new User({
                name: name || "User",
                email,
                password: hash
            })
            await user.save()
        }

        if (user.isBlocked) {
            return res.status(403).json({ message: user.blockedReason || "Account blocked" })
        }

        const token = jwt.sign(
            { id: user._id, role: "user" },
            process.env.Jwt_User_Secret,
            { expiresIn: "30d" }
        )

        res.status(200).json({ message: "Login successful", token })

    } catch (err) {
        console.log("Google auth error:", err.message)
        res.status(401).json({ message: "Google authentication failed" })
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
