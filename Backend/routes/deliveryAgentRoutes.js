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
const { offerOrderToAgent, sweepUnofferedOrders } = require('../utils/orderAssignment')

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

        // ✅ Only mark idle if the agent has NO active order — never override an in-progress delivery
        if (agent.verificationStatus === "verified") {
            if (!agent.currentOrder) {
                agent.status = "idle"
                agent.isAvailable = true
            } else {
                agent.isAvailable = false   // keep their real status (assigned/delivering) intact
            }
        }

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
                status: agent.status,
                isActive: agent.isActive
            }
        })

        const io = req.app.get("io")
        if (agent.status === "idle") {
            sweepUnofferedOrders(io)
        }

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

// ── GET MY CURRENTLY ASSIGNED ORDER ─────────────────────────
router.get("/current-order", authenticateDeliveryAgent, async (req, res) => {
    try {
        if (!req.agent.currentOrder) {
            return res.json({ success: true, order: null })
        }

        const order = await Order.findById(req.agent.currentOrder)
            .populate("userId", "name")
            .populate("vendorId", "shopName shopAddress phoneNumber")
            .populate("items.productId", "name")

        res.json({ success: true, order })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ── ACCEPT ASSIGNED ORDER ───────────────────────────────────
router.post("/accept-order/:orderId", authenticateDeliveryAgent, async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)
        if (!order) return res.status(404).json({ message: "Order not found" })

        if (!order.deliveryAgent || order.deliveryAgent.toString() !== req.agent._id.toString()) {
            return res.status(403).json({ message: "This order is not assigned to you" })
        }

        order.agentAcceptedAt = new Date()
        order.deliveryType = "agent"    // ✅ confirmed now
        order.status = "preparing"       // ✅ moves forward only on acceptance
        await order.save()

        await DeliveryAgent.findByIdAndUpdate(req.agent._id, { status: "delivering" })

        const io = req.app.get("io")
        io.to("admin").emit("orderUpdated", order)
        if (order.vendorId) io.to(order.vendorId.toString()).emit("orderUpdated", order)

        res.json({ success: true, message: "Order accepted", order })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ── REJECT ASSIGNED ORDER ───────────────────────────────────
router.post("/reject-order/:orderId", authenticateDeliveryAgent, async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)
        if (!order) return res.status(404).json({ message: "Order not found" })

        if (!order.deliveryAgent || order.deliveryAgent.toString() !== req.agent._id.toString()) {
            return res.status(403).json({ message: "This order is not assigned to you" })
        }

        order.rejectedAgents = order.rejectedAgents || []
        order.rejectedAgents.push(req.agent._id)
        order.deliveryAgent = null
        order.deliveryType = null
        // status stays "placed" — nothing was ever confirmed
        await order.save()

        await DeliveryAgent.findByIdAndUpdate(req.agent._id, {
            status: "idle",
            currentOrder: null
        })

        const io = req.app.get("io")
        io.to("admin").emit("orderUpdated", order)

        res.json({ success: true, message: "Order rejected", order })

        // ✅ try the next idle agent automatically
        try {
            const nextAgent = await offerOrderToAgent(order._id, io)
            if (!nextAgent) {
                io.to("admin").emit("orderNeedsReassignment", order)
            }
        } catch (e) {
            console.log("Offer-to-next-agent error:", e.message)
        }

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ── MARK DELIVERED ──────────────────────────────────────────
router.put("/order/:orderId/delivered", authenticateDeliveryAgent, async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)
        if (!order) return res.status(404).json({ message: "Order not found" })

        if (order.deliveryAgent.toString() !== req.agent._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" })
        }

        order.status = "delivered"
        order.deliveredAt = new Date()
        await order.save()

        await DeliveryAgent.findByIdAndUpdate(req.agent._id, {
            status: "idle",
            currentOrder: null,
            $inc: { totalDeliveries: 1 }
        })

        const io = req.app.get("io")
        io.to("admin").emit("orderUpdated", order)
        io.to(order.vendorId.toString()).emit("orderUpdated", order)

        res.json({ success: true, order })

        // ✅ agent just freed up — check if anything's waiting
        sweepUnofferedOrders(io)

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ── TOGGLE ONLINE / OFFLINE ──────────────────────────────────
router.patch("/toggle-online", authenticateDeliveryAgent, async (req, res) => {
    try {
        if (req.agent.status === "assigned" || req.agent.status === "delivering") {
            return res.status(400).json({ message: "Cannot go offline while on an active delivery" })
        }

        const newStatus = req.agent.status === "offline" ? "idle" : "offline"

        if (newStatus === "idle" && req.agent.currentOrder) {   // ✅ NEW
            return res.status(400).json({ message: "You still have an active order" })
        }

        const updated = await DeliveryAgent.findByIdAndUpdate(
            req.agent._id,
            { status: newStatus, isAvailable: newStatus === "idle" },
            { new: true }
        ).select("-password")

        res.json({ success: true, agent: updated })

        if (newStatus === "idle") {
            const io = req.app.get("io")
            sweepUnofferedOrders(io)
        }

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ── FORCE OFFLINE (used by logout — unconditional, no inference needed) ─
router.patch("/go-offline", authenticateDeliveryAgent, async (req, res) => {
    try {
        if (req.agent.status === "assigned" || req.agent.status === "delivering") {
            return res.status(400).json({ message: "Cannot go offline while on an active delivery" })
        }

        if (req.agent.status === "offline") {
            return res.json({ success: true, agent: req.agent, alreadyOffline: true })
        }

        const updated = await DeliveryAgent.findByIdAndUpdate(
            req.agent._id,
            { status: "offline", isAvailable: false },
            { new: true }
        ).select("-password")

        res.json({ success: true, agent: updated })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.put("/order/:orderId/picked-up", authenticateDeliveryAgent, async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId)
        if (!order) return res.status(404).json({ message: "Order not found" })

        if (order.deliveryAgent.toString() !== req.agent._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" })
        }

        order.pickedUpAt = new Date()
        order.status = "out for delivery"   // ✅ NEW
        await order.save()

        const io = req.app.get("io")
        io.to("admin").emit("orderUpdated", order)
        io.to(order.vendorId.toString()).emit("orderUpdated", order)

        res.json({ success: true, order })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})


// ── ORDER HISTORY FOR AGENT ─────────────────────────────────
router.get("/my-orders", authenticateDeliveryAgent, async (req, res) => {
    try {
        const orders = await Order.find({
            deliveryAgent: req.agent._id,
            status: { $in: ["delivered", "cancelled"] }
        })
            .populate("vendorId", "shopName")
            .sort({ createdAt: -1 })

        res.json({ success: true, orders })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ── MY EARNINGS (agent's own view of what they've earned & owe) ─────
router.get("/my-earnings", authenticateDeliveryAgent, async (req, res) => {
  try {
    const orders = await Order.find({
      deliveryAgent: req.agent._id,
      status: "delivered",
      deliveryType: "agent"
    })
      .populate("vendorId", "shopName")
      .sort({ createdAt: -1 });

    const result = {};
    let overallEarned = 0;
    let overallOwed = 0;
    let overallPendingOwed = 0;

    orders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
      });

      const itemsTotal = order.itemsTotal || 0;
      const deliveryCharges = order.deliveryCharges || 0;
      const agentCommission = Math.round(itemsTotal * 0.04);
      const agentEarning = agentCommission + deliveryCharges;
      const owedToAdmin = Math.round((order.totalAmount || 0) - agentEarning);
      const settlementStatus = order.agentSettlementStatus || "pending";

      if (!result[date]) {
        result[date] = {
          date,
          totalOrders: 0,
          totalAgentEarning: 0,
          totalOwedToAdmin: 0,
          settlementStatus: "paid",
          orders: []
        };
      }

      const g = result[date];

      g.orders.push({
        _id: order._id,
        vendorName: order.vendorId?.shopName || "Vendor",
        itemsTotal,
        deliveryCharges,
        agentCommission,
        agentEarning,
        owedToAdmin,
        settlementStatus,
        deliveredAt: order.deliveredAt
      });

      g.totalOrders += 1;
      g.totalAgentEarning += agentEarning;
      g.totalOwedToAdmin += owedToAdmin;

      if (settlementStatus === "pending") g.settlementStatus = "pending";

      overallEarned += agentEarning;
      overallOwed += owedToAdmin;
      if (settlementStatus === "pending") overallPendingOwed += owedToAdmin;
    });

    const dates = Object.values(result).sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );

    res.json({
      success: true,
      summary: {
        totalOrders: orders.length,
        totalEarned: overallEarned,
        totalOwedAllTime: overallOwed,
        pendingOwed: overallPendingOwed
      },
      data: dates
    });

  } catch (err) {
    console.log("Agent my-earnings error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});


// ✅ GET OWN PROFILE
router.get('/me', authenticateDeliveryAgent, async (req, res) => {
    try {
        const agent = await DeliveryAgent.findById(req.agent._id).select("-password")
        res.status(200).json({ success: true, data: agent })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

router.post("/save-fcm-token", authenticateDeliveryAgent, async (req, res) => {
  try {
    const { fcmToken } = req.body;
    if (!fcmToken) return res.status(400).json({ message: "fcmToken required" });

    await DeliveryAgent.findByIdAndUpdate(req.agent._id, { fcmToken });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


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

    if (!["pending", "verified", "rejected"].includes(verificationStatus)) {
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