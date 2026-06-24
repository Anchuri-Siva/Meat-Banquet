// utils/priceCalculator.js

const calculatePrice = (product, currentMarketPrice) => {

    // 🛑 Manual override
    if (product.pricingMode === 'manual') {
        return product.price
    }

    const base = product.basePrice || product.price
    const lastMarket = product.lastMarketPrice || 0

    if (lastMarket === 0) return base
    
    const marketDiff = currentMarketPrice - lastMarket

    let finalPrice = base + marketDiff

    // Adjustment (+/-)
    if (product.priceAdjustment) {
        finalPrice += product.priceAdjustment
    }

    // Factor (optional)
    if (product.priceFactor && product.priceFactor !== 1) {
        finalPrice *= product.priceFactor
    }

    return Math.max(0, Math.round(finalPrice))
}

module.exports = { calculatePrice }