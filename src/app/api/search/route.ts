import { CATALOG, CATEGORIES } from "../../../lib/catalog";
import { COMPATIBILITY_LIMITATION } from "../../../lib/compatibility";
import { DIMS } from "../../../lib/dimensions";
import { DEFAULT_TOP_K, MAX_TOP_K, SEARCH_CONFIG_VERSION, match } from "../../../lib/match";
import { DEFAULT_EVALUATION_CONFIG } from "../../../lib/product-evaluation";
import { parseSearchRequest } from "../../../lib/search-input";
import { RESEARCH_SOURCE, SOURCE_PROTOCOLS, CATEGORY_SOURCE_MAP, PRODUCT_SOURCE_OVERRIDES, SOURCE_CATEGORIES_WITHOUT_INVENTORY } from "../../../lib/search-taxonomy";

const MAX_BODY_BYTES = 64 * 1024;
function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
function error(code: string, message: string, status: number, retryable = false): Response {
  return json({ error: { code, message, retryable } }, status);
}
export function GET(): Response {
  return json({
    configVersion: `${SEARCH_CONFIG_VERSION}/${DEFAULT_EVALUATION_CONFIG.version}`,
    topK: { default: DEFAULT_TOP_K, min: 1, max: MAX_TOP_K },
    dimensions: DIMS, categories: Object.values(CATEGORIES), catalogSize: CATALOG.length,
    compatibility: "compareNeeds(profile, productCapabilities): normalized dot product using the same active dimensions for both vectors",
    compatibilityMethods: {
      "known-positive-cosine": "When knownDimensions is supplied, include only listed dimensions with positive user need; ignore all other coordinates in both vectors.",
      "legacy-full-cosine": "Without knownDimensions, retain the full ten-dimensional cosine for legacy profiles.",
    },
    compatibilityLimitation: COMPATIBILITY_LIMITATION,
    compatibilityPolicyProvenance: "Versioned engineering policy; masking and equal axis weights are not research-validated thresholds.",
    knownNeedsRequirements: "Explicit supported category; user and product coordinates in [0,1]; at least one known positive need; products with zero active support are excluded.",
    ordering: "Eligible category products → compatibility topK → competitiveness descending; unknown last; ties by compatibility rank then id.",
    evaluation: DEFAULT_EVALUATION_CONFIG,
    research: RESEARCH_SOURCE, sourceProtocols: SOURCE_PROTOCOLS, categorySourceMap: CATEGORY_SOURCE_MAP,
    productSourceOverrides: PRODUCT_SOURCE_OVERRIDES, sourceCategoriesWithoutInventory: SOURCE_CATEGORIES_WITHOUT_INVENTORY,
    catalogueStatus: "illustrative", demo: "Only explicit demo:true enables the labelled PhET arithmetic example.",
  });
}
export async function POST(request: Request): Promise<Response> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return error("UNSUPPORTED_MEDIA_TYPE", "Use application/json.", 415);
  }
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && Number(declaredLength) > MAX_BODY_BYTES) return error("PAYLOAD_TOO_LARGE", "Request exceeds 64 KiB.", 413);
  let value: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return error("INVALID_JSON", "A JSON request body is required.", 400);
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0, body = "";
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_BODY_BYTES) { await reader.cancel(); return error("PAYLOAD_TOO_LARGE", "Request exceeds 64 KiB.", 413); }
      body += decoder.decode(chunk.value, { stream: true });
    }
    value = JSON.parse(body + decoder.decode());
  } catch { return error("INVALID_JSON", "Body must be valid UTF-8 JSON.", 400); }
  let input: ReturnType<typeof parseSearchRequest>;
  try { input = parseSearchRequest(value); }
  catch (cause) { return error("INVALID_INPUT", cause instanceof RangeError ? cause.message : "Invalid search request.", 400); }
  try { return json(match(input.profile, CATALOG, { topK: input.topK, demo: input.demo })); }
  catch { return error("SEARCH_FAILED", "Search could not complete. Please retry.", 500, true); }
}
