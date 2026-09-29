const lowestCache = {
    byCategory: {},   // { chicken: { data, at }, mutton: { data, at } }
    TTL: 60_000
}

function getLowestCache(category) {
    const entry = lowestCache.byCategory[category]
    if (!entry) return null
    if (Date.now() - entry.at > lowestCache.TTL) return null
    return entry.data
}

function setLowestCache(category, data) {
    lowestCache.byCategory[category] = { data, at: Date.now() }
}

function invalidateCache() {
    lowestCache.byCategory = {}
}

module.exports = {
    getLowestCache,
    setLowestCache,
    invalidateCache
}