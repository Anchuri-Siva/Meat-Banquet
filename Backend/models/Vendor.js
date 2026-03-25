const mongoose = require('mongoose')

const schema = mongoose.Schema({

    name:{type:String, trim:true, required:true},
    shopName:{type:String, trim:true, required:true},
    email:{type:String, trim:true, required:true,lowercase:true},
    password:{type:String, trim:true, required:true},
    phoneNumber:{type:String, trim:true, required:true,minlength:10,maxlength:10},
    shopImage:{type:String},
    description:{type:String, trim:true},
    gstin:{type:String,unique:true,sparse:true},
    fssai:{type:String,unique:true,sparse:true},
    address:{
        street:{type:String, trim:true},
        area:{type:String, trim:true},
        city:{type:String, trim:true},
        pincode:{type:String, trim:true}
    },
    location:{ type:{
        type:String,
        enum:["Point"],
        default:"Point"
    },
    coordinates:{
            type:[Number] // [longitude, latitude]
        }
    },
    timings:{
        openTime:{type:String, trim:true},
        closeTime:{type:String, trim:true},
        },
    isActive:{type:Boolean, default:true},
    rating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
    returnPolicy: { type: Boolean, default: true },
    itemMenu:[{
        type:mongoose.Schema.Types.ObjectId,
        ref: "Product"
    }],
    status:{
        type:String,
        enum:["pending","approved","rejected"],
        default:"pending"
    },

    isVerified:{
        type:Boolean,
        default:false
    },

    approvedBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Admin"
    }
},{timestamps:true})


const Vendor = mongoose.model("Vendor",schema)
module.exports = Vendor


