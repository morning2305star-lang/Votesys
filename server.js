/* =========================
   IMPORTS
========================= */
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

/* =========================
   INIT APP
========================= */
const app = express();
app.use(express.json());
app.use(cors());

/* =========================
   DATABASE CONNECTION
========================= */
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected ✅"))
.catch(err => console.log(err));

/* =========================
   MODELS
========================= */
const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    hasVoted: { type: Boolean, default: false }
});

const voteSchema = new mongoose.Schema({
    candidate: String,
    count: { type: Number, default: 0 }
});

const User = mongoose.model("User", userSchema);
const Vote = mongoose.model("Vote", voteSchema);

/* =========================
   MIDDLEWARE (AUTH)
========================= */
function auth(req, res, next) {
    const token = req.headers["authorization"];
    if (!token) return res.status(401).json({ msg: "No token" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch {
        res.status(401).json({ msg: "Invalid token" });
    }
}

/* =========================
   ROUTES
========================= */

/* REGISTER */
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ msg: "User exists" });

        const hashed = await bcrypt.hash(password, 10);

        user = new User({
            name,
            email,
            password: hashed
        });

        await user.save();

        res.json({ msg: "Registered successfully" });
    } catch (err) {
        res.status(500).json({ msg: "Server error" });
    }
});

/* LOGIN */
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: "Invalid credentials" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            token,
            user: {
                name: user.name,
                email: user.email,
                hasVoted: user.hasVoted
            }
        });
    } catch {
        res.status(500).json({ msg: "Server error" });
    }
});

/* GET USER */
app.get("/api/user", auth, async (req, res) => {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
});

/* VOTE */
app.post("/api/vote", auth, async (req, res) => {
    try {
        const { candidate } = req.body;

        const user = await User.findById(req.user.id);

        if (user.hasVoted) {
            return res.status(400).json({ msg: "Already voted" });
        }

        let vote = await Vote.findOne({ candidate });

        if (!vote) {
            vote = new Vote({ candidate, count: 1 });
        } else {
            vote.count++;
        }

        await vote.save();

        user.hasVoted = true;
        await user.save();

        res.json({ msg: "Vote counted" });
    } catch {
        res.status(500).json({ msg: "Error voting" });
    }
});

/* RESULTS */
app.get("/api/results", async (req, res) => {
    try {
        const votes = await Vote.find();

        // Ensure all candidates exist
        const candidates = ["Candidate A", "Candidate B", "Candidate C"];

        const results = {};

        candidates.forEach(c => {
            const found = votes.find(v => v.candidate === c);
            results[c] = found ? found.count : 0;
        });

        res.json(results);
    } catch {
        res.status(500).json({ msg: "Error fetching results" });
    }
});

/* =========================
   START SERVER
========================= */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} 🚀`);
});