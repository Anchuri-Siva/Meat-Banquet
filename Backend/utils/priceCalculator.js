const calculatePrice = (product, currentMarketPrice) => {

  if (product.pricingMode === 'manual') {
    return product.price
  }
  if (!product.basePrice) {
    product.basePrice = product.price
    }

  const lastMarket = product.lastMarketPrice

  // ✅ If first time, calculate from basePrice directly
  if (!lastMarket) {
    let initialPrice = product.basePrice

    if (product.priceAdjustment) {
      initialPrice += product.priceAdjustment
    }

    if (product.priceFactor && product.priceFactor !== 1) {
      initialPrice *= product.priceFactor
    }

    return Math.max(0, Math.round(initialPrice))
  }

  const marketDiff = currentMarketPrice - lastMarket

  let finalPrice = product.basePrice + marketDiff

  if (product.priceAdjustment) {
    finalPrice += product.priceAdjustment
  }

  if (product.priceFactor && product.priceFactor !== 1) {
    finalPrice *= product.priceFactor
  }

  return Math.max(0, Math.round(finalPrice))
}
module.exports = { calculatePrice }
