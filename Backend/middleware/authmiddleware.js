require('dotenv').config()
const jwt = require('jsonwebtoken')
const Admin = require('../models/Admin')
const DeliveryAgent = require('../models/DeliveryAgent') 

const authenticateUser = (req,res,next)=>{
    const token = req.headers.authorization?.split(' ')[1]
    if(!token){
        return res.status(401).json({message:"Token is missing"})
    }
    try {
        const decoded = jwt.verify(token,process.env.Jwt_User_Secret)
        req.user = decoded
        if(decoded.role !=="user"){
            return res.status(403).json({message:"Your are not authorized"})
        } else{
            next()
        }
        
        
    } catch (error) {
        res.status(401).json({message:"Invaild or Token expired"})
    }
    
    
}

const authenticateVendor = (req,res,next)=>{
    const token = req.headers.authorization?.split(' ')[1]
    if(!token){
        return res.status(401).json({message:"Token is missing"})
    }
    try {
        const decode = jwt.verify(token,process.env.Jwt_Vendor_Secret)
        req.vendor = decode

        if(decode.role!=="vendor"){
            return res.status(403).json({message:"Your are not authrized"})
        }else{
            next()
        }
        
    } catch (error) {
        console.log("JWT VERIFY ERROR:", error.message)
        res.status(401).json({message:"Invaild or Token expired"})
    }
    
}

const verifyAdmin = async (req,res,next)=>{
    
    const token = req.headers.authorization?.split(" ")[1]

    if(!token){
        return res.status(401).json({message:"Unauthorized"})
    }

    try{
        const decoded = jwt.verify(token,process.env.Jwt_Admin_Secret)

        const admin = await Admin.findById(decoded.id)

        if(!admin){
            return res.status(404).json({message:"Admin not found"})
        }

        if(!admin.isActive){
            return res.status(403).json({message:"Admin blocked"})
        }

        req.admin = admin
        next()

    }catch(err){
        res.status(401).json({message:"Invalid token"})
    }
}

const authenticateDeliveryAgent = async (req, res, next) => {

    const token = req.headers.authorization?.split(' ')[1]

    if (!token) {
        return res.status(401).json({ message: "Token is missing" })
    }

    try {
        const decoded = jwt.verify(token, process.env.Jwt_Delivery_Secret)

        if (decoded.role !== "deliveryAgent") {
            return res.status(403).json({ message: "You are not authorized" })
        }

        const agent = await DeliveryAgent.findById(decoded.id)

        if (!agent) {
            return res.status(404).json({ message: "Delivery agent not found" })
        }

        if (!agent.isActive) {
            return res.status(403).json({ message: "Account blocked" })
        }

        req.agent = agent   // full document — access req.agent._id, req.agent.status, etc.
        next()

    } catch (error) {
        console.log("JWT VERIFY ERROR:", error.message)
        res.status(401).json({ message: "Invalid or Token expired" })
    }
}


module.exports = {authenticateUser,authenticateVendor,verifyAdmin,authenticateDeliveryAgent}



