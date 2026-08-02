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
    shopAddress:{
        street:{ type:String, trim:true },
        area:{ type:String, trim:true },
        city:{ type:String, trim:true },
        pincode:{ type:String, trim:true }
    },

    homeAddress:{
        street:{ type:String, trim:true },
        area:{ type:String, trim:true },
        city:{ type:String, trim:true },
        pincode:{ type:String, trim:true }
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
    // in Vendor schema, alongside isActive/rating
    fcmToken: {
        type: String,
        default: ""
    },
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
    },
    profileHistory:[

        {
            shopName:{type:String},
            name:{type:String},
            phoneNumber:{type:String},

            shopAddress:{
            street:{type:String},
            area:{type:String},
            city:{type:String},
            pincode:{type:String}
        },

        description:{type:String},

        shopImage:{type:String},

        returnPolicy:{type:Boolean},

        updatedAt:{
            type:Date,
            default:Date.now
            }

        }
            ],
    resetPasswordToken: {
        type: String
    },
    resetPasswordExpire: {
        type: Date
    },
    otp: String,
    otpExpire: Date
},{timestamps:true})


const Vendor = mongoose.model("Vendor",schema)
module.exports = Vendor


