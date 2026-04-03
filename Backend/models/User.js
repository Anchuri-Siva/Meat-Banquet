const mongoose = require('mongoose')

const schema = mongoose.Schema({
    name:{type:String, trim:true, required:true},
    email:{type:String,unique:true,required:true,lowercase:true},
    password:{type:String, trim:true, required:true},
    phoneNumber:{type:String, trim:true},

    address:{
        street:String,
        area:String,
        city:String,
        pincode:String
    },
    isBlocked: {
        type: Boolean,
        default: false
    },
    blockedReason: {
        type: String,
        default: ""
    },
    profileHistory:[
        {phoneNumber:{type:String, trim:true},
        address:{
            street:String,
            area:String,
            city:String,
            pincode:String
        },
        updatedAt:Date
    }
    ],
    cartItems:[],
    favorite:{
        stores: [],
        items: []
    },
    resetPasswordToken: {
        type: String
    },
    resetPasswordExpire: {
        type: Date
    },
    otp: String,
    otpExpire: Date

},{timestamps:true})

const User = mongoose.model("Users-Data",schema)


module.exports = User






