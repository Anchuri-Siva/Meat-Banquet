require('dotenv').config()
const express = require('express')
const adminRouter = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Admin = require('../models/Admin')
const Vendor = require('../models/Vendor.js')
const Order = require('../models/Order')
const Product = require('../models/Product')
const User = require('../models/User')
const {verifyAdmin} = require('../middleware/authmiddleware')
const upload = require("../middleware/upload")
const { invalidateCache } = require('../utils/cache')
const MarketPrice = require('../models/MarketPrice')
const { calculatePrice } = require('../utils/priceCalculator')
const DeliveryAgent = require('../models/DeliveryAgent')
const sendPushNotification = require("../utils/sendPushNotification")
const { offerOrderToAgent, sweepUnofferedOrders } = require('../utils/orderAssignment')

// ── HELPER ────────────────────────────────────────────────────
const parseFixedWeight = (body) => {
    const fw = {}
    if (body.minWeight !== undefined && body.minWeight !== "")
        fw.minWeight = Number(body.minWeight)
    if (body.maxWeight !== undefined && body.maxWeight !== "")
        fw.maxWeight = Number(body.maxWeight)
    if (body.pieces !== undefined && body.pieces !== "")
        fw.pieces = Number(body.pieces)
    return Object.keys(fw).length > 0 ? fw : undefined
}

// ✅ ADMIN REGISTER (use once manually or restrict later)
adminRouter.post('/signup', async (req,res)=>{
    try {
        const {name,email,password} = req.body

        const adminExists = await Admin.findOne({email})
        if(adminExists){
            return res.status(400).json({message:"Admin already exists"})
        }

        const hash = await bcrypt.hash(password,12)

        const admin = new Admin({
            name,
            email,
            password:hash
        })

        const savedAdmin = await admin.save()

        const adminToken = jwt.sign(
            {id:savedAdmin._id, role:"admin"},
            process.env.Jwt_Admin_Secret,
            {expiresIn:"7d"}
        )

        res.status(201).json({
            message:"Admin created",
            adminToken
        })

    } catch (err) {
        res.status(500).json({message:err.message})
    }
})


// ✅ ADMIN LOGIN
adminRouter.post('/login', async (req,res)=>{
    try {
        const {email,password} = req.body

        const admin = await Admin.findOne({email})
        if(!admin){
            return res.status(400).json({message:"Admin not found"})
        }

        const match = await bcrypt.compare(password, admin.password)
        if(!match){
            return res.status(400).json({message:"Invalid password"})
        }
        
        admin.lastLogin = new Date()
        await admin.save()

        const token = jwt.sign(
            {id:admin._id, role:"admin"},
            process.env.Jwt_Admin_Secret,
            {expiresIn:"7d"}
        )

        res.status(200).json({
            message:"Admin login successful",
            token
        })

    } catch (err) {
        res.status(500).json({message:err.message})
    }
})


adminRouter.post("/save-fcm-token", verifyAdmin, async (req, res) => {
  try {
    const { fcmToken } = req.body;
    await Admin.findByIdAndUpdate(req.admin._id, { fcmToken });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// ✅ CURRENT ORDERS (NOT DELIVERED / CANCELLED)
adminRouter.get("/orders/current", verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find({
      status: { $nin: ["delivered", "cancelled"] }
    })
      .populate("userId", "name phoneNumber")
      .populate("vendorId", "name shopName phoneNumber shopAddress")
      .populate("items.productId", "name")
      .populate("deliveryAgent", "name phoneNumber vehicle profileImage status")   // ✅ NEW
      .sort({ createdAt: -1 });

    res.status(200).json({ orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ ALL ORDERS HISTORY (DELIVERED + CANCELLED)
adminRouter.get("/orders/history", verifyAdmin, async (req, res) => {

  try {

    const orders = await Order.find({
      status: { $in: ["delivered", "cancelled"] }
    })
      .populate("userId", "name")
      .populate("vendorId", "name shopName")
      .populate("items.productId", "name")
      .populate("deliveryAgent", "name phoneNumber vehicle profileImage status") 
      .sort({ createdAt: -1 });

    res.status(200).json({
      orders
    });

  } catch (err) {

    res.status(500).json({
      message: err.message
    });

  }

});

adminRouter.get("/revenue", verifyAdmin, async (req, res) => {
    try {
      const orders = await Order.find({ status: "delivered" })
        .populate("userId", "_id")
        .populate("vendorId", "_id")
        .populate("items.productId", "name category") 
        .populate("deliveryAgent", "name phoneNumber") 
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        orders,
      });

    } catch (err) {
      console.log("Revenue error:", err.message);
      res.status(500).json({ message: "Server error" });
    }
  });

adminRouter.get("/vendor-settlements", verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find({
      status: "delivered"
    })
      .populate("vendorId", "name shopName")
      .populate("items.productId", "name")
      .sort({ createdAt: -1 });

    const result = {};

    orders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString();
      const vendorId = order.vendorId._id.toString();

      if (!result[date]) result[date] = {};

      if (!result[date][vendorId]) {
        result[date][vendorId] = {
          vendor: order.vendorId,
          totalVendorAmount: 0,
          totalCommission: 0,
          totalOrders: 0,
          settlementStatus: order.settlementStatus,
          orders: [],
        };
      }

      const itemsTotal = order.itemsTotal || 0;

      const commission = Math.round(itemsTotal * 0.08); // 8% commission
      const vendorAmount = Math.round(itemsTotal - commission); // Vendor gets 92%

      result[date][vendorId].orders.push({
        ...order._doc,
        commission,
        vendorAmount,
      });

      result[date][vendorId].totalVendorAmount += vendorAmount;
      result[date][vendorId].totalCommission += commission;
      result[date][vendorId].totalOrders += 1;
    });

    res.json({ success: true, data: result });

  } catch (err) {
    console.log("Settlement error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

adminRouter.post("/mark-settlement-paid", verifyAdmin, async (req, res) => {
  try {
    const { vendorId, date } = req.body;

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    await Order.updateMany(
      {
        vendorId,
        status: "delivered",
        createdAt: { $gte: start, $lte: end }
      },
      {
        settlementStatus: "paid"
      }
    );

    res.json({ success: true, message: "Settlement updated" });

  } catch (err) {
    console.log("Update settlement error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// ─── AGENT SETTLEMENTS — date-wise → agent-wise ──────────────
adminRouter.get("/agent-settlements", verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find({
      status: "delivered",
      deliveryType: "agent",
      deliveryAgent: { $ne: null }
    })
      .populate("deliveryAgent", "name phoneNumber vehicle profileImage")
      .sort({ createdAt: -1 });

    const result = {};

    orders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
      });
      const agentId = order.deliveryAgent._id.toString();

      const itemsTotal = order.itemsTotal || 0;
      const deliveryCharges = order.deliveryCharges || 0;
      const agentCommission = Math.round(itemsTotal * 0.04);
      const agentEarning = agentCommission + deliveryCharges;
      const owedToAdmin = Math.round((order.totalAmount || 0) - agentEarning);
      const orderStatus = order.agentSettlementStatus || "pending";

      if (!result[date]) result[date] = {};

      if (!result[date][agentId]) {
        result[date][agentId] = {
          agent: order.deliveryAgent,
          totalOrders: 0,
          totalAgentEarning: 0,
          totalOwedToAdmin: 0,
          settlementStatus: "paid",   // flips to pending below if any order is pending
          orders: []
        };
      }

      const group = result[date][agentId];

      group.orders.push({
        _id: order._id,
        itemsTotal,
        deliveryCharges,
        packagingCharge: order.packagingCharge,
        totalAmount: order.totalAmount,
        agentCommission,
        agentEarning,
        owedToAdmin,
        agentSettlementStatus: orderStatus,
        deliveredAt: order.deliveredAt
      });

      group.totalOrders += 1;
      group.totalAgentEarning += agentEarning;
      group.totalOwedToAdmin += owedToAdmin;

      if (orderStatus === "pending") group.settlementStatus = "pending";
    });

    res.json({ success: true, data: result });
  } catch (err) {
    console.log("Agent settlement error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// ─── MARK AGENT SETTLEMENT PAID (for one agent, one day) ─────
adminRouter.post("/mark-agent-settlement-paid", verifyAdmin, async (req, res) => {
  try {
    const { agentId, date } = req.body;

    if (!agentId || !date) {
      return res.status(400).json({ message: "agentId and date are required" });
    }

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    await Order.updateMany(
      {
        deliveryAgent: agentId,
        deliveryType: "agent",
        status: "delivered",
        createdAt: { $gte: start, $lte: end }
      },
      { agentSettlementStatus: "paid" }
    );

    res.json({ success: true, message: "Agent settlement marked as paid" });
  } catch (err) {
    console.log("Agent settlement update error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// ─── MY EARNINGS ─────────────────────────────────────────────
adminRouter.get("/my-earnings", verifyAdmin, async (req, res) => {
  try {
    const orders = await Order.find({ status: "delivered" })
      .populate("vendorId", "shopName")
      .populate("deliveryAgent", "name phoneNumber")
      .populate("items.productId", "name")
      .sort({ createdAt: -1 });

    const result = {};

    orders.forEach((order) => {
      const rawDate = new Date(order.createdAt).toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
      });

      const [year, month, day] = rawDate.split("-");
      const displayDate = `${month}-${day}-${year}`;
      const vendorId = order.vendorId._id.toString();

      const itemsTotal = order.itemsTotal || 0;
      const delivery    = order.deliveryCharges || 0;
      const packaging   = order.packagingCharge || 0;

      const isAgentDelivery = order.deliveryType === "agent";

      // full commission is always 8% of items; agent keeps half of it if they delivered
      const fullCommission   = Math.ceil(itemsTotal * 0.08);
      const agentCommission  = isAgentDelivery ? Math.ceil(itemsTotal * 0.04) : 0;
      const yourCommission   = fullCommission - agentCommission;

      // delivery charges go entirely to whoever delivered
      const yourDeliveryShare  = isAgentDelivery ? 0 : delivery;
      const agentDeliveryShare = isAgentDelivery ? delivery : 0;

      // packaging always stays with you
      const yourEarning = yourCommission + yourDeliveryShare + packaging;

      if (!result[rawDate]) {
        result[rawDate] = {
          displayDate,
          totalOrders: 0,
          totalItemsTotal: 0,
          totalCommission: 0,          // full 8% (reference only)
          totalYourCommission: 0,
          totalAgentCommission: 0,
          totalDelivery: 0,            // gross delivery charges collected
          totalYourDelivery: 0,
          totalAgentDelivery: 0,
          totalPackaging: 0,
          totalYourEarning: 0,         // ✅ what you actually take home
          totalRevenue: 0,             // gross order value (unchanged meaning)
          vendors: {}
        };
      }

      if (!result[rawDate].vendors[vendorId]) {
        result[rawDate].vendors[vendorId] = {
          vendor: order.vendorId,
          totalOrders: 0,
          totalItemsTotal: 0,
          totalCommission: 0,
          totalYourCommission: 0,
          totalAgentCommission: 0,
          totalDelivery: 0,
          totalPackaging: 0,
          totalYourEarning: 0,
          orders: []
        };
      }

      result[rawDate].vendors[vendorId].orders.push({
        _id: order._id,
        items: order.items,
        itemsTotal,
        delivery,
        packaging,
        commission: fullCommission,
        yourCommission,
        agentCommission,
        deliveryType: order.deliveryType,
        deliveryAgent: order.deliveryAgent
          ? { name: order.deliveryAgent.name, phoneNumber: order.deliveryAgent.phoneNumber }
          : null,
        yourEarning,
        status: order.status,
        createdAt: order.createdAt,
        deliveryAddress: order.deliveryAddress
      });

      const vd = result[rawDate].vendors[vendorId];
      vd.totalOrders += 1;
      vd.totalItemsTotal += itemsTotal;
      vd.totalCommission += fullCommission;
      vd.totalYourCommission += yourCommission;
      vd.totalAgentCommission += agentCommission;
      vd.totalDelivery += delivery;
      vd.totalPackaging += packaging;
      vd.totalYourEarning += yourEarning;

      const d = result[rawDate];
      d.totalOrders += 1;
      d.totalItemsTotal += itemsTotal;
      d.totalCommission += fullCommission;
      d.totalYourCommission += yourCommission;
      d.totalAgentCommission += agentCommission;
      d.totalDelivery += delivery;
      d.totalYourDelivery += yourDeliveryShare;
      d.totalAgentDelivery += agentDeliveryShare;
      d.totalPackaging += packaging;
      d.totalYourEarning += yourEarning;
    });

    Object.keys(result).forEach((date) => {
      const d = result[date];
      d.totalRevenue = Number(
        (d.totalItemsTotal + d.totalDelivery + d.totalPackaging).toFixed(2)
      );
    });

    res.json({ success: true, data: result });

  } catch (err) {
    console.log("My earnings error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

adminRouter.get("/vendors/pending", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.query;

    const query = status ? { status } : {};

    const vendors = await Vendor.find(query)
      .populate("itemMenu")
      .sort({ createdAt: -1 });

    res.json({ success: true, data: vendors });

  } catch (err) {
    console.log(err.message);
    res.status(500).json({ message: "Error fetching vendors" });
  }
});

// ✅ ADMIN ADD VENDOR (DIRECT APPROVAL)
adminRouter.post("/vendor/add",verifyAdmin,upload.single("shopImage"),async (req, res) => {
    try {
      const {
        name,
        shopName,
        email,
        password,
        phoneNumber,
        description,

        shopStreet,
        shopArea,
        shopCity,
        shopPincode,

        homeStreet,
        homeArea,
        homeCity,
        homePincode
      } = req.body;

      // 🔴 Check existing vendor
      const existing = await Vendor.findOne({ email });
      if (existing) {
        return res.status(400).json({ message: "Vendor already exists" });
      }

      // 🔐 Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // 🏪 Create vendor
      const vendor = new Vendor({
        name,
        shopName,
        email,
        password: hashedPassword,
        phoneNumber,
        description,

        shopImage: req.file?.path || "",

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
        },

        // ✅ KEY PART
        status: "approved",
        isVerified: true,
        approvedBy: req.admin._id
      });

      await vendor.save();

      res.status(201).json({
        success: true,
        message: "Vendor added & approved successfully",
        data: vendor
      });

    } catch (err) {
      console.log(err.message);
      res.status(500).json({ message: "Failed to add vendor" });
    }
  }
);

// GET RECENT USERS (10 at a time)
adminRouter.get("/users", verifyAdmin, async (req, res) => {
  try {
    const page = Number(req.query.page) || 1
    const limit = 10
    const skip = (page - 1) * limit

    const users = await User.find()
      .sort({ createdAt: -1 }) // latest first
      .skip(skip)
      .limit(limit)

    const total = await User.countDocuments()

    res.json({
      success: true,
      data: users,
      hasMore: skip + users.length < total
    })

  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: "Failed to fetch users" })
  }
})

adminRouter.get("/user/search", verifyAdmin, async (req, res) => {
  try {
    const { email } = req.query

    const user = await User.findOne({ email })

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    res.json({ success: true, data: user })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// ─── ADD THIS ROUTE to adminRoutes.js ────────────────────────
// Place it near the other /user routes

adminRouter.get("/customer-stats", verifyAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments()

    // Include ALL non-cancelled orders so we capture every customer who tried
    const orderStats = await Order.aggregate([
      {
        $match: {
          status: { $nin: ["cancelled"] }  // ← include everything except cancelled
        }
      },
      {
        $group: {
          _id: "$userId",
          totalOrders: { $sum: 1 },
          totalSpent:  { $sum: { $ifNull: ["$totalAmount", 0] } },  // guard against null
          firstOrder:  { $min: "$createdAt" },
          lastOrder:   { $max: "$createdAt" },
        }
      },
      {
        $lookup: {
          from: "users-datas",
          localField: "_id",
          foreignField: "_id",
          as: "user"
        }
      },
      {
        $unwind: {
          path: "$user",
          preserveNullAndEmptyArrays: false  // drop orders with no matching user
        }
      },
      {
        $project: {
          _id: 0,
          userId:      "$_id",
          name:        "$user.name",
          email:       "$user.email",
          phoneNumber: "$user.phoneNumber",
          isBlocked:   "$user.isBlocked",
          totalOrders: 1,
          totalSpent:  1,
          firstOrder:  1,
          lastOrder:   1,
        }
      },
      { $sort: { totalOrders: -1 } }
    ])

    const usersWhoOrdered   = orderStats.length
    const usersNeverOrdered = Math.max(0, totalUsers - usersWhoOrdered)
    const repeatCustomers   = orderStats.filter(u => u.totalOrders > 1).length
    const oneTimeCustomers  = orderStats.filter(u => u.totalOrders === 1).length

    const top10ByOrders  = orderStats.slice(0, 10)
    const top10ByRevenue = [...orderStats]
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10)

    const totalRevenue = orderStats.reduce((s, u) => s + (u.totalSpent || 0), 0)
    const avgOrdersPerCustomer = usersWhoOrdered
      ? +(orderStats.reduce((s, u) => s + u.totalOrders, 0) / usersWhoOrdered).toFixed(1)
      : 0

    res.json({
      success: true,
      data: {
        totalUsers,
        usersWhoOrdered,
        usersNeverOrdered,
        repeatCustomers,
        oneTimeCustomers,
        avgOrdersPerCustomer,
        totalRevenue: Math.round(totalRevenue),
        top10ByOrders,
        top10ByRevenue,
      }
    })

  } catch (err) {
    console.log("Customer stats error:", err.message)
    res.status(500).json({ message: "Failed to fetch customer stats" })
  }
})

// ── GET AVAILABLE (IDLE) AGENTS ─────────────────────────────
adminRouter.get("/available-agents", verifyAdmin, async (req, res) => {
    try {
        const agents = await DeliveryAgent.find({
            isActive: true,
            verificationStatus: 'verified',
            status: 'idle'
        }).select("name phoneNumber vehicle rating profileImage")

        res.json({ success: true, agents })
    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ─── ADMIN: LIST ALL PRODUCTS (with vendor info, filters) ─────
adminRouter.get("/products", verifyAdmin, async (req, res) => {
  try {
    const { search, category, vendorId, stock } = req.query

    const query = {}
    if (search) query.name = { $regex: search, $options: "i" }
    if (category && category !== "all") query.category = category
    if (vendorId && vendorId !== "all") query.vendorId = vendorId
    if (stock === "in") query.isAvailable = true
    if (stock === "out") query.isAvailable = false

    const products = await Product.find(query)
      .populate("vendorId", "shopName name status isActive")
      .sort({ updatedAt: -1 })

    res.json({ success: true, data: products })
  } catch (err) {
    console.log("Admin products list error:", err.message)
    res.status(500).json({ message: "Failed to fetch products" })
  }
})

// ── ASSIGN ORDER TO AGENT, OR ADMIN SELF-DELIVERS ───────────
adminRouter.patch("/order/:id/assign", verifyAdmin, async (req, res) => {
    try {
        const { agentId, selfDeliver } = req.body

        const order = await Order.findById(req.params.id)
            .populate("userId", "name")
            .populate("vendorId", "shopName shopAddress phoneNumber")
            .populate("items.productId", "name")

        if (!order) return res.status(404).json({ message: "Order not found" })

        if (order.status !== "placed") {
            return res.status(400).json({ message: "Order is no longer awaiting delivery assignment" })
        }

        const io = req.app.get("io")

        // release any currently-offered (not yet accepted) agent before overriding
        if (order.deliveryAgent && !order.agentAcceptedAt) {
            await DeliveryAgent.findByIdAndUpdate(order.deliveryAgent, {
                status: "idle",
                currentOrder: null
            })
            order.deliveryAgent = null
        }

        if (selfDeliver) {
            order.deliveryType = "admin"
            order.deliveryAgent = null
            order.status = "preparing"
            await order.save()

            io.to("admin").emit("orderUpdated", order)
            io.to(order.vendorId._id.toString()).emit("orderUpdated", order)

            return res.json({ success: true, message: "You are delivering this order", order })
        }

        if (!agentId) {
            return res.status(400).json({ message: "agentId is required unless selfDeliver is true" })
        }

        const agent = await DeliveryAgent.findById(agentId)
        if (!agent) return res.status(404).json({ message: "Agent not found" })

        if (agent.status !== 'idle' || !agent.isActive || agent.verificationStatus !== 'verified') {
            return res.status(400).json({ message: "Agent is not available right now" })
        }

        order.deliveryAgent = agent._id
        // status stays "placed" — waiting for the agent's response, just like auto-offer
        await order.save()

        agent.status = "assigned"
        agent.currentOrder = order._id
        await agent.save()

        io.to(agent._id.toString()).emit("orderAssigned", order)
        io.to("admin").emit("orderUpdated", order)
        io.to(order.vendorId._id.toString()).emit("orderUpdated", order)

        if (agent.fcmToken) {
            try {
                await sendPushNotification({
                    title: "📦 New Delivery Offer!",
                    body: `Pick up order from ${order.vendorId.shopName}`,
                    tokens: [agent.fcmToken]
                })
            } catch (pushErr) {
                console.log("Agent push notification failed:", pushErr.message)
            }
        }

        res.json({ success: true, message: "Offer sent to agent — waiting for their response", order })

    } catch (err) {
        console.error("ASSIGN ORDER ERROR:", err)
        res.status(500).json({ message: err.message })
    }
})

// ═══════════════════════════════════════════════════════════════
// ADD THESE THREE ROUTES to adminRoutes.js
// Place them near the other /order routes
// ═══════════════════════════════════════════════════════════════

// ─── 1. FIND ALTERNATIVE VENDORS for an order ─────────────────
// Returns vendors who are active + approved and carry ALL (or any)
// of the products in this order
adminRouter.get("/order/:id/alternative-vendors", verifyAdmin, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("items.productId", "name category")

    if (!order) return res.status(404).json({ message: "Order not found" })

    // Get product names from the order (we match by name, not ID, since
    // different vendors have their own product documents)
    const productNames = order.items
      .map(i => i.productId?.name)
      .filter(Boolean)

    if (productNames.length === 0) {
      return res.json({ success: true, vendors: [] })
    }

    // Find approved, active vendors who have at least one matching product
    const vendors = await Vendor.find({
      status: "approved",
      isActive: true,
      _id: { $ne: order.vendorId }   // exclude current vendor
    }).populate({
      path: "itemMenu",
      match: {
        name: { $in: productNames.map(n => new RegExp(`^${n}$`, "i")) },
        isAvailable: true
      },
      select: "name price weightType unit fixedWeight"
    })

    // Only return vendors who actually have at least one matching product
    const relevant = vendors
      .filter(v => v.itemMenu && v.itemMenu.length > 0)
      .map(v => ({
        _id:       v._id,
        shopName:  v.shopName,
        name:      v.name,
        shopImage: v.shopImage,
        phoneNumber: v.phoneNumber,
        shopAddress: v.shopAddress,
        rating:    v.rating,
        matchingProducts: v.itemMenu   // these are the products that matched
      }))

    res.json({ success: true, vendors: relevant })

  } catch (err) {
    console.log("Alternative vendors error:", err.message)
    res.status(500).json({ message: "Failed to find alternative vendors" })
  }
})

// ─── 2. REASSIGN ORDER to a different vendor ──────────────────
// Swaps vendorId, remaps items to the new vendor's products,
// and recalculates totals
adminRouter.patch("/order/:id/reassign-vendor", verifyAdmin, async (req, res) => {
  try {
    const { newVendorId, itemMappings } = req.body
    // itemMappings: [{ oldProductId, newProductId, newPrice }]
    // The admin picks which new product maps to each old item

    if (!newVendorId || !itemMappings || itemMappings.length === 0) {
      return res.status(400).json({ message: "newVendorId and itemMappings are required" })
    }

    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ message: "Order not found" })

    if (!["placed", "preparing"].includes(order.status)) {
      return res.status(400).json({ message: "Can only reassign placed or preparing orders" })
    }

    const newVendor = await Vendor.findById(newVendorId)
    if (!newVendor || newVendor.status !== "approved" || !newVendor.isActive) {
      return res.status(400).json({ message: "Vendor is not available" })
    }

    // Remap items
    const mappingById = {}
    itemMappings.forEach(m => { mappingById[m.oldProductId] = m })

    const newItems = []
    for (const item of order.items) {
      const oldId = item.productId.toString()
      const mapping = mappingById[oldId]

      if (mapping) {
        // Verify the new product actually belongs to the new vendor
        const newProduct = await Product.findOne({
          _id: mapping.newProductId,
          vendorId: newVendorId,
          isAvailable: true
        })
        if (!newProduct) {
          return res.status(400).json({
            message: `Product mapping invalid for item ${oldId}`
          })
        }
        newItems.push({
          ...item.toObject(),
          productId: newProduct._id,
          price: newProduct.price,
          weightType: newProduct.weightType,
          fixedWeight: newProduct.fixedWeight
        })
      } else {
        // No mapping provided — keep original item (will be from old vendor)
        // This shouldn't happen in normal flow but handle gracefully
        newItems.push(item.toObject())
      }
    }

    // Recalculate totals
    const itemsTotal = newItems.reduce((sum, i) => sum + (i.price * i.quantity), 0)
    const totalAmount = itemsTotal + (order.packagingCharge || 0) + (order.deliveryCharges || 0)

    // Notify old vendor via socket (order leaving their queue)
    const io = req.app.get("io")
    io.to(order.vendorId.toString()).emit("orderUpdated", { ...order.toObject(), status: "cancelled" })

    order.vendorId  = newVendorId
    order.items     = newItems
    order.itemsTotal = Math.round(itemsTotal)
    order.totalAmount = Math.round(totalAmount)
    order.status    = "placed"   // reset to placed for new vendor

    await order.save()

    // Notify new vendor
    io.to(newVendorId.toString()).emit("newOrder", order)
    io.to("admin").emit("orderUpdated", order)

    // Send push to new vendor if they have FCM token
    if (newVendor.fcmToken) {
      try {
        await sendPushNotification({
          title: "📦 New Order Transferred to You!",
          body: `Order #${order._id.toString().slice(-6).toUpperCase()} has been assigned to your shop`,
          tokens: [newVendor.fcmToken]
        })
      } catch (pushErr) {
        console.log("Push to new vendor failed:", pushErr.message)
      }
    }

    res.json({ success: true, message: "Order reassigned successfully", order })

  } catch (err) {
    console.log("Reassign vendor error:", err.message)
    res.status(500).json({ message: "Failed to reassign order" })
  }
})

// ─── 3. REMOVE ITEMS from an order ────────────────────────────
// Removes specific items, recalculates totals
// If all items removed, cancels the order
adminRouter.patch("/order/:id/remove-items", verifyAdmin, async (req, res) => {
  try {
    const { removeProductIds, adminNote } = req.body
    // removeProductIds: array of productId strings to remove

    if (!removeProductIds || removeProductIds.length === 0) {
      return res.status(400).json({ message: "removeProductIds is required" })
    }

    const order = await Order.findById(req.params.id)
      .populate("items.productId", "name")

    if (!order) return res.status(404).json({ message: "Order not found" })

    if (!["placed", "preparing"].includes(order.status)) {
      return res.status(400).json({ message: "Can only modify placed or preparing orders" })
    }

    const removeSet = new Set(removeProductIds.map(String))

    const remainingItems = order.items.filter(
      item => !removeSet.has(item.productId._id?.toString() || item.productId.toString())
    )

    if (remainingItems.length === 0) {
      // All items removed — cancel the order
      order.status = "cancelled"
      await order.save()

      const io = req.app.get("io")
      io.to("admin").emit("orderUpdated", order)
      io.to(order.vendorId.toString()).emit("orderUpdated", order)

      return res.json({
        success: true,
        cancelled: true,
        message: "All items removed — order cancelled",
        order
      })
    }

    // Recalculate totals with remaining items
    const itemsTotal  = remainingItems.reduce((sum, i) => sum + (i.price * i.quantity), 0)
    const totalAmount = itemsTotal + (order.packagingCharge || 0) + (order.deliveryCharges || 0)

    order.items      = remainingItems
    order.itemsTotal = Math.round(itemsTotal)
    order.totalAmount = Math.round(totalAmount)

    await order.save()

    const io = req.app.get("io")
    io.to("admin").emit("orderUpdated", order)
    io.to(order.vendorId.toString()).emit("orderUpdated", order)

    res.json({
      success: true,
      cancelled: false,
      removedCount: removeProductIds.length,
      remainingCount: remainingItems.length,
      newTotal: order.totalAmount,
      message: "Items removed and order updated",
      order
    })

  } catch (err) {
    console.log("Remove items error:", err.message)
    res.status(500).json({ message: "Failed to remove items" })
  }
})

adminRouter.get("/order/:id", verifyAdmin, async (req, res) => {
  try {

    const order = await Order.findById(req.params.id)
      .populate("items.productId")   // ✅ FIXED
      .populate("vendorId")          // ✅ FIXED

    if (!order) {
      return res.status(404).json({ message: "Order not found" })
    }

    res.json({ success: true, data: order })

  } catch (err) {
    console.error("ORDER ERROR:", err) // 🔥 MUST HAVE
    res.status(500).json({ message: "Failed to fetch order" })
  }
})
adminRouter.put("/user/:id", verifyAdmin, async (req, res) => {
  try {

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    )

    res.json({ success: true, data: updated })

  } catch (err) {
    res.status(500).json({ message: "Update failed" })
  }
})
adminRouter.patch("/user/block/:id", verifyAdmin, async (req, res) => {
  try {

    const { reason } = req.body

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        isBlocked: true,
        blockedReason: reason || "Violation"
      },
      { new: true }
    )

    res.json({ success: true, data: user })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})
adminRouter.patch("/user/unblock/:id", verifyAdmin, async (req, res) => {
  try {

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        isBlocked: false,
        blockedReason: ""
      },
      { new: true }
    )

    res.json({ success: true, data: user })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})
// USER ORDER HISTORY
adminRouter.get("/user/:id/orders", verifyAdmin, async (req, res) => {
  try {

    const orders = await Order.find({ userId: req.params.id })
      .populate("items.productId", "name price")
      .populate("vendorId", "shopName")
      .sort({ createdAt: -1 })

    res.json({ success: true, data: orders })

  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: "Failed to fetch orders" })
  }
})

// ✅ UPDATE VENDOR — handles FormData with nested JSON + boolean strings
adminRouter.put("/vendor/:id", verifyAdmin, upload.single("shopImage"), async (req, res) => {
  try {
    const vendorId = req.params.id;

    // Pull existing vendor so we can merge safely
    const existing = await Vendor.findById(vendorId);
    if (!existing) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    const body = req.body;

    // ── FLAT STRING → BOOLEAN helper ─────────────────────────
    const toBool = (val, fallback) => {
      if (val === undefined || val === null || val === "") return fallback;
      if (typeof val === "boolean") return val;
      return val === "true" || val === "1" || val === true;
    };

    // ── PARSE NESTED JSON STRINGS ─────────────────────────────
    let shopAddress  = existing.shopAddress?.toObject?.() ?? existing.shopAddress  ?? {};
    let homeAddress  = existing.homeAddress?.toObject?.() ?? existing.homeAddress  ?? {};
    let timings      = existing.timings?.toObject?.()     ?? existing.timings      ?? {};

    if (body.shopAddress) {
      try { shopAddress = { ...shopAddress, ...JSON.parse(body.shopAddress) }; }
      catch { /* malformed JSON — keep existing */ }
    }
    if (body.homeAddress) {
      try { homeAddress = { ...homeAddress, ...JSON.parse(body.homeAddress) }; }
      catch { /* malformed JSON — keep existing */ }
    }
    if (body.timings) {
      try { timings = { ...timings, ...JSON.parse(body.timings) }; }
      catch { /* malformed JSON — keep existing */ }
    }

    // ── BUILD UPDATE OBJECT (only touch fields that were sent) ─
    const updateData = {};

    const flatStringFields = ["name", "shopName", "email", "phoneNumber", "description", "gstin", "fssai", "status", "returnPolicy"];
    flatStringFields.forEach(key => {
      if (body[key] !== undefined && body[key] !== null) {
        updateData[key] = body[key];
      }
    });

    // Booleans — FormData sends them as "true"/"false" strings
    if (body.isActive    !== undefined) updateData.isActive    = toBool(body.isActive,    existing.isActive);
    if (body.isVerified  !== undefined) updateData.isVerified  = toBool(body.isVerified,  existing.isVerified);
    if (body.returnPolicy !== undefined) updateData.returnPolicy = toBool(body.returnPolicy, existing.returnPolicy);

    // Nested objects
    updateData.shopAddress = shopAddress;
    updateData.homeAddress = homeAddress;
    updateData.timings     = timings;

    // Admin reference
    updateData.approvedBy = req.admin._id;

    // New shop image if uploaded
    if (req.file?.path) {
      updateData.shopImage = req.file.path;
    }

    const updated = await Vendor.findByIdAndUpdate(
      vendorId,
      { $set: updateData },   // $set ensures untouched fields are NOT wiped
      { new: true }
    );

    res.json({ success: true, data: updated });

  } catch (err) {
    console.log("Vendor update error:", err.message);
    res.status(500).json({ message: "Update failed" });
  }
});


// ─── ADMIN ADD PRODUCT TO VENDOR ─────────────────────────────
adminRouter.post("/vendor/:id/product", verifyAdmin, upload.single("image"), async (req, res) => {
    try {
        const vendorId = req.params.id

        const vendor = await Vendor.findById(vendorId)
        if (!vendor) return res.status(404).json({ message: "Vendor not found" })

        const {
            name, price, description, category,
            preparationTime, weightType, unit, pricingMode   // ✅ pricingMode added
        } = req.body

        const type = weightType === 'fixed' ? 'fixed' : 'variable'
        const mode = pricingMode === 'manual' ? 'manual' : 'market'   // ✅ default to market, but read it properly

        if (type === 'variable' && !unit) {
            return res.status(400).json({ message: "Unit is required for variable weight products" })
        }

        const normalizedCategory = category?.toLowerCase() || 'general'
        const market = await MarketPrice.findOne({ item: normalizedCategory })
        const currentMarketPrice = market?.todayPrice || 0

        let finalPrice, basePriceValue

        if (mode === 'market') {
            // price field here = margin/base over market price; default to 0 if not sent
            basePriceValue = Number(price) || 0
            finalPrice = calculatePrice(
                { basePrice: basePriceValue, lastMarketPrice: currentMarketPrice, pricingMode: 'market' },
                currentMarketPrice
            )
        } else {
            // manual mode requires an actual price
            if (price === undefined || price === "") {
                return res.status(400).json({ message: "Price is required for manual pricing" })
            }
            finalPrice = Number(price)
            basePriceValue = finalPrice
        }

        const productData = {
            vendorId,
            name,
            price: finalPrice,
            basePrice: basePriceValue,
            lastMarketPrice: currentMarketPrice,
            pricingMode: mode,                     // ✅ uses actual selected mode, not hardcoded
            description,
            category: normalizedCategory,
            preparationTime: Number(preparationTime) || 0,
            image: req.file?.path || "",
            isAvailable: true,
            weightType: type
        }

        if (type === 'variable') {
            productData.unit = unit
        } else {
            const fw = parseFixedWeight(req.body)
            if (!fw) {
                return res.status(400).json({
                    message: "Fixed products need at least one of: minWeight, maxWeight, pieces"
                })
            }
            productData.fixedWeight = fw
        }

        const product = new Product(productData)
        const saved = await product.save()

        vendor.itemMenu.push(saved._id)
        await vendor.save()

        invalidateCache()

        res.status(201).json({ success: true, data: saved })

    } catch (err) {
        console.log(err.message)
        res.status(500).json({ message: "Add product failed" })
    }
})
 
// ─── ADMIN UPDATE PRODUCT ────────────────────────────────────
adminRouter.put("/product/:id", verifyAdmin, upload.single("image"), async (req, res) => {
  try {
    const productId = req.params.id;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const body = req.body;
    console.log("BODY:", req.body);

    const toBool = (val, fallback) => {
      if (val === undefined || val === null || val === "") return fallback;
      if (typeof val === "boolean") return val;
      return val === "true" || val === "1";
    };

    if (body.name !== undefined) product.name = body.name;

    if (body.category !== undefined) {
      product.category = body.category.toLowerCase();
    }

    if (body.description !== undefined) {
      product.description = body.description;
    }

    if (body.preparationTime !== undefined) {
      product.preparationTime = Number(body.preparationTime) || 0;
    }

    if (body.isAvailable !== undefined) {
      product.isAvailable = toBool(body.isAvailable, product.isAvailable);
    }

    // ── PRICING MODE + PRICE ──────────────────────────────
    const previousMode = product.pricingMode;

    if (body.pricingMode && ["market", "manual"].includes(body.pricingMode)) {
      product.pricingMode = body.pricingMode;
    }

    const newMode = product.pricingMode;

    if (newMode === "market") {
      if (previousMode !== "market") {
        product.basePrice = product.price;
        product.lastMarketPrice = null;
      }

      const market = await MarketPrice.findOne({ item: product.category });
      const currentMarketPrice = market?.todayPrice || 0;

      const calculated = calculatePrice(product, currentMarketPrice);

      if (!Number.isFinite(calculated)) {
        return res.status(400).json({ message: "Price calculation failed" });
      }

      product.price = calculated;
      product.lastMarketPrice = currentMarketPrice;
    }

    if (newMode === "manual") {
      if (body.price !== undefined && body.price !== "") {
        const manualPrice = Number(body.price);

        if (!Number.isFinite(manualPrice) || manualPrice <= 0) {
          return res.status(400).json({ message: "Invalid manual price" });
        }

        product.price = manualPrice;
        product.basePrice = manualPrice;
      }
      // else: no price sent → keep existing price (freeze)
    }

    if (!product.basePrice) {
      product.basePrice = product.price;
    }

    // ── WEIGHT HANDLING ──────────────────────────────────
    const newType = body.weightType || product.weightType;

    if (newType === "variable") {
      product.weightType = "variable";
      if (body.unit) product.unit = body.unit;
      product.fixedWeight = undefined;
    } else if (newType === "fixed") {
      product.weightType = "fixed";
      product.unit = undefined;

      const fw = parseFixedWeight(body);
      if (fw) {
        product.fixedWeight = {
          ...(product.fixedWeight?.toObject?.() ?? product.fixedWeight ?? {}),
          ...fw,
        };
      }
    }

    if (req.file?.path) {
      product.image = req.file.path;
    }

    const updated = await product.save();

    invalidateCache();

    res.json({ success: true, data: updated });

  } catch (err) {
    console.log("Product update error:", err.message);
    res.status(500).json({ message: "Product update failed" });
  }
});
// DELETE PRODUCT FROM VENDOR
adminRouter.delete("/vendor/:vendorId/product/:productId", verifyAdmin, async (req, res) => {
  try {
    const { vendorId, productId } = req.params

    const deleted = await Product.findByIdAndDelete(productId)

    if (!deleted) {
        return res.status(404).json({ message: "Product not found" })
    }

    await Vendor.findByIdAndUpdate(vendorId, {
      $pull: { itemMenu: productId }
    })
    invalidateCache()  
    res.json({ success: true, message: "Product deleted" })

  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: "Delete failed" })
  }
})


adminRouter.patch("/order/:id", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const io = req.app.get("io")

    if (status === "cancelled" && order.deliveryAgent) {
        await DeliveryAgent.findByIdAndUpdate(order.deliveryAgent, {
            status: "idle",
            currentOrder: null
        })
    }

    order.status = status;
    await order.save();

    io.to("admin").emit("orderUpdated", order)
    if (order.vendorId) io.to(order.vendorId.toString()).emit("orderUpdated", order)

    res.json({ message: "Order status updated", order });

    try {
        if (status === "cancelled") {
            await sweepUnofferedOrders(io)
        }
    } catch (postErr) {
        console.log("Post-status-update sweep error:", postErr.message)
    }

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


module.exports = adminRouter