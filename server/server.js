
const rateLimit = require("express-rate-limit");
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3001;

// -----------------------------
// API CONFIGURATION
// -----------------------------

const geminiKey = process.env.GEMINI_API_KEY?.trim();
const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
const groqKey = process.env.GROQ_API_KEY?.trim();

const gemini = geminiKey
  ? new GoogleGenAI({ apiKey: geminiKey })
  : null;

const OPENROUTER_MODEL =
  "nvidia/nemotron-3-ultra-550b-a55b:free";

const GROQ_MODEL =
  process.env.GROQ_MODEL || "openai/gpt-oss-20b";

// -----------------------------
// RATE LIMITING
// -----------------------------

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many requests. Please try again after 15 minutes.",
  },
});

// -----------------------------
// MIDDLEWARE
// -----------------------------

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
}));

// Apply rate limiting to chat API
app.use("/api/chat", chatLimiter);

app.use(express.json({ limit: "1mb" }));

// -----------------------------
// HOME ROUTE
// -----------------------------

app.get("/", (req, res) => {
  res.send("AI Hub Multi-Model Backend is running!");
});

// -----------------------------
// HEALTH CHECK
// -----------------------------

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    geminiConfigured: Boolean(gemini),
    openRouterConfigured: Boolean(openRouterKey),
    groqConfigured: Boolean(groqKey),

    availableModels: {
      Gemini: Boolean(gemini),
      OpenRouter: Boolean(openRouterKey),
      Groq: Boolean(groqKey),
    },
  });
});

// -----------------------------
// COMMON CHAT FUNCTION
// -----------------------------

async function callCompatibleAPI({
  url,
  apiKey,
  model,
  messages,
  provider,
}) {
  const response = await fetch(url, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",

      ...(provider === "openrouter"
        ? {
            "HTTP-Referer": process.env.FRONTEND_URL || "http://localhost:5173",
            "X-Title": "AI Hub",
          }
        : {}),
    },

    body: JSON.stringify({
      model,
      messages,
    }),

    signal: AbortSignal.timeout(60000),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error(`${provider} API error:`, {
      status: response.status,
      message: data.error?.message || "Unknown error",
    });

    const error = new Error(
      data.error?.message || `${provider} request failed.`
    );

    error.status = response.status;
    throw error;
  }

  const reply = data.choices?.[0]?.message?.content;

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error(`${provider} returned an empty response.`);
  }

  return reply;
}

// -----------------------------
// CHAT API
// -----------------------------

app.post("/api/chat", async (req, res) => {
  console.log("Received POST /api/chat");

  const {
    message,
    provider = "gemini",
    history = [],
  } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please enter a message.",
    });
  }
      // word ki length ki control
  if (message.length > 5000) {
  return res.status(400).json({
    error: "Message is too long. Maximum 5000 characters allowed.",
  });
}

  if (!Array.isArray(history)) {
    return res.status(400).json({
      error: "Invalid chat history.",
    });
  }

const validHistory = history
  .slice(-4)
  .filter(
    (item) =>
      item &&
      ["user", "assistant"].includes(item.role) &&
      typeof item.content === "string" &&
      item.content.trim()
  )
  .map((item) => ({
    role: item.role,
    content: item.content.trim().slice(-500),
  }));

  try {
    // -----------------------------
    // GEMINI
    // -----------------------------

    if (provider === "gemini") {
      if (!gemini) {
        return res.status(500).json({
          error: "Selected AI provider is not configured.",
        });
      }

      console.log("Sending request to Gemini...");

      const contents = [
        ...validHistory.map((item) => ({
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.content }],
        })),

        {
          role: "user",
          parts: [{ text: message.trim() }],
        },
      ];

      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents,

        config: {
          httpOptions: {
            timeout: 25000,
          },
        },
      });

      const reply = response.text;

      if (typeof reply !== "string" || !reply.trim()) {
        return res.status(502).json({
          error: "Gemini returned an empty response.",
        });
      }

      console.log("Gemini response received.");

      return res.json({
        provider: "gemini",
        reply,
      });
    }

    // -----------------------------
    // OPENROUTER
    // -----------------------------

    if (provider === "openrouter") {
      if (!openRouterKey) {
        return res.status(500).json({
        error: "Selected AI provider is not configured.",
        });
      }

      console.log("Sending request through OpenRouter...");

      const messages = [
        ...validHistory,
        {
          role: "user",
          content: message.trim(),
        },
      ];

      const reply = await callCompatibleAPI({
        url: "https://openrouter.ai/api/v1/chat/completions",
        apiKey: openRouterKey,
        model: OPENROUTER_MODEL,
        messages,
        provider: "openrouter",
      });

      console.log("OpenRouter response received.");

      return res.json({
        provider: "openrouter",
        reply,
      });
    }

    // -----------------------------
    // GROQ
    // -----------------------------

    if (provider === "groq") {
      if (!groqKey) {
        return res.status(500).json({
        error: "Selected AI provider is not configured.",
        });
      }

      console.log("Sending request through Groq...");

      const messages = [
        ...validHistory,
        {
          role: "user",
          content: message.trim(),
        },
      ];

      const reply = await callCompatibleAPI({
        url: "https://api.groq.com/openai/v1/chat/completions",
        apiKey: groqKey,
        model: GROQ_MODEL,
        messages,
        provider: "groq",
      });

      console.log("Groq response received.");

      return res.json({
        provider: "groq",
        reply,
      });
    }

    return res.status(400).json({
      error: "Invalid provider. Use gemini, openrouter or groq.",
    });

  } 
catch (error) {
  const isTimeout =
    error.name === "TimeoutError" ||
    error.name === "AbortError";

  console.error("Chat API Error:", {
    name: error.name,
    message: error.message,
  });

  return res.status(isTimeout ? 504 : 502).json({
    error: isTimeout
      ? "AI request timed out. Please try again."
      : "AI service is temporarily unavailable. Please try again later.",
  });
}

});

// -----------------------------
// START SERVER
// -----------------------------

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("AI Hub Multi-Model Backend Running");
  console.log(`URL: http://localhost:${PORT}`);
  console.log("Providers: Gemini + OpenRouter + Groq");
  console.log("Rate Limit: 20 requests per 15 minutes");
  console.log("--------------------------------");
});
