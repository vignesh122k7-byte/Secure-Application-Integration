const express = require("express");
const path = require("node:path");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { createDatabase } = require("./database/connection");
const { createInternshipRoutes } = require("./routes/internshipRoutes");
const { createApplicationRoutes } = require("./routes/applicationRoutes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

function createApp(options = {}) {
  const config = options.config || {};
  const database = options.database || createDatabase(options.databasePath, { seed: options.seed });
  const app = express();
  const allowedOrigins = config.frontendOrigins || [
    "http://localhost:3000",
    "http://127.0.0.1:5500",
    "http://localhost:5500"
  ];

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        callback(null, !origin || allowedOrigins.includes(origin));
      },
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type"]
    })
  );
  app.use(express.json({ limit: "10kb" }));
  app.use(
    "/api",
    rateLimit({
      windowMs: config.rateLimitWindowMs || 15 * 60 * 1000,
      limit: options.rateLimitMax || config.rateLimitMax || 100,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      handler(req, res) {
        res.status(429).json({ error: "Too many requests. Please try again later." });
      }
    })
  );

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/internships", createInternshipRoutes(database));
  app.use("/api/applications", createApplicationRoutes(database));
  app.use(express.static(path.resolve(__dirname, "..", "frontend")));
  app.use(notFound);
  app.use(errorHandler);

  return { app, database };
}

module.exports = { createApp };
