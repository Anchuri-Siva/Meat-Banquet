const nodemailer = require("nodemailer")

const sendEmail = async (to, subject, html) => {

    console.log(process.env.EMAIL_USER, process.env.EMAIL_PASS)

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    })

    await transporter.verify()
    console.log("SMTP ready")

    await transporter.sendMail({
        from: `"Meat Banquet" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
    })
}

module.exports = sendEmail