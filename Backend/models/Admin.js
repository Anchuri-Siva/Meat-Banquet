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

    permissions:{
        approveVendor:{type:Boolean, default:true},
        removeVendor:{type:Boolean, default:true},
        manageProducts:{type:Boolean, default:true}
    }

},{timestamps:true})

module.exports = mongoose.model("Admin",adminSchema)