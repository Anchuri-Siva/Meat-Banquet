require('dotenv').config()
const jwt = require('jsonwebtoken')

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
    console.log("TOKEN RECEIVED:", token)
    if(!token){
        return res.status(401).json({message:"Token is missing"})
    }
    try {
        const decode = jwt.verify(token,process.env.Jwt_Vendor_Secret)
        req.vendor = decode

        console.log("DECODED TOKEN:", decode)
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

const verifyAdmin = (req,res,next)=>{
    
    const token = req.headers.authorization?.split(" ")[1]
    if(!token){
        return res.status(401).json({message:"Unauthorized"})
        }

    try{
        const decoded = jwt.verify(token,process.env.Jwt_Admin_Secret)
        req.admin = decoded
    next()

    }catch(err){
        res.status(401).json({message:"Invalid token"})
    }

}


module.exports = {authenticateUser,authenticateVendor,verifyAdmin}



