require('dotenv').config()
const express = require('express')
const adminRouter = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const Admin = require('../models/Admin')
const Vendor = require('../models/Vendor.js')



adminRouter.get("/vendors/pending", async(req,res)=>{

    const vendors = await Vendor.find({status:"pending"})

    res.json(vendors)
    })


adminRouter.patch("/vendor/:id/approve", async(req,res)=>{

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