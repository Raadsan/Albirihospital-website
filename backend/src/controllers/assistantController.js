import {
  ACTION_KEYS,
  buildHospitalSystemInstruction,
  resolveAction,
} from "../utils/hospitalKnowledge.js";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
];
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_MESSAGES = 12;
const MAX_HISTORY_CONTENT_LENGTH = 1500;
const REQUEST_TIMEOUT_MS = 18000;

// Simple in-memory rate limiter (per IP) to protect Gemini API quota.
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 25;
const rateBuckets = new Map();

function checkRateLimit(clientKey) {
  const now = Date.now();
  let bucket = rateBuckets.get(clientKey);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
    rateBuckets.set(clientKey, bucket);
  }
  bucket.count += 1;

  // Periodic cleanup if map grows large
  if (rateBuckets.size > 2000) {
    for (const [key, value] of rateBuckets.entries()) {
      if (value.resetAt <= now) rateBuckets.delete(key);
    }
  }

  return bucket.count <= RATE_LIMIT_MAX_REQUESTS;
}

function getClientKey(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function normalizeLanguage(value) {
  return value === "so" || value === "ar" ? value : "en";
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];

  const cleaned = [];
  for (const item of rawHistory.slice(-MAX_HISTORY_MESSAGES)) {
    if (!item || typeof item !== "object") continue;
    const role = item.role === "assistant" || item.role === "model" ? "model" : item.role === "user" ? "user" : null;
    const text = typeof item.content === "string" ? item.content.trim() : "";
    if (!role || !text) continue;
    cleaned.push({
      role,
      parts: [{ text: text.slice(0, MAX_HISTORY_CONTENT_LENGTH) }],
    });
  }

  // Gemini expects conversation history to start with a user turn.
  while (cleaned.length > 0 && cleaned[0].role !== "user") {
    cleaned.shift();
  }

  // Merge consecutive turns of the same role so alternation is always valid.
  const normalized = [];
  for (const turn of cleaned) {
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === turn.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${turn.parts[0].text}`.slice(0, MAX_HISTORY_CONTENT_LENGTH);
    } else {
      normalized.push(turn);
    }
  }

  // If history ends with a user turn, drop it so we don't collide with the current user message.
  while (normalized.length > 0 && normalized[normalized.length - 1].role === "user") {
    normalized.pop();
  }

  return normalized;
}

function parseGeminiStructuredOutput(rawText) {
  if (!rawText || typeof rawText !== "string") {
    return { reply: "", action: "none" };
  }

  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(unfenced);
    if (parsed && typeof parsed.reply === "string" && parsed.reply.trim()) {
      return {
        reply: parsed.reply.trim(),
        action: typeof parsed.action === "string" ? parsed.action.trim() : "none",
      };
    }
  } catch {
    // Some models occasionally prepend prose before the JSON object; extract it cleanly.
    const jsonMatch = unfenced.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed && typeof parsed.reply === "string" && parsed.reply.trim()) {
          return {
            reply: parsed.reply.trim(),
            action: typeof parsed.action === "string" ? parsed.action.trim() : "none",
          };
        }
      } catch {
        // Fall back to plain text below.
      }
    }
  }

  return {
    reply: trimmed,
    action: "none",
  };
}

function getLocalizedError(language, kind) {
  const messages = {
    not_configured: {
      en: "The AI assistant is not configured yet. Please add GEMINI_API_KEY in the backend .env file and restart the server.",
      so: "Kaaliyaha AI wali lama diyaarin. Fadlan ku dar GEMINI_API_KEY faylka backend/.env kadibna dib u bilow server-ka.",
      ar: "لم يتم إعداد المساعد الذكي بعد. يرجى إضافة GEMINI_API_KEY في ملف backend/.env ثم إعادة تشغيل الخادم.",
    },
    rate_limit: {
      en: "You are sending messages too quickly. Please wait a moment and try again.",
      so: "Fariimo badan ayaad si degdeg ah u dirtay. Fadlan waxyar sug kadibna mar kale isku day.",
      ar: "أنت ترسل الرسائل بسرعة كبيرة. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.",
    },
    upstream_auth: {
      en: "The AI service rejected the API key. Please check GEMINI_API_KEY in the backend configuration.",
      so: "Adeegga AI wuxuu diiday API key-ga. Fadlan hubi GEMINI_API_KEY ee ku jira backend/.env.",
      ar: "رفضت خدمة الذكاء الاصطناعي مفتاح API. يرجى التحقق من GEMINI_API_KEY في إعدادات الخادم.",
    },
    upstream_quota: {
      en: "The AI service has reached its temporary usage limit. Please try again shortly or contact us on WhatsApp.",
      so: "Adeegga AI wuxuu gaaray xaddiga isticmaalka ku-meel-gaarka ah. Fadlan waxyar kadib isku day ama nagala soo xiriir WhatsApp.",
      ar: "وصلت خدمة الذكاء الاصطناعي إلى حد الاستخدام المؤقت. يرجى المحاولة بعد قليل أو التواصل معنا عبر واتساب.",
    },
    upstream_error: {
      en: "I'm having trouble reaching the AI service right now. Please try again in a moment or contact our team on WhatsApp.",
      so: "Hadda waxaa jirta dhibaato xagga xiriirka AI ah. Fadlan waxyar kadib mar kale isku day ama WhatsApp nagala soo xiriir.",
      ar: "أواجه مشكلة في الاتصال بخدمة الذكاء الاصطناعي حالياً. يرجى المحاولة مرة أخرى بعد قليل أو التواصل معنا عبر واتساب.",
    },
  };

  return messages[kind]?.[language] || messages[kind]?.en || "Assistant request failed.";
}

/**
 * @desc    Check if Gemini AI assistant is configured
 * @route   GET /api/assistant/status
 * @access  Public
 */
export function getAssistantStatus(_req, res) {
  const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  return res.status(200).json({
    success: true,
    configured,
  });
}

/**
 * @desc    Chat with Albirri Hospital Gemini AI Assistant
 * @route   POST /api/assistant/chat
 * @access  Public
 */
export async function chatWithAssistant(req, res) {
  const language = normalizeLanguage(req.body?.language);

  if (!checkRateLimit(getClientKey(req))) {
    return res.status(429).json({
      success: false,
      code: "RATE_LIMITED",
      error: getLocalizedError(language, "rate_limit"),
    });
  }

  const rawMessage = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!rawMessage) {
    return res.status(400).json({
      success: false,
      code: "INVALID_MESSAGE",
      error: "Please type a message before sending.",
    });
  }

  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({
      success: false,
      code: "MESSAGE_TOO_LONG",
      error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      success: false,
      code: "GEMINI_NOT_CONFIGURED",
      error: getLocalizedError(language, "not_configured"),
    });
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const candidateModels = [
    primaryModel,
    ...FALLBACK_GEMINI_MODELS.filter((candidate) => candidate !== primaryModel),
  ];

  try {
    const systemInstructionText = await buildHospitalSystemInstruction(language);
    const history = sanitizeHistory(req.body?.history);

    const contents = [
      ...history,
      {
        role: "user",
        parts: [{ text: rawMessage }],
      },
    ];

    const payload = {
      systemInstruction: {
        parts: [{ text: systemInstructionText }],
      },
      contents,
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 1000,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            reply: { type: "STRING" },
            action: {
              type: "STRING",
              enum: ACTION_KEYS,
            },
          },
          required: ["reply", "action"],
        },
      },
    };

    let lastStatus = 502;
    let lastErrorKind = "upstream_error";

    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

      let response;
      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
      } catch (fetchError) {
        console.warn(`Gemini model ${model} request failed:`, fetchError?.message || fetchError);
        lastStatus = 502;
        lastErrorKind = "upstream_error";
        continue;
      }

      if (!response.ok) {
        let detail = "";
        try {
          const errJson = await response.json();
          detail = errJson?.error?.message || "";
        } catch {
          detail = "";
        }
        console.error(`Gemini API error (${model}, ${response.status}):`, detail || response.statusText);

        // Auth errors won't be fixed by trying another model.
        if (response.status === 401 || response.status === 403) {
          return res.status(502).json({
            success: false,
            code: "GEMINI_AUTH_ERROR",
            error: getLocalizedError(language, "upstream_auth"),
          });
        }

        // Retry next fallback model for temporary capacity, quota, or retired model errors.
        if (response.status === 404 || response.status === 429 || response.status >= 500) {
          lastStatus = response.status === 429 ? 429 : 502;
          lastErrorKind = response.status === 429 ? "upstream_quota" : "upstream_error";
          continue;
        }

        return res.status(502).json({
          success: false,
          code: "GEMINI_UPSTREAM_ERROR",
          error: getLocalizedError(language, "upstream_error"),
        });
      }

      const data = await response.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const rawReplyText = parts
        .filter((part) => typeof part?.text === "string" && !part?.thought)
        .map((part) => part.text)
        .join("")
        .trim();

      if (!rawReplyText) {
        console.warn(
          `Gemini model ${model} returned empty response:`,
          JSON.stringify(data?.promptFeedback || data?.candidates?.[0]?.finishReason || {})
        );
        lastStatus = 502;
        lastErrorKind = "upstream_error";
        continue;
      }

      const parsed = parseGeminiStructuredOutput(rawReplyText);
      const action = resolveAction(parsed.action, language);

      return res.status(200).json({
        success: true,
        data: {
          reply: parsed.reply,
          ...(action ? { action } : {}),
        },
      });
    }

    return res.status(lastStatus).json({
      success: false,
      code: lastErrorKind === "upstream_quota" ? "GEMINI_QUOTA_EXCEEDED" : "GEMINI_UPSTREAM_ERROR",
      error: getLocalizedError(language, lastErrorKind),
    });
  } catch (error) {
    console.error("Assistant Chat Error:", error?.message || error);
    return res.status(500).json({
      success: false,
      code: "ASSISTANT_ERROR",
      error: getLocalizedError(language, "upstream_error"),
    });
  }
}
