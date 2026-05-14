const mongoose = require("mongoose")

const adminSchema = new mongoose.Schema({

    name:{
        type:String,
        required:true
    },

    email:{
        type:String,
        required:true,
        unique:true
    },

    password:{
        type:String,
        required:true
    },

    role:{
        type:String,
        default:"admin"
    },

    isActive:{
        type:Boolean,
        default:true
    },
    fcmToken: { type: String, default: "" },

    lastLogin:{
        type:Date
    },

    permissions:{
        approveVendor:{type:Boolean, default:true},
        removeVendor:{type:Boolean, default:true},
        manageProducts:{type:Boolean, default:true},

        // 🔥 NEW (IMPORTANT)
        viewAllOrders:{type:Boolean, default:true},
        manageEarnings:{type:Boolean, default:true},
        blockUsers:{type:Boolean, default:true}
    }

},{timestamps:true})

module.exports = mongoose.model("Admin",adminSchema)