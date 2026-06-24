// utils/priceCalculator.js

const calculatePrice = (product, currentMarketPrice) => {

    if (product.pricingMode === 'manual') {
        return product.price
    }

    const lastMarket = product.lastMarketPrice || 0

    if (lastMarket === 0) return product.price
    
    const marketDiff = currentMarketPrice - lastMarket

    let finalPrice = product.price + marketDiff

    if (product.priceAdjustment) {
        finalPrice += product.priceAdjustment
    }

    if (product.priceFactor && product.priceFactor !== 1) {
        finalPrice *= product.priceFactor
    }

    return Math.max(0, Math.round(finalPrice))
}

module.exports = { calculatePrice }