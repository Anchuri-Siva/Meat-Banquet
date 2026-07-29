require('dotenv').config()
const express = require('express')
const router = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const DeliveryAgent = require('../models/DeliveryAgent')
const { authenticateDeliveryAgent, verifyAdmin} = require('../middleware/authmiddleware')
const upload = require("../middleware/upload")
const sendEmail = require("../utils/sendEmail")
const generateOTP = require("../utils/generateOtp")
const crypto = require("crypto")
const Order = require('../models/Order')

const multer = require("multer")   // ✅ ADD — needed to detect MulterError

const agentDocsUpload = upload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "bikeImage", maxCount: 1 },
    { name: "licenceFront", maxCount: 1 },
    { name: "licenceBack", maxCount: 1 },
    { name: "aadharFront", maxCount: 1 },
    { name: "aadharBack", maxCount: 1 },
    { name: "panImage", maxCount: 1 }
])

// ✅ Wrapper — catches multer/Cloudinary errors and returns clean JSON
const handleAgentUpload = (req, res, next) => {
    agentDocsUpload(req, res, (err) => {
        if (err) {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({ message: "One of the files exceeds the 5MB limit" })
                }
                if (err.code === 'LIMIT_UNEXPECTED_FILE') {
                    return res.status(400).json({ message: `Unexpected file field: ${err.field}. Check your form field names.` })
                }
                return res.status(400).json({ message: `Upload error: ${err.message}` })
            }
            // Cloudinary format rejection or other errors land here
            return res.status(400).json({ message: err.message || "File upload failed" })
        }
        next()
    })
}

router.post('/signup', handleAgentUpload, async (req, res) => {
    try {
        const {
            name, email, password, phoneNumber,
            drivingLicenceNumber, aadharNumber, panNumber,
            vehicleType, vehicleNumberPlate
        } = req.body

        // ── Basic required fields ──────────────────────────
        if (!name || !email || !password || !phoneNumber) {
            return res.status(400).json({ message: "Name, email, password and phone number are required" })
        }

        const exists = await DeliveryAgent.findOne({ email })
        if (exists) {
            return res.status(400).json({ message: "Email already registered" })
        }

        const phoneExists = await DeliveryAgent.findOne({ phoneNumber })
        if (phoneExists) {
            return res.status(400).json({ message: "Phone number already registered" })
        }

        const files = req.files || {}

        // ── Required documents ──────────────────────────────
        if (!files.profileImage?.[0]) {
            return res.status(400).json({ message: "Profile photo is required" })
        }
        if (!files.bikeImage?.[0]) {
            return res.status(400).json({ message: "Vehicle photo is required" })
        }
        if (!files.licenceFront?.[0] || !files.licenceBack?.[0]) {
            return res.status(400).json({ message: "Driving licence front and back images are required" })
        }
        if (!drivingLicenceNumber) {
            return res.status(400).json({ message: "Driving licence number is required" })
        }

        // ── Identity proof: Aadhar OR PAN (at least one) ────
        const hasAadhar = !!(files.aadharFront?.[0] && aadharNumber)
        const hasPan    = !!(files.panImage?.[0] && panNumber)

        if (!hasAadhar && !hasPan) {
            return res.status(400).json({
                message: "Please provide either Aadhar (number + front image) or PAN (number + image) as identity proof"
            })
        }

        const hash = await bcrypt.hash(password, 12)

        const agent = new DeliveryAgent({
            name,
            email,
            password: hash,
            phoneNumber,

            profileImage: files.profileImage[0].path,

            drivingLicence: {
                number: drivingLicenceNumber,
                image: files.licenceFront[0].path,
                imageBack: files.licenceBack[0].path
            },

            vehicle: {
                type: vehicleType?.toLowerCase() || 'bike',
                numberPlate: vehicleNumberPlate || "",
                image: files.bikeImage[0].path
            },

            verificationStatus: 'pending'   // ✅ admin must verify before agent goes live
        })

        // ── Attach whichever identity proof was provided ────
        if (hasAadhar) {
            agent.aadhar = {
                number: aadharNumber,
                imageFront: files.aadharFront[0].path,
                imageBack: files.aadharBack?.[0]?.path || ""
            }
        }

        if (hasPan) {
            agent.panCard = {
                number: panNumber,
                image: files.panImage[0].path
            }
        }

        const saved = await agent.save()

        const token = jwt.sign(
            { id: saved._id, role: "deliveryAgent" },
            process.env.Jwt_Delivery_Secret,
            { expiresIn: "30d" }
        )

        res.status(201).json({
            message: "Signup successful. Waiting for admin verification.",
            deliveryToken: token,
            agent: {
                id: saved._id,
                name: saved.name,
                verificationStatus: saved.verificationStatus
            }
        })

    } catch (err) {
        console.log("Delivery agent signup error:", err.message)
        res.status(500).json({ message: err.message })
    }
})

// ✅ DELIVERY AGENT LOGIN
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body

        const agent = await DeliveryAgent.findOne({ email })
        if (!agent) {
            return res.status(400).json({ message: "Delivery agent not found" })
        }

        if (!agent.isActive) {
            return res.status(403).json({ message: "Account blocked" })
        }

        const match = await bcrypt.compare(password, agent.password)
        if (!match) {
            return res.status(400).json({ message: "Invalid password" })
        }

        agent.lastLogin = new Date()
        await agent.save()

        const token = jwt.sign(
            { id: agent._id, role: "deliveryAgent" },
            process.env.Jwt_Delivery_Secret,
            { expiresIn: "30d" }
        )

        res.status(200).json({
            message: "Login successful",
            deliveryToken: token,  
            agent: {
                id: agent._id,
                name: agent.name,
                verificationStatus: agent.verificationStatus,
                isActive: agent.isActive
            }
        })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.post("/forgot-password", async (req, res) => {
    try {
        const { email } = req.body

        const agent = await DeliveryAgent.findOne({ email })
        if (!agent) {
            return res.status(404).json({ message: "Agent not found" })
        }

        const otp = generateOTP()

        agent.otp = otp
        agent.otpExpire = Date.now() + 5 * 60 * 1000

        await agent.save()

        const message = `
            <div style="font-family: Arial; text-align:center;">
                <h2>Password Reset</h2>
                <p>Your OTP is:</p>
                <h1 style="color:blue;">${otp}</h1>
                <p>This OTP is valid for 5 minutes</p>
            </div>
        `

        await sendEmail(agent.email, "Delivery Agent Password Reset OTP", message)

        res.status(200).json({ message: "OTP sent to email" })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.post("/verify-otp", async (req, res) => {
    try {
        const { email, otp } = req.body

        const agent = await DeliveryAgent.findOne({ email })

        if (!agent || agent.otp !== otp || agent.otpExpire < Date.now()) {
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

        const agent = await DeliveryAgent.findOne({ email })

        if (!agent || agent.otp !== otp || agent.otpExpire < Date.now()) {
            return res.status(400).json({ message: "Invalid or expired OTP" })
        }

        const hash = await bcrypt.hash(password, 12)

        agent.password = hash
        agent.otp = undefined
        agent.otpExpire = undefined

        await agent.save()

        res.status(200).json({ message: "Password reset successful" })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// Feature requirement routes not used yet 

router.get("/available-orders", authenticateDeliveryAgent, async (req, res) => {
    try {
        const orders = await Order.find({ status: "ready" }) // or "pending pickup"

        res.status(200).json({ success: true, orders })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.post("/accept-order/:orderId", authenticateDeliveryAgent, async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)

        if (!order) {
            return res.status(404).json({ message: "Order not found" })
        }

        if (order.deliveryAgent) {
            return res.status(400).json({ message: "Already assigned" })
        }

        order.deliveryAgent = req.agent._id
        order.status = "assigned"

        await order.save()

        res.status(200).json({ message: "Order accepted", order })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.put("/update-status/:orderId", authenticateDeliveryAgent, async (req, res) => {
    try {
        const { status } = req.body

        const order = await Order.findById(req.params.orderId)

        if (!order) {
            return res.status(404).json({ message: "Order not found" })
        }

        if (order.deliveryAgent.toString() !== req.agent._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" })
        }

        order.status = status
        await order.save()

        res.status(200).json({ message: "Status updated", order })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.get("/my-orders", authenticateDeliveryAgent, async (req, res) => {
    try {
        const orders = await Order.find({ deliveryAgent: req.agent._id })

        res.status(200).json({ success: true, orders })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ✅ GET OWN PROFILE
router.get('/me', authenticateDeliveryAgent, async (req, res) => {
    try {
        const agent = await DeliveryAgent.findById(req.agent._id).select("-password")
        res.status(200).json({ success: true, data: agent })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})


// GET agents by status (admin) — now includes today's order count + online status per agent
router.get("/", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.query
    const query = status ? { verificationStatus: status } : {}

    const agents = await DeliveryAgent.find(query)
      .select("-password -otp -otpExpire")
      .sort({ createdAt: -1 })
      .lean()

    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date()
    endOfDay.setHours(23, 59, 59, 999)

    const agentIds = agents.map(a => a._id)

    const counts = await Order.aggregate([
      {
        $match: {
          deliveryAgent: { $in: agentIds },
          createdAt: { $gte: startOfDay, $lte: endOfDay }
        }
      },
      { $group: { _id: "$deliveryAgent", count: { $sum: 1 } } }
    ])

    const countMap = {}
    counts.forEach(c => { countMap[c._id.toString()] = c.count })

    const enriched = agents.map(a => ({
      ...a,
      todayOrderCount: countMap[a._id.toString()] || 0,
      isOnline: a.status !== "offline"
    }))

    res.json({ data: enriched })
  } catch (err) {
    console.error("FETCH AGENTS ERROR:", err)
    res.status(500).json({ message: err.message })
  }
});

// GET single agent — full details for the modal (admin)
router.get("/:id/details", verifyAdmin, async (req, res) => {
  try {
    const agent = await DeliveryAgent.findById(req.params.id).select("-password -otp -otpExpire")
    if (!agent) return res.status(404).json({ message: "Agent not found" })

    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date()
    endOfDay.setHours(23, 59, 59, 999)

    const todayOrderCount = await Order.countDocuments({
      deliveryAgent: agent._id,
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    })

    res.json({
      data: {
        ...agent.toObject(),
        todayOrderCount,
        isOnline: agent.status !== "offline"
      }
    })
  } catch (err) {
    console.error("AGENT DETAILS ERROR:", err)
    res.status(500).json({ message: err.message })
  }
});

// UPDATE verification status (admin)
router.patch("/:id", verifyAdmin, async (req, res) => {
  try {
    const { verificationStatus } = req.body

    if (!["pending", "approved", "rejected"].includes(verificationStatus)) {
      return res.status(400).json({ message: "Invalid status" })
    }

    const agent = await DeliveryAgent.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus,
        verifiedBy: req.admin._id,
        verifiedAt: new Date()
      },
      { new: true }
    ).select("-password")

    if (!agent) return res.status(404).json({ message: "Agent not found" })

    res.json({ data: agent })
  } catch (err) {
    console.error("STATUS UPDATE ERROR:", err)
    res.status(500).json({ message: err.message })
  }
});

// ADMIN — EDIT AGENT DETAILS (text fields only; documents/images stay as uploaded at signup)
router.put("/:id/update", verifyAdmin, async (req, res) => {
  try {
    const body = req.body
    const updateData = {}

    if (body.name !== undefined) updateData.name = body.name
    if (body.phoneNumber !== undefined) updateData.phoneNumber = body.phoneNumber
    if (body.dateOfBirth !== undefined) updateData.dateOfBirth = body.dateOfBirth
    if (body.gender !== undefined) updateData.gender = body.gender

    if (body.address) updateData.address = body.address
    if (body.emergencyContact) updateData.emergencyContact = body.emergencyContact
    if (body.bankDetails) updateData.bankDetails = body.bankDetails
    if (body.serviceArea) updateData.serviceArea = body.serviceArea
    if (body.vehicle) updateData.vehicle = body.vehicle

    if (body.drivingLicenceNumber !== undefined) {
      updateData["drivingLicence.number"] = body.drivingLicenceNumber
    }

    const agent = await DeliveryAgent.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password")

    if (!agent) return res.status(404).json({ message: "Agent not found" })

    res.json({ message: "Agent updated", data: agent })
  } catch (err) {
    console.error("AGENT UPDATE ERROR:", err)
    res.status(500).json({ message: err.message })
  }
});

// BLOCK / UNBLOCK — fixed (findByIdAndUpdate, no full-doc validation)
router.patch("/:id/toggle-block", verifyAdmin, async (req, res) => {
  try {
    const agent = await DeliveryAgent.findById(req.params.id).select("isActive")

    if (!agent) {
      return res.status(404).json({ message: "Agent not found" })
    }

    const updated = await DeliveryAgent.findByIdAndUpdate(
      req.params.id,
      { isActive: !agent.isActive },
      { new: true }
    ).select("-password")

    res.json({ data: updated })
  } catch (err) {
    console.error("BLOCK ERROR:", err)
    res.status(500).json({ message: err.message })
  }
});


module.exports = router