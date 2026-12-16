import { env } from "../config/env";
import { AppError } from "./AppError";
import { getSharp, loadSourceImage } from "./watermark";

export interface AiListingInput {
  name?: string;
  notes?: string;
  brand?: string;
  category?: string;
  imageUrls?: string[];
}

export interface AiListing {
  name: string;
  shortDescription: string;
  bulletPoints: string[];
  highlights: string[];
  specifications: Array<{ groupName: string; label: string; value: string; unit: string }>;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
}

const MAX_IMAGES = 6;
/** How many "About this item" points and key features to write */
const POINT_COUNT = 10;
const FALLBACK_MODEL = "gemini-flash-latest";

async function callGemini(model: string, request: unknown): Promise<Response> {
  try {
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.geminiApiKey },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(60_000),
      }
    );
  } catch {
    throw new AppError("Could not reach Gemini. Please try again.", 502);
  }
}

const SYSTEM_PROMPT = `You write product listings for FDealz (fdealz.in), an Indian online store that sells audio, video, USB and electrical connectors, adapters and cables under the "fdealz" brand.

Write in clear, simple English for Indian shoppers, in the style of a good Amazon.in listing.

Rules:
- Use only facts found in the product title, the seller's notes (if any) and the photos. Often only the title and photos are given: then read the title carefully and look closely at the photos (connector types, colours, materials you can see, piece count, accessories in the box, printed text, size charts and infographics).
- Never invent a length, size, wire gauge, wattage, voltage, speed, material, plating, piece count or compatibility claim that is not in the title, notes or photos.
- To reach the number of points asked for, cover different angles: what it is, what it connects, build and finish you can see, uses and devices it suits, ease of use, installation, what is in the box. Do not repeat the same fact twice.
- If a fact is not given, leave it out. Do not guess. Do not write "N/A" or placeholders.
- No prices, discounts, offers, delivery promises or warranty claims unless the notes state them.
- No medical, safety-certification or "best in India" style claims.
- name: an Amazon-style title, at most 190 characters, starting with the piece count or length in square brackets when known, e.g. "[ 2 Pieces ] ...".
- shortDescription: one or two sentences, at most 300 characters.
- bulletPoints: exactly ${POINT_COUNT} "About this item" points, each one or two sentences, at most 250 characters, each starting with a short capitalised lead phrase and a colon (e.g. "Dual Stereo Output: ..."). The last point lists the package contents when known.
- highlights: exactly ${POINT_COUNT} short key features, each at most 70 characters.
- specifications: up to 12 rows of facts only. groupName is one of General, Connectivity, Performance, Construction, Installation, Compatibility. Put a unit (e.g. m, mm, AWG) in unit only when value is a bare number; otherwise leave unit empty.
- metaTitle: at most 70 characters, starting with "fdealz".
- metaDescription: at most 160 characters.
- metaKeywords: 5 to 8 comma-separated search phrases, ending with "fdealz".`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    shortDescription: { type: "STRING" },
    bulletPoints: { type: "ARRAY", items: { type: "STRING" } },
    highlights: { type: "ARRAY", items: { type: "STRING" } },
    specifications: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          groupName: { type: "STRING" },
          label: { type: "STRING" },
          value: { type: "STRING" },
          unit: { type: "STRING" },
        },
        required: ["groupName", "label", "value"],
      },
    },
    metaTitle: { type: "STRING" },
    metaDescription: { type: "STRING" },
    metaKeywords: { type: "STRING" },
  },
  required: [
    "name",
    "shortDescription",
    "bulletPoints",
    "highlights",
    "specifications",
    "metaTitle",
    "metaDescription",
    "metaKeywords",
  ],
};

/** A product photo as a small JPEG for the model, or null if it cannot be read. */
async function photoPart(url: string) {
  const bytes = await loadSourceImage(url);
  if (!bytes) return null;
  const sharp = getSharp();
  if (!sharp) return null;
  try {
    const jpeg = await sharp(bytes)
      .rotate()
      .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 82 })
      .toBuffer();
    return { inline_data: { mime_type: "image/jpeg", data: jpeg.toString("base64") } };
  } catch {
    return null;
  }
}

const clip = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max).trim() : "";

const clipList = (value: unknown, max: number, count: number): string[] =>
  Array.isArray(value)
    ? value.map((v) => clip(v, max)).filter(Boolean).slice(0, count)
    : [];

/** Keeps the model's answer inside the limits the product form accepts. */
function tidy(raw: Record<string, unknown>): AiListing {
  const specs = Array.isArray(raw.specifications) ? raw.specifications : [];
  return {
    name: clip(raw.name, 191),
    shortDescription: clip(raw.shortDescription, 500),
    bulletPoints: clipList(raw.bulletPoints, 600, POINT_COUNT),
    highlights: clipList(raw.highlights, 120, POINT_COUNT),
    specifications: specs
      .map((s) => {
        const row = (s ?? {}) as Record<string, unknown>;
        return {
          groupName: clip(row.groupName, 100) || "General",
          label: clip(row.label, 120),
          value: clip(row.value, 500),
          unit: clip(row.unit, 30),
        };
      })
      .filter((s) => s.label && s.value)
      .slice(0, 15),
    metaTitle: clip(raw.metaTitle, 160),
    metaDescription: clip(raw.metaDescription, 320),
    metaKeywords: clip(raw.metaKeywords, 320),
  };
}

/** Asks Gemini for listing text. The admin reviews it before anything is saved. */
export async function generateListing(input: AiListingInput): Promise<AiListing> {
  if (!env.geminiApiKey) {
    throw new AppError(
      "AI is not set up yet: add GEMINI_API_KEY in the server settings (Hostinger) and restart.",
      503
    );
  }

  const facts = [
    input.name && `Product name / working title: ${input.name}`,
    input.brand && `Brand: ${input.brand}`,
    input.category && `Category: ${input.category}`,
    input.notes && `Seller's notes and facts:\n${input.notes}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const photos = (
    await Promise.all((input.imageUrls ?? []).slice(0, MAX_IMAGES).map(photoPart))
  ).filter((p): p is NonNullable<typeof p> => p !== null);

  const parts: unknown[] = [
    {
      text:
        `${facts}\n\n` +
        (photos.length
          ? `${photos.length} product photo(s) follow. Study them for facts: what the product is, connectors, colours, visible materials, accessories and piece count, and any text or diagrams printed on them.`
          : "No photos were given."),
    },
    ...photos,
  ];

  const request = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  // Google retires model names now and then: fall back to its "latest" alias
  let model = env.geminiModel;
  let res = await callGemini(model, request);
  if (res.status === 404 && model !== FALLBACK_MODEL) {
    console.warn(`[ai] Gemini model "${model}" not found; trying "${FALLBACK_MODEL}"`);
    model = FALLBACK_MODEL;
    res = await callGemini(model, request);
  }

  const body = (await res.json().catch(() => null)) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
    error?: { message?: string; status?: string };
  } | null;

  if (!res.ok) {
    const status = body?.error?.status ?? "";
    const message = body?.error?.message ?? "";
    console.warn(`[ai] Gemini ${res.status} ${status}: ${message}`);
    if (res.status === 429 || status === "RESOURCE_EXHAUSTED") {
      throw new AppError("Gemini's free limit is used up for now. Wait a minute and try again.", 429);
    }
    if (/api key/i.test(message) || status === "PERMISSION_DENIED" || res.status === 403) {
      throw new AppError("Gemini rejected the API key. Check GEMINI_API_KEY in the server settings.", 502);
    }
    if (res.status === 404) {
      throw new AppError(`Gemini model "${model}" was not found. Check GEMINI_MODEL.`, 502);
    }
    throw new AppError("Gemini could not write this listing. Please try again.", 502);
  }

  const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    const reason = body?.candidates?.[0]?.finishReason;
    console.warn(`[ai] Gemini gave no usable JSON (finishReason ${reason ?? "none"})`);
    throw new AppError("Gemini's answer could not be read. Please try again.", 502);
  }

  const listing = tidy(raw);
  if (!listing.name && listing.bulletPoints.length === 0) {
    throw new AppError("Gemini returned an empty listing. Add more details and try again.", 502);
  }
  return listing;
}
