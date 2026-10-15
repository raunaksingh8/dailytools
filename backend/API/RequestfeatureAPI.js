const express = require('express');
const router = express.Router();

const pool = require('../config/db');

router.post("/request-feature", async (req, res) => {

    try {
        const { name, email, phone, request_description } = req.body;

        if (!name || !email || !request_description) {
            return res.status(400).json({
                success: false,
                message: "Fields are required"
            })
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof request_description !== "string" ||
            (phone != null && typeof phone !== "string")
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid input format"
            });
        }
        if (name.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Name must not exceed 50 characters"
            })
        }
        if (request_description.length > 500) {
            return res.status(400).json({
                success: false,
                message: "Description must not exceed 500 characters"
            })
        }

        if (phone && !/^\d{10}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: "Phone number must contain exactly 10 digits without spaces"
            });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address without spaces"
            });
        }

        const result = await pool.query("INSERT INTO feature_requests (name,email,phone,request_description) VALUES ($1,$2,$3,$4) RETURNING *", [name, email, phone, request_description]);
        return res.status(201).json({
            success: true,
            message: "Request submitted",
            data: result.rows
        })



    } catch (err) {
        console.log(err.message);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })

    }
})

module.exports = router