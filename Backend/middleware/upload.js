const multer = require("multer")
const { CloudinaryStorage } = require("multer-storage-cloudinary")
const cloudinary = require("../config/cloudinary")

const storage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => {
        let folder = "misc"

        if (file.fieldname === "shopImage") {
            folder = "vendor-shops"
        } else if (file.fieldname === "image") {
            folder = "products"
        } else if (
            ["profileImage", "bikeImage", "licenceFront", "licenceBack",
             "aadharFront", "aadharBack", "panImage"].includes(file.fieldname)
        ) {
            folder = "delivery-agents"
        }

        return {
            folder,
            allowed_formats: ["jpg", "png", "jpeg"]
        }
    }
})

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024   // 5MB per file — adjust if needed
    }
})

module.exports = upload