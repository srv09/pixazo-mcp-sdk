const BASE_URL = "https://gateway.pixazo.ai";

const COMMON_HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-cache",
  "User-Agent": "PixazoMCP/1.1",
};

export interface PollConfig {
  pollUrl: string;
  pollBody: Record<string, string>;
  /** Fields to check for completion status */
  statusField?: string;
  /** Values that indicate success */
  successValues?: string[];
  /** Field containing the result URL */
  resultFields?: string[];
  /** Max poll attempts */
  maxAttempts?: number;
  /** Poll interval in ms */
  intervalMs?: number;
}

export class PixazoClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private get headers(): Record<string, string> {
    return {
      ...COMMON_HEADERS,
      "Ocp-Apim-Subscription-Key": this.apiKey,
    };
  }

  async post(path: string, body: Record<string, unknown>, retries = 3): Promise<unknown> {
    const url = path.startsWith("http") ? path : `${BASE_URL}${path}`;
    const res = await fetch(url, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });

    // Retry on rate limit with exponential backoff
    if (res.status === 429 && retries > 0) {
      const retryAfter = res.headers.get("Retry-After");
      const waitMs = retryAfter ? parseInt(retryAfter) * 1000 : 2000 * (4 - retries);
      await sleep(waitMs);
      return this.post(path, body, retries - 1);
    }

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Pixazo API error ${res.status}: ${text}`);
    }

    return res.json();
  }

  async submitAndPoll(
    submitPath: string,
    submitBody: Record<string, unknown>,
    pollConfig: PollConfig
  ): Promise<unknown> {
    // Submit the request
    const submitResult = (await this.post(submitPath, submitBody)) as Record<
      string,
      unknown
    >;

    // Build poll body from the submit result
    const pollBody: Record<string, string> = {};
    for (const [pollKey, submitKey] of Object.entries(pollConfig.pollBody)) {
      const value = getNestedValue(submitResult, submitKey);
      if (value) {
        pollBody[pollKey] = String(value);
      }
    }

    if (Object.keys(pollBody).length === 0) {
      // If no poll ID found, the response may already contain the result
      return submitResult;
    }

    // Poll for results
    const maxAttempts = pollConfig.maxAttempts ?? 60;
    const interval = pollConfig.intervalMs ?? 5000;
    const statusField = pollConfig.statusField ?? "status";
    const successValues = pollConfig.successValues ?? [
      "succeeded",
      "COMPLETED",
      "complete",
      "Success",
      "success",
    ];

    for (let i = 0; i < maxAttempts; i++) {
      await sleep(interval);

      const pollResult = (await this.post(
        pollConfig.pollUrl,
        pollBody
      )) as Record<string, unknown>;

      const status = getNestedValue(pollResult, statusField);

      if (typeof status === "string") {
        if (successValues.includes(status)) {
          return pollResult;
        }
        if (
          ["failed", "error", "FAILED", "ERROR", "Failed"].includes(status)
        ) {
          throw new Error(
            `Generation failed: ${JSON.stringify(pollResult)}`
          );
        }
      }

      // Check if result URL already exists (some endpoints don't use status field)
      if (pollConfig.resultFields) {
        for (const field of pollConfig.resultFields) {
          const val = getNestedValue(pollResult, field);
          if (val && typeof val === "string" && val.startsWith("http")) {
            return pollResult;
          }
        }
      }
    }

    throw new Error(
      `Polling timed out after ${maxAttempts * interval / 1000} seconds`
    );
  }
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Extract the output URL from a poll result */
export function extractResultUrl(
  result: unknown,
  ...fields: string[]
): string | null {
  if (!result || typeof result !== "object") return null;
  const obj = result as Record<string, unknown>;

  const allFields = [
    ...fields,
    "images.0.url",
    "video_url",
    "content.video_url",
    "audio_urls",
    "result.audio_urls",
    "audio",
    "output",
    "output.video_url",
    "image_url",
    "url",
    "data.0.url",
    "result.url",
    "result.video_url",
    "result.audio_url",
    "mesh_url",
    "model_url",
    "result",
  ];

  for (const field of allFields) {
    const val = getNestedValue(obj, field);
    // Handle string URLs directly
    if (val && typeof val === "string" && val.startsWith("http")) {
      return val;
    }
    // Handle arrays of URLs (e.g. audio_urls: ["https://..."])
    if (Array.isArray(val) && val.length > 0) {
      const first = val[0];
      if (typeof first === "string" && first.startsWith("http")) {
        return first;
      }
      // Array of objects with a url field (e.g. images: [{url: "..."}])
      if (first && typeof first === "object" && "url" in (first as object)) {
        const url = (first as Record<string, unknown>).url;
        if (typeof url === "string" && url.startsWith("http")) return url;
      }
    }
  }

  // Try to find any media URL in the top-level values
  for (const value of Object.values(obj)) {
    if (typeof value === "string" && value.startsWith("http") && (
      value.includes(".mp4") || value.includes(".mp3") || value.includes(".wav") ||
      value.includes(".png") || value.includes(".jpg") || value.includes(".jpeg") ||
      value.includes(".webp") || value.includes(".glb") || value.includes(".obj")
    )) {
      return value;
    }
  }

  return null;
}
