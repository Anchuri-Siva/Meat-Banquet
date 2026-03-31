require('dotenv').config()
const express = require('express')
const adminRouter = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Admin = require('../models/Admin')
const Vendor = require('../models/Vendor.js')
const Order = require('../models/Order')
const {verifyAdmin} = require('../middleware/authmiddleware')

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


// ✅ CURRENT ORDERS (NOT DELIVERED / CANCELLED)
adminRouter.get("/orders/current", verifyAdmin, async (req, res) => {
  try {

    const orders = await Order.find({
      status: { $nin: ["delivered", "cancelled"] }
    })
      .populate("userId", "name phoneNumber")
      .populate("vendorId", "name shopName phoneNumber shopAddress")
      .populate("items.productId", "name")
      .sort({ createdAt: -1 }); // 🔥 latest first

    res.status(200).json({
      orders
    });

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
        .populate("items.productId", "name")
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

adminRouter.get("/vendors/pending", verifyAdmin, async(req,res)=>{

    const vendors = await Vendor.find({status:"pending"})

    res.json(vendors)
    })


adminRouter.patch("/order/:id", verifyAdmin, async (req, res) => {
  try {

    const { status } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    order.status = status;

    await order.save();

    res.json({
      message: "Order status updated"
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


adminRouter.patch("/vendor/:id/approve", verifyAdmin, async(req,res)=>{

 try{

    const vendor = await Vendor.findById(req.params.id)

    vendor.status = "approved"
    vendor.isVerified = true
    vendor.approvedBy = null

    await vendor.save()

    res.json({
        message:"Vendor approved successfully"
    })

    }catch(err){

    res.status(500).json({error:err.message})

    }

})



module.exports = adminRouter