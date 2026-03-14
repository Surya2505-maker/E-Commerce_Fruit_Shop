const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const session = require("express-session");

const app = express();

/* ================= MIDDLEWARE ================= */
app.use(cors({
  origin: ["http://localhost:5500", "http://127.0.0.1:5500"],
  credentials: true
}));

app.use(express.json());

app.use(session({
  name: "fruit.sid",
  secret: "fruit_secret_key",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: "lax"
  }
}));

/* ================= DB CONNECTION ================= */
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "surya2006",
  database: "fruitshop"
});

db.connect(err => {
  if (err) throw err;
  console.log("✅ MySQL Connected");
});

/* ================= REGISTER ================= */
app.post("/api/register", (req, res) => {
  console.log("REGISTER BODY:", req.body);
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "All fields required" });
  }

  db.query(
    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
    [name, email, password],
    (err) => {
      if (err) {
        console.error("REGISTER ERROR:", err);
        return res.status(500).json({ message: "User already exists" });
      }
      res.json({ message: "Signup successful. Please login." });
    }
  );
});

/* ================= LOGIN ================= */
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE email=? AND password=?",
    [email, password],
    (err, result) => {
      if (err) return res.status(500).json({ message: "DB error" });
      if (result.length === 0)
        return res.status(401).json({ message: "Invalid credentials" });

      req.session.user = {
        id: result[0].id,
        name: result[0].name
      };

      console.log("LOGIN SESSION:", req.session.user);

      res.json({
        message: "Login successful",
        user: req.session.user
      });
    }
  );
});

/* ================= LOGOUT ================= */
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("fruit.sid");
    res.json({ message: "Logged out successfully" });
  });
});

/* ================= PLACE ORDER ================= */
app.post("/api/order", (req, res) => {
  console.log("========== ORDER API HIT ==========");
  console.log("SESSION:", req.session.user);
  console.log("BODY:", req.body);

  if (!req.session.user) {
    return res.status(401).json({ message: "Not logged in" });
  }

  const { items, phone, address } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: "Cart is empty" });
  }

  db.query(
    "INSERT INTO orders (user_id, items, phone, address) VALUES (?, ?, ?, ?)",
    [
      req.session.user.id,
      JSON.stringify(items),
      phone,
      address
    ],
    (err) => {
      if (err) {
        console.error("ORDER INSERT ERROR:", err);
        return res.status(500).json({ message: "Order failed" });
      }
      res.json({ message: "Order placed successfully" });
    }
  );
});

/* ================= GET MY ORDERS ================= */
app.get("/api/orders", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: "Login required" });
  }

  db.query(
    "SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC",
    [req.session.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json(result);
    }
  );
});

/* ================= START SERVER ================= */
app.listen(3001, () => {
  console.log("🚀 Server running on http://localhost:3001");
});
