const mongoose = require('mongoose')

const schema = mongoose.Schema({

    name:{type:String, trim:true, required:true},
    shopName:{type:String, trim:true, required:true},
    email:{type:String, trim:true, required:true,lowercase:true},
    password:{type:String, trim:true, required:true},
    phoneNumber:{type:String, trim:true, required:true},
    gstin:{type:String,unique:true},
    fssai:{type:String,unique:true},
    address:{
        street:{type:String, trim:true},
        area:{type:String, trim:true},
        city:{type:String, trim:true},
        pincode:{type:String, trim:true}
    },
    timings:{
        opentime:{type:String, trim:true},
        closingtime:{type:String, trim:true},
    },
    isActive:{type:Boolean, default:true},
    rating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
    itemMenu:[],
},{timestamps:true})


const Vendor = mongoose.model("Vendor",schema)
module.exports = Vendor


