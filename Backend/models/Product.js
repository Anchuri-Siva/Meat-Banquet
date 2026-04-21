const mongoose = require('mongoose')

const schema = mongoose.Schema({
    vendorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor'
    },
    name: { type: String, trim: true, required: true, index: true },
    image: String,
    price: { type: Number, required: true },

    // ── PRODUCT TYPE ──────────────────────────────────────────
    // "variable" = old behaviour (customer picks kg quantity)
    // "fixed"    = fixed weight/piece product (no quantity picker)
    weightType: {
        type: String,
        enum: ['variable', 'fixed'],
        default: 'variable'
    },

    // ── FOR VARIABLE PRODUCTS ─────────────────────────────────
    unit: {
        type: String,
        enum: ['kg', 'litre', 'piece', 'pack'],
        // only required when weightType === 'variable'
    },

    // ── FOR FIXED PRODUCTS ────────────────────────────────────
    // All fields optional — vendor fills what applies
    fixedWeight: {
        minWeight: { type: Number },   // e.g. 850  (in grams)
        maxWeight: { type: Number },   // e.g. 900
        pieces:    { type: Number },   // e.g. 4 or 6
        // display label built from above on the frontend
        // e.g. "850gm to 900gm" or "Pack of 6" or "4-6 pieces (850gm-900gm)"
    },

    // ── COMMON ───────────────────────────────────────────────
    preparationTime: Number,
    description: { type: String, trim: true },
    isAvailable: { type: Boolean, default: true },
    category: { type: String, default: 'General' }

}, { timestamps: true })

schema.index({ name: 1, price: 1 })


const Product = mongoose.model("Product", schema)

module.exports = Product