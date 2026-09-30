require('dotenv').config()
const express = require('express')
const vendorRouter = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Vendor = require('../models/Vendor') 
const Product = require('../models/Product')
const { authenticateVendor } = require('../middleware/authmiddleware')
const upload = require("../middleware/upload")
const sendEmail = require("../utils/sendEmail")
const crypto = require("crypto")
const generateOTP = require("../utils/generateOtp")
const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};



const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

vendorRouter.post("/register", upload.single("shopImage"), async (req, res) => {
  try {
    const {
      name, shopName, password, description,
      shopStreet, shopArea, shopCity, shopPincode,
      homeStreet, homeArea, homeCity, homePincode
    } = req.body

    // normalise first, so the duplicate check and the saved value always agree
    const email = req.body.email?.trim().toLowerCase()
    const phoneNumber = req.body.phoneNumber?.trim()
    const shopImage = req.file?.path

    // ── validation (mirrors what the form already enforces) ──
    const required = {
      name, shopName, email, phoneNumber, password,
      shopStreet, shopArea, shopCity, shopPincode,
      homeStreet, homeArea, homeCity, homePincode
    }
    const missing = Object.keys(required).some(k => !String(required[k] ?? "").trim())
    if (missing) {
      return res.status(400).json({ message: "Please fill in all required fields" })
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" })
    }
    if (!/^\d{10}$/.test(phoneNumber)) {
      return res.status(400).json({ message: "Phone number must be 10 digits" })
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" })
    }
    if (!shopImage) {
      return res.status(400).json({ message: "Shop image is required" })
    }

    const vendorExists = await Vendor.findOne({ email })
    if (vendorExists) {
      return res.status(400).json({
        message: "Email already registered. Please login."
      })
    }

    const hash = await bcrypt.hash(password, 13)

    const vendor = new Vendor({
      name,
      shopName,
      email,
      phoneNumber,
      password: hash,
      shopImage,
      description,
      status: "pending",
      shopAddress: {
        street: shopStreet,
        area: shopArea,
        city: shopCity,
        pincode: shopPincode
      },
      homeAddress: {
        street: homeStreet,
        area: homeArea,
        city: homeCity,
        pincode: homePincode
      }
    })

    await vendor.save()

    // create JWT token
    const token = jwt.sign(
      { id: vendor._id, role: "vendor" },
      process.env.Jwt_Vendor_Secret,
      { expiresIn: "7d" }
    )

    res.status(201).json({
      message: "Registration successful. Waiting for admin approval.",
      token,
      vendor: {
        id: vendor._id,
        status: vendor.status,
        shopName: vendor.shopName
      }
    })
  } catch (err) {
    // only fires if you add `unique: true` to email in the schema (see notes)
    if (err.code === 11000) {
      return res.status(400).json({ message: "Email already registered. Please login." })
    }
    console.error("Vendor register error:", err)
    // the form reads `message`, so use that key (the old `error` key was never shown)
    res.status(500).json({ message: "Registration failed. Please try again." })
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
            return res.status(400).json({message:"Invalid Password"})
        }
        

        const token = jwt.sign({id:vendor._id,role:"vendor"},process.env.Jwt_Vendor_Secret,{expiresIn:'7d'})
        console.log("TOKEN PAYLOAD:", {
                                    id: vendor._id,
                                    role: "vendor"
                                    })

        res.status(200).json({
            message:"Login successful",
            token,
            vendor:{
                id:vendor._id,
                status:vendor.status,
                shopName:vendor.shopName
            }
        })
    } catch (err) {
        res.status(500).json({error:err.message})
    }
})

vendorRouter.post('/google-login', async (req, res) => {
    try {
        const admin = require('../FirebaseAdmin')
        const { idToken } = req.body

        if (!idToken) {
            return res.status(400).json({ message: "idToken is required" })
        }

        const decoded = await admin.auth().verifyIdToken(idToken)
        const { email } = decoded

        if (!email) {
            return res.status(400).json({ message: "Google account has no email" })
        }

        const vendor = await Vendor.findOne({ email })

        // ✅ do NOT auto-create — vendor schema needs shopName, phoneNumber, address etc.
        // that Google's token can't provide, so require normal registration first
        if (!vendor) {
            return res.status(404).json({
                message: "No vendor account found for this email. Please register your shop first."
            })
        }

        const token = jwt.sign(
            { id: vendor._id, role: "vendor" },
            process.env.Jwt_Vendor_Secret,
            { expiresIn: "7d" }
        )

        res.status(200).json({
            message: "Login successful",
            token,
            vendor: {
                id: vendor._id,
                status: vendor.status,
                shopName: vendor.shopName
            }
        })

    } catch (err) {
        console.log("Vendor Google auth error:", err.message)
        res.status(401).json({ message: "Google authentication failed" })
    }
})

vendorRouter.post("/forgot-password", async (req, res) => {
    try {
        const { email } = req.body

        const vendor = await Vendor.findOne({ email })
        if (!vendor) {
            return res.status(404).json({ message: "Vendor not found" })
        }

        const otp = generateOTP()

        vendor.otp = otp
        vendor.otpExpire = Date.now() + 5 * 60 * 1000

        await vendor.save()

        const message = `
            <div style="font-family: Arial; text-align:center;">
                <h2>Password Reset</h2>
                <p>Your OTP is:</p>
                <h1 style="color:blue;">${otp}</h1>
                <p>This OTP is valid for 5 minutes</p>
            </div>
        `

        await sendEmail(vendor.email, "Vendor Password Reset OTP", message)

        res.status(200).json({ message: "OTP sent to email" })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

vendorRouter.post("/verify-otp", async (req, res) => {
    try {
        const { email, otp } = req.body

        const vendor = await Vendor.findOne({ email })

        if (!vendor || vendor.otp !== otp || vendor.otpExpire < Date.now()) {
            return res.status(400).json({ message: "Invalid or expired OTP" })
        }

        res.status(200).json({ message: "OTP verified" })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

vendorRouter.post("/reset-password", async (req, res) => {
    try {
        const { email, otp, password } = req.body

        const vendor = await Vendor.findOne({ email })

        if (!vendor || vendor.otp !== otp || vendor.otpExpire < Date.now()) {
            return res.status(400).json({ message: "Invalid or expired OTP" })
        }

        const hash = await bcrypt.hash(password, 13)

        vendor.password = hash
        vendor.otp = undefined
        vendor.otpExpire = undefined

        await vendor.save()

        res.status(200).json({ message: "Password reset successful" })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

vendorRouter.get('/all', async (req, res) => {
  try {
    const vendorsData = await Vendor.find({
      status: "approved"
    }).lean()

    if (vendorsData.length === 0) {
      return res.status(404).json({ message: "No vendors found" })
    }

    res.status(200).json({
      message: "Approved vendors",
      vendorsData
    })

  } catch (error) {
    res.status(500).json({ err: error.message })
  }
})

vendorRouter.post("/save-fcm-token", authenticateVendor, async (req, res) => {
  try {
    const { fcmToken } = req.body;
    if (!fcmToken) return res.status(400).json({ message: "fcmToken required" });

    await Vendor.findByIdAndUpdate(req.vendor.id, { fcmToken });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

vendorRouter.get('/active', async (req,res)=>{
    try {
       const activeVendors = await Vendor.find({isActive:true}).lean(); 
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


vendorRouter.get('/products/:productId', async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId).lean();
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const products = await Product.find({
      name: new RegExp(`^${escapeRegex(product.name)}$`, 'i'),
      isAvailable: true
    }).populate({
      path: 'vendorId',
      match: { isActive: true },
      select: 'shopName shopImage isActive rating totalRatings'
    });

    const filteredProducts = products.filter(p => p.vendorId?.isActive);

    const lowestPrice = Math.min(...filteredProducts.map(p => p.price));

    res.status(200).json({
      message: "Vendors with product info",
      products: filteredProducts,
      lowestPrice
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ─── Replace the existing vendorRouter.post('/common', ...) with this ───────


vendorRouter.post('/common', async (req, res) => {
    try {
        const { productNames } = req.body

        if (!productNames || productNames.length === 0) {
            return res.status(400).json({ message: "Product names required" })
        }

        // 🔧 Normalize function
        const normalize = (str) =>
            str
                .toLowerCase()
                .replace(/[()\-]/g, " ")   // remove brackets & hyphens
                .replace(/\s+/g, " ")
                .trim()

        const normalizedInput = productNames.map(normalize)
        console.log("📥 normalizedInput:", normalizedInput)

        const allProducts = await Product.find({ isAvailable: true }).lean()

        // 🔥 FLEXIBLE MATCHING (FIXED)
        const filteredProducts = allProducts.filter(product => {
            const productName = normalize(product.name)

            return normalizedInput.some(input =>
                productName.includes(input) ||
                input.includes(productName)
            )
        })

        console.log("📦 filteredProducts:", filteredProducts.map(p => ({
            name: p.name,
            vendorId: p.vendorId
        })))

        if (filteredProducts.length === 0) {
            return res.status(200).json({ message: "No vendors found", vendors: [] })
        }

        // 🗺️ Build vendor-product map
        const vendorProductMap = {}

        filteredProducts.forEach(product => {
            const vendorId = product.vendorId.toString()
            const productName = normalize(product.name)

            if (!vendorProductMap[vendorId]) {
                vendorProductMap[vendorId] = new Set()
            }

            vendorProductMap[vendorId].add(productName)
        })

        console.log("🗺️ vendorProductMap:",
            Object.fromEntries(
                Object.entries(vendorProductMap).map(([k, v]) => [k, [...v]])
            )
        )

        // 🔥 FLEXIBLE QUALIFYING LOGIC (FIXED)
        const qualifyingVendorIds = Object.entries(vendorProductMap)
            .filter(([_, productSet]) =>
                normalizedInput.every(input =>
                    [...productSet].some(product =>
                        product.includes(input) ||
                        input.includes(product)
                    )
                )
            )
            .map(([vendorId]) => vendorId)

        console.log("✅ qualifyingVendorIds:", qualifyingVendorIds)

        if (qualifyingVendorIds.length === 0) {
            return res.status(200).json({ message: "No common vendors", vendors: [] })
        }

        const vendors = await Vendor.find({
            _id: { $in: qualifyingVendorIds },
            isActive: true,
            status: "approved"
        }).select("-password").lean()

        console.log("🏪 vendors returned:", vendors.map(v => v.shopName))

        res.status(200).json({
            message: "Common vendors",
            vendors
        })

    } catch (error) {
        console.error("❌ /common error:", error.message)
        res.status(500).json({ message: error.message })
    }
})

vendorRouter.get("/profile",authenticateVendor,async(req,res)=>{

    try{

        if(!req.vendor?.id){

            return res.status(401).json({
                message:"Invalid token payload"
            })

        }

        const vendor =
        await Vendor.findById(req.vendor.id)
        .select("-password")

        if(!vendor){

            return res.status(404).json({
                message:"Vendor not found"
            })

        }

        res.status(200).json(vendor)

    }
    catch(error){

        console.log(error)

        res.status(500).json({
            message:error.message
        })

    }

})

vendorRouter.put("/update-profile",authenticateVendor,upload.single("shopImage"),async(req,res)=>{
    try {
        const vendorId=req.vendor.id
        const vendor=await Vendor.findById(vendorId)
        if(!vendor){
            return res.status(404).json({message:"Vendor not found"})
        }

        vendor.profileHistory.push({
            shopName:vendor.shopName,
            name:vendor.name,
            phoneNumber:vendor.phoneNumber,
            shopAddress:{
                street:vendor.shopAddress?.street,
                area:vendor.shopAddress?.area,
                city:vendor.shopAddress?.city,
                pincode:vendor.shopAddress?.pincode
            },
            description:vendor.description,
            shopImage:vendor.shopImage,
            returnPolicy:vendor.returnPolicy
        })
        const{shopName,name,phoneNumber,description,shopAddress}=req.body
        if(shopName)vendor.shopName=shopName
        if(name)vendor.name=name
        if(phoneNumber)vendor.phoneNumber=phoneNumber
        if(description!==undefined)vendor.description=description
        if(shopAddress){
            vendor.shopAddress.street=shopAddress.street??vendor.shopAddress.street
            vendor.shopAddress.area=shopAddress.area??vendor.shopAddress.area
            vendor.shopAddress.city=shopAddress.city??vendor.shopAddress.city
            vendor.shopAddress.pincode=shopAddress.pincode??vendor.shopAddress.pincode
        }
        if(req.file){
        vendor.shopImage=req.file.path
        }
        await vendor.save()
        res.status(200).json({message:"Profile updated successfully",vendor})
    }catch(error){
    res.status(500).json({message:error.message})
    }
})

vendorRouter.patch('/toggle-status', authenticateVendor, async (req, res) => {
    try {
        const vendorId = req.vendor.id

        const vendor = await Vendor.findById(vendorId).select('-password')
        if (!vendor) {
            return res.status(404).json({ message: "Vendor not found" })
        }

        if (vendor.status !== "approved") {
            return res.status(403).json({ message: "Only approved vendors can change availability" })
        }

        vendor.isActive = !vendor.isActive
        await vendor.save()

        res.status(200).json({
            message: `Shop is now ${vendor.isActive ? "Open" : "Closed"}`,
            isActive: vendor.isActive
        })

    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})
vendorRouter.post('/logout', authenticateVendor, async (req, res) => {
  try {
    const vendorId = req.vendor.id

    await Vendor.findByIdAndUpdate(vendorId, { isActive: false })

    res.status(200).json({ message: "Logged out and shop closed successfully" })

  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// 🔍 GLOBAL SEARCH (products + vendors)
vendorRouter.get('/search', async (req, res) => {
  try {

    const { q } = req.query

    if (!q) {
      return res.status(400).json({ message: "Search query required" })
    }

    // 🔹 PRODUCTS
    const products = await Product.find({
      name: { $regex: q, $options: "i" },
      isAvailable: true
    })
    .limit(10)
    .lean()

    // 🔹 VENDORS (only approved + active)
    const vendors = await Vendor.find({
      shopName: { $regex: q, $options: "i" },
      status: "approved",
      isActive: true
    })
    .select("-password")
    .limit(10)
    .lean()

    res.status(200).json({
      message: "Search results",
      products,
      vendors
    })

  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// ⚡ LIVE SEARCH SUGGESTIONS
vendorRouter.get('/search/suggestions', async (req, res) => {
  try {

    const { q } = req.query

    if (!q) return res.json({ suggestions: [] })

    const products = await Product.find({
      name: { $regex: `^${q}`, $options: "i" }
    }).limit(5)

    const vendors = await Vendor.find({
      shopName: { $regex: `^${q}`, $options: "i" },
      status: "approved"
    }).limit(5)

    const suggestions = [
      ...products.map(p => p.name),
      ...vendors.map(v => v.shopName)
    ]

    res.json({ suggestions })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

vendorRouter.get('/:vendorId', async(req,res)=>{
    try {
        const {vendorId} = req.params
        const vendor = await Vendor.findById(vendorId).select('-password').populate('itemMenu').lean();
        if(!vendor ){
            return res.status(404).json({message:'Vendor Not Found'})
        }
        res.status(200).json({message:'Vendor data recived successfully', vendor})
    } catch (error) {
        res.status(500).json({message:error.massage})
    }
})

module.exports = vendorRouter


