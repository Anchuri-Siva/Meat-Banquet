const lowestCache = { data: null, at: 0, TTL: 60_000 }

function invalidateCache() {
    lowestCache.data = null
    lowestCache.at = 0
}

module.exports = {
    lowestCache,
    invalidateCache
}