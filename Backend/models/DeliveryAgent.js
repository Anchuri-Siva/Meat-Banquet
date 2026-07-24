const mongoose = require('mongoose')

const deliveryAgentSchema = new mongoose.Schema({

    // ── BASIC INFO ─────────────────────────────────────────
    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    phoneNumber: {
        type: String,
        required: true,
        unique: true
    },

    profileImage: {
        type: String,   // his own photo
        default: ""
    },

    dateOfBirth: {
        type: Date
    },

    gender: {
        type: String,
        enum: ['male', 'female', 'other']
    },

    // ── ADDRESS ────────────────────────────────────────────
    address: {
        street: String,
        area: String,
        city: String,
        pincode: String
    },

    // ── EMERGENCY CONTACT ──────────────────────────────────
    emergencyContact: {
        name: String,
        phoneNumber: String,
        relation: String
    },

    // ── KYC DOCUMENTS ──────────────────────────────────────
    drivingLicence: {
        number: { type: String, trim: true },
        image: { type: String, default: "" },          // front
        imageBack: { type: String, default: "" },       // back (optional but useful)
        expiryDate: { type: Date }
    },

    aadhar: {
        number: { type: String, trim: true },           // consider encrypting/masking in production
        imageFront: { type: String, default: "" },
        imageBack: { type: String, default: "" }
    },

    panCard: {
        number: { type: String, trim: true },
        image: { type: String, default: "" }
    },

    // ── VEHICLE DETAILS ────────────────────────────────────
    vehicle: {
        type: {
            type: String,
            enum: ['bike', 'scooter', 'bicycle', 'cycle', 'other'],
            default: 'bike'
        },
        numberPlate: { type: String, trim: true },
        image: { type: String, default: "" },           // photo of the vehicle
        rcImage: { type: String, default: "" },          // registration certificate
        insuranceImage: { type: String, default: "" },
        insuranceExpiry: { type: Date }
    },

    // ── DOCUMENT VERIFICATION WORKFLOW ─────────────────────
    verificationStatus: {
        type: String,
        enum: ['pending', 'verified', 'rejected'],
        default: 'pending'
    },

    rejectionReason: {
        type: String,
        default: ""
    },

    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        default: null
    },

    verifiedAt: {
        type: Date,
        default: null
    },

    // ── BANK / PAYOUT DETAILS ──────────────────────────────
    bankDetails: {
        accountHolderName: String,
        accountNumber: String,
        ifscCode: String,
        upiId: String
    },

    // ── AVAILABILITY / STATUS ───────────────────────────────
    isAvailable: {
        type: Boolean,
        default: true
    },

    status: {
        type: String,
        enum: ['offline', 'idle', 'assigned', 'delivering'],
        default: 'offline'
    },

    currentOrder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null
    },

    // ── SERVICE AREA ─────────────────────────────────────────
    serviceArea: {
        city: String,
        pincodes: [String]   // areas this agent is assigned to cover
    },

    // ── LIVE LOCATION ────────────────────────────────────────
    location: {
        type: {
            type: String,
            enum: ["Point"],
            default: "Point"
        },
        coordinates: {
            type: [Number],   // [longitude, latitude]
            default: [0, 0]
        }
    },

    locationUpdatedAt: {
        type: Date
    },

    // ── NOTIFICATIONS ────────────────────────────────────────
    fcmToken: {
        type: String,
        default: ""
    },

    // ── PERFORMANCE TRACKING ─────────────────────────────────
    totalDeliveries: {
        type: Number,
        default: 0
    },

    totalCancelledOrders: {
        type: Number,
        default: 0
    },

    rating: {
        type: Number,
        default: 0
    },

    totalRatings: {
        type: Number,
        default: 0
    },

    earnings: {
        type: Number,
        default: 0
    },

    // ── ADMIN CONTROL ─────────────────────────────────────────
    isActive: {
        type: Boolean,
        default: true
    },

    blockedReason: {
        type: String,
        default: ""
    },

    joiningDate: {
        type: Date,
        default: Date.now
    },

    lastLogin: {
        type: Date
    },
    otp: String,
    otpExpire: Date

}, { timestamps: true })

// Geospatial index for "find nearest available agent" queries later
deliveryAgentSchema.index({ location: "2dsphere" })

module.exports = mongoose.model("DeliveryAgent", deliveryAgentSchema)