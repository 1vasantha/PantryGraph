require("dotenv").config();
const express = require("express");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

const db = require("./src/db");
const recipeRoutes = require("./src/routes/recipes");
const ingredientRoutes = require("./src/routes/ingredients");
const pantryRoutes = require("./src/routes/pantry");
const graphRoutes = require("./src/routes/graph");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://cdnjs.cloudflare.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
      },
    },
  })
);
app.use(cors({ origin: process.env.CORS_ORIGIN === "*" ? true : (process.env.CORS_ORIGIN || "*").split(",") }));
app.use(compression());
app.use(express.json({ limit: "256kb" }));
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));

// Every /api/* request fails fast with a clear message if CognoDB is unreachable,
// instead of hanging or throwing an opaque 500.
app.use("/api", (req, res, next) => {
  if (!db.isConnected()) {
    return res.status(503).json({
      error: "Database unavailable",
      message: "PantryGraph can't reach CognoDB right now. Please try again shortly.",
    });
  }
  next();
});

app.get("/api/health", async (req, res) => {
  const ok = db.isConnected();
  res.status(ok ? 200 : 503).json({ status: ok ? "ok" : "degraded", database: ok ? "connected" : "unreachable" });
});

app.use("/api/recipes", recipeRoutes);
app.use("/api/ingredients", ingredientRoutes);
app.use("/api/pantry", pantryRoutes);
app.use("/api/graph", graphRoutes);

app.use(express.static(path.join(__dirname, "public"), { maxAge: "1h" }));
app.get("*", (req, res) => {
  if (req.path.startsWith("/api")) return res.status(404).json({ error: "Not found" });
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Central error handler: never leak stack traces, always return valid JSON.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal error", message: "Something went wrong. Please try again." });
});

async function start() {
  const connected = await db.verifyConnection();
  if (!connected) {
    console.warn(
      `⚠️  Could not connect to CognoDB at boot (${db.lastError()?.message}). ` +
      `Server is starting anyway and will report 503 on /api routes until the database is reachable.`
    );
  } else {
    console.log("✅ Connected to CognoDB.");
  }

  app.listen(PORT, () => {
    console.log(`PantryGraph listening on http://localhost:${PORT}`);
  });
}

process.on("SIGTERM", async () => {
  await db.close();
  process.exit(0);
});

start();
