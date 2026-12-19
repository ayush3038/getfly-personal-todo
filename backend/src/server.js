import dotenv from "dotenv";
dotenv.config();

import os from "os";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import taskRoutes from "./routes/tasks.js";
import profileRoutes from "./routes/profile.js";

const app = express();

function normalizeOrigin(origin) {
  return origin.trim().replace(/\/+$/, "");
}

function getAllowedOrigins() {
  const allowed = new Set();

  if (process.env.CLIENT_URL) {
    for (const rawOrigin of process.env.CLIENT_URL.split(",")) {
      const normalized = normalizeOrigin(rawOrigin);
      if (normalized) {
        allowed.add(normalized);
      }
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const devPorts = ["5173", "4173"];
    for (const port of devPorts) {
      allowed.add(`http://localhost:${port}`);
      allowed.add(`http://127.0.0.1:${port}`);
    }

    const interfaces = os.networkInterfaces();
    for (const entries of Object.values(interfaces)) {
      if (!entries) continue;
      for (const entry of entries) {
        if (entry.family === "IPv4" && !entry.internal) {
          for (const port of devPorts) {
            allowed.add(`http://${entry.address}:${port}`);
          }
        }
      }
    }
  }

  return allowed;
}

const allowedOrigins = getAllowedOrigins();

const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.has(normalized)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options("/{*splat}", cors(corsOptions));
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "GetFly Personal To-Do API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/profile", profileRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists" });
  }

  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: err.message });
  }

  res.status(500).json({ message: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
const HOST = "0.0.0.0";

connectDB()
  .then(() => {
    app.listen(PORT, HOST, () => {
      console.log(`Server running on http://${HOST}:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  });
