import { db } from "./mysql.js";
import express from "express";
import auth from "./middleware/auth.js";
import { body, validationResult } from "express-validator";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import authentication from "./middleware/verifyToken.js";

const router = express.Router();

router.post('/register',
    [
        body("username")
        .exists().withMessage("Username is required")
        .isString().withMessage("Username must be a string"),
        body("password")
        .exists().withMessage("Password is required")
        .isString().withMessage("Password must be a string")
    ],
     async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
    }
    try {
        const [user] = await db.execute("SELECT COUNT(*) AS count FROM user WHERE username = ?", [username]);
        if (user[0].count > 0) { 
            return res.status(409).json({ message: "Username already exists" });
        }
        const salt = bcrypt.genSaltSync(10);
        const hashedPassword = bcrypt.hashSync(password, salt);
        const [result] = await db.execute("INSERT INTO user (username, password) VALUES (?, ?)", [username, hashedPassword]);
        console.log(result);
        if (result.affectedRows > 0) {
            return res.status(201).json({ message: "User registered successfully" });
        }
        return res.status(500).json({ message: "Failed to register user" });
    } catch (error) {
        console.error("Error registering user:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
})

router.post('/login', async (req,res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
    }
    try {
        const [user] = await db.execute("SELECT * FROM user WHERE username = ? LIMIT 1", [username]);
        if(user.length > 0) {
            const isPasswordValid = bcrypt.compareSync(password, user[0].password)
            if (!isPasswordValid) {
                return res.status(401).json({ message: "Invalid username or password" });
            }
            const token = jwt.sign({
                id: user[0].id,
                username: user[0].username,
                role: "admin"
            }, process.env.SECRET_KEY, { expiresIn: "1h"})

            res.cookie("token", token, {
                httpOnly: true,
                secure: false,
                sameSite: "strict",
                maxAge: 3600000
            })
            
            return res.status(200).json({ message: "Login successful", token });
        } else { 
            return res.status(401).json({ message: "Invalid username or password" });
        }
    } catch (error) {
        console.error("Error registering user:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

router.get('/getUser', auth, async (req,res) => {
    try {
        const [user] = await db.execute("SELECT id, username FROM user");
        return res.status(200).json({
            user: user,
            count: user.length
        })
    } catch (error) {
        console.error("Error fetching user:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
})

router.get('/me', authentication, (req,res) => {
    try {
        return res.status(200).json({
            user: req.user
        })
    } catch (error) {
        console.error("Error fetching user:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
})

export default router;