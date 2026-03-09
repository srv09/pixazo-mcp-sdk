#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { PixazoClient, extractResultUrl } from "./client.js";
import {
  IMAGE_MODELS,
  IMAGE_EDITING_MODELS,
  VIDEO_MODELS,
  MUSIC_MODELS,
  TTS_MODELS,
  THREE_D_MODELS,
  TRYON_MODELS,
  ALL_MODELS,
  type ModelConfig,
} from "./models.js";

const API_KEY = process.env.PIXAZO_API_KEY;

function getClient(): PixazoClient {
  if (!API_KEY) {
    throw new Error(
      "PIXAZO_API_KEY environment variable is not set. Get your free API key at https://api-console.pixazo.ai/api_keys"
    );
  }
  return new PixazoClient(API_KEY);
}

/** Generic handler: submit request using model config, poll if async, return result */
async function runModel(
  client: PixazoClient,
  model: ModelConfig,
  body: Record<string, unknown>
): Promise<unknown> {
  const submitBody = { ...body, ...(model.extraParams || {}) };

  if (model.sync || !model.pollPath) {
    return client.post(model.submitPath, submitBody);
  }

  return client.submitAndPoll(model.submitPath, submitBody, {
    pollUrl: model.pollPath,
    pollBody: { [model.pollIdField || "request_id"]: model.submitIdField || "request_id" },
    statusField: model.statusField,
    successValues: model.successValues,
    resultFields: model.resultFields,
    maxAttempts: model.maxAttempts ?? 60,
    intervalMs: model.intervalMs ?? 5000,
  });
}

function findModel(models: ModelConfig[], id: string): ModelConfig {
  const m = models.find((m) => m.id === id);
  if (!m) throw new Error(`Model "${id}" not found`);
  return m;
}

function modelEnum(models: ModelConfig[]): [string, ...string[]] {
  return models.map((m) => m.id) as [string, ...string[]];
}

function modelList(models: ModelConfig[]): string {
  return models.map((m) => `${m.id}: ${m.name}`).join(", ");
}

// ─── Server ─────────────────────────────────────────────────────

const server = new McpServer({
  name: "pixazo",
  version: "1.1.0",
});

// ═══════════════════════════════════════════════════════════════
// IMAGE GENERATION — 52 Models
// ═══════════════════════════════════════════════════════════════

server.tool(
  "generate_image",
  `Generate an image from a text prompt. ${IMAGE_MODELS.length} models available including Flux, Recraft, Ideogram, Stable Diffusion, GPT Image, Grok, Nano Banana, SDXL, and more.`,
  {
    prompt: z.string().describe("Text description of the image to generate"),
    model: z
      .enum(modelEnum(IMAGE_MODELS))
      .default("flux-dev")
      .describe(`Model to use. Options: ${modelList(IMAGE_MODELS)}`),
    image_url: z
      .string()
      .optional()
      .describe("Source image URL (for image-to-image models like flux-2-pro-i2i, flux-fill-dev)"),
    style: z
      .string()
      .optional()
      .describe("Style type for Ideogram (GENERAL, REALISTIC, DESIGN, RENDER_3D, ANIME)"),
  },
  { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async ({ prompt, model: modelId, image_url, style }) => {
    const client = getClient();
    const model = findModel(IMAGE_MODELS, modelId);

    // Build request body based on model type
    const body: Record<string, unknown> = { prompt };
    if (image_url) body.image_url = image_url;

    // Special body format for Ideogram
    if (modelId.startsWith("ideogram")) {
      const ideogramModelMap: Record<string, string> = {
        "ideogram-v2": "V_2",
        "ideogram-v2-turbo": "V_2_TURBO",
      };
      const ideogramBody: Record<string, unknown> = {
        image_request: {
          prompt,
          model: ideogramModelMap[modelId] ?? "V_2",
          style_type: style || "GENERAL",
        },
      };
      const result = await client.post(model.submitPath, ideogramBody);
      const url = extractResultUrl(result);
      return {
        content: [{
          type: "text" as const,
          text: url
            ? `Image generated successfully!\n\n${url}`
            : `Generation complete.\n${JSON.stringify(result, null, 2)}`,
        }],
      };
    }

    const result = await runModel(client, model, body);
    const url = extractResultUrl(result);
    return {
      content: [{
        type: "text" as const,
        text: url
          ? `Image generated successfully!\n\n${url}`
          : `Generation complete.\n${JSON.stringify(result, null, 2)}`,
      }],
    };
  }
);

// ═══════════════════════════════════════════════════════════════
// IMAGE EDITING — 7 Models
// ═══════════════════════════════════════════════════════════════

server.tool(
  "edit_image",
  `Edit, upscale, remove background, relight, or transform images. ${IMAGE_EDITING_MODELS.length} models: BRIA background removal, Crystal Upscaler, SeedVR, FireRed edit, relighting, face-to-sticker, inpainting.`,
  {
    image_url: z.string().describe("URL of the image to edit"),
    prompt: z.string().optional().describe("Edit instruction or description"),
    model: z
      .enum(modelEnum(IMAGE_EDITING_MODELS))
      .default("bria-rmbg")
      .describe(`Editing model. Options: ${modelList(IMAGE_EDITING_MODELS)}`),
  },
  { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async ({ image_url, prompt, model: modelId }) => {
    const client = getClient();
    const model = findModel(IMAGE_EDITING_MODELS, modelId);

    const body: Record<string, unknown> = { image_url };
    if (prompt) body.prompt = prompt;
    // Some models use "image" instead of "image_url"
    if (["crystal-upscaler", "face-sticker", "firered-edit", "pixelforge-relight", "seedvr-upscale"].includes(modelId)) {
      body.image = image_url;
      delete body.image_url;
    }

    const result = await runModel(client, model, body);
    const url = extractResultUrl(result);
    return {
      content: [{
        type: "text" as const,
        text: url
          ? `Image edited successfully!\n\n${url}`
          : `Complete.\n${JSON.stringify(result, null, 2)}`,
      }],
    };
  }
);

// ═══════════════════════════════════════════════════════════════
// VIDEO GENERATION — 42 Models
// ═══════════════════════════════════════════════════════════════

server.tool(
  "generate_video",
  `Generate videos from text, images, or other videos. ${VIDEO_MODELS.length} models including Hailuo, Seedance, Kling (1.6/3.0/O1), Sora, Veo 3.1, Runway gen-4.5, WAN (2.2/2.5/2.6), LTX, Luma Ray 2, Mochi, VEED, Vidu, Higgsfield, and more.`,
  {
    prompt: z.string().describe("Text description of the video to generate"),
    model: z
      .enum(modelEnum(VIDEO_MODELS))
      .default("hailuo")
      .describe(`Model to use. Options: ${modelList(VIDEO_MODELS)}`),
    image_url: z
      .string()
      .optional()
      .describe("Source image URL (for image-to-video models)"),
    video_url: z
      .string()
      .optional()
      .describe("Source video URL (for video-to-video models like kling-o1-edit-video)"),
    first_frame: z
      .string()
      .optional()
      .describe("First frame image URL (for frame-to-video models)"),
    last_frame: z
      .string()
      .optional()
      .describe("Last frame image URL (for frame-to-video models)"),
    audio_url: z
      .string()
      .optional()
      .describe("Audio URL for lip-sync (for wan-2.2-s2v)"),
    duration: z
      .number()
      .optional()
      .describe("Video duration in seconds"),
    resolution: z
      .string()
      .optional()
      .describe("Video resolution (e.g. 720P, 1080P)"),
  },
  { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async ({ prompt, model: modelId, image_url, video_url, first_frame, last_frame, audio_url, duration, resolution }) => {
    const client = getClient();
    const model = findModel(VIDEO_MODELS, modelId);

    const body: Record<string, unknown> = { prompt };
    if (image_url) body.image_url = image_url;
    if (video_url) body.video_url = video_url;
    if (first_frame) body.first_frame = first_frame;
    if (last_frame) body.last_frame = last_frame;
    if (audio_url) body.audio_url = audio_url;
    if (duration !== undefined) body.duration = duration;
    if (resolution) body.resolution = resolution;

    // Special body for Hailuo I2V
    if (modelId === "hailuo-i2v" && image_url) {
      body.first_frame_image = image_url;
      delete body.image_url;
    }

    // Special body for Seedance T2V (uses "text" not "prompt")
    if (modelId === "seedance-t2v") {
      body.text = prompt;
      delete body.prompt;
    }

    // Special body for Seedance I2V
    if (modelId === "seedance-i2v" && image_url) {
      body.content = [
        { type: "text", text: prompt },
        { type: "image_url", image_url },
      ];
      delete body.prompt;
      delete body.image_url;
    }

    // Special body for Seedance F2V
    if (modelId === "seedance-f2v") {
      body.text = prompt;
      delete body.prompt;
    }

    // Special body for WAN S2V
    if (modelId === "wan-2.2-s2v") {
      if (image_url) body.image_url = image_url;
      if (audio_url) body.audio_url = audio_url;
    }

    const result = await runModel(client, model, body);
    const url = extractResultUrl(result);
    return {
      content: [{
        type: "text" as const,
        text: url
          ? `Video generated successfully!\n\n${url}`
          : `Generation complete.\n${JSON.stringify(result, null, 2)}`,
      }],
    };
  }
);

// ═══════════════════════════════════════════════════════════════
// MUSIC GENERATION — 4 Models
// ═══════════════════════════════════════════════════════════════

server.tool(
  "generate_music",
  `Generate music or songs. ${MUSIC_MODELS.length} models: ACE Step (songs with lyrics), Lyria 2 (instrumental), ElevenLabs Music, Tracks.`,
  {
    prompt: z
      .string()
      .describe("Music description: style, mood, instruments, tempo"),
    model: z
      .enum(modelEnum(MUSIC_MODELS))
      .default("lyria")
      .describe(`Model to use. Options: ${modelList(MUSIC_MODELS)}`),
    lyrics: z
      .string()
      .optional()
      .describe("Song lyrics with [verse], [chorus], [bridge] tags (ACE Step only)"),
    duration: z
      .number()
      .optional()
      .describe("Duration in seconds (ACE Step only)"),
    bpm: z
      .number()
      .optional()
      .describe("Tempo in beats per minute (ACE Step only)"),
    instrumental: z
      .boolean()
      .optional()
      .describe("Instrumental only, no vocals (ACE Step only)"),
  },
  { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async ({ prompt, model: modelId, lyrics, duration, bpm, instrumental }) => {
    const client = getClient();
    const model = findModel(MUSIC_MODELS, modelId);

    const body: Record<string, unknown> = { prompt };
    if (lyrics) body.lyrics = lyrics;
    if (duration !== undefined) body.duration = duration;
    if (bpm !== undefined) body.bpm = bpm;
    if (instrumental) body.instrumental = true;

    // ACE Step can be sync or async
    if (modelId === "ace-step") {
      let result = (await client.post(model.submitPath, body)) as Record<string, unknown>;

      if (result.task_id && result.status !== "success") {
        const maxAttempts = 60;
        for (let i = 0; i < maxAttempts; i++) {
          await new Promise((r) => setTimeout(r, 5000));
          result = (await client.post("/ace-step/v1/status", {
            task_id: result.task_id,
          })) as Record<string, unknown>;
          if (result.status === "success" || result.status === "succeeded") break;
          if (result.status === "failed" || result.status === "error") {
            throw new Error(`Song generation failed: ${JSON.stringify(result)}`);
          }
        }
      }

      const url = extractResultUrl(result);
      return {
        content: [{
          type: "text" as const,
          text: url
            ? `Music generated successfully!\n\n${url}`
            : `Complete.\n${JSON.stringify(result, null, 2)}`,
        }],
      };
    }

    // ElevenLabs uses output_format param
    if (modelId === "elevenlabs-music") {
      body.output_format = "mp3_44100_128";
    }

    const result = await runModel(client, model, body);
    const url = extractResultUrl(result);
    return {
      content: [{
        type: "text" as const,
        text: url
          ? `Music generated successfully!\n\n${url}`
          : `Complete.\n${JSON.stringify(result, null, 2)}`,
      }],
    };
  }
);

// ═══════════════════════════════════════════════════════════════
// TEXT TO SPEECH — 9 Models
// ═══════════════════════════════════════════════════════════════

server.tool(
  "text_to_speech",
  `Convert text to speech or clone voices. ${TTS_MODELS.length} models: Vibe Voice, Chatterbox, ElevenLabs v3, MiniMax Speech, MiniMax Voice Cloning, Qwen TTS, XTTS V2 voice cloning, and more.`,
  {
    text: z.string().describe("Text to convert to speech"),
    model: z
      .enum(modelEnum(TTS_MODELS))
      .default("vibe-voice")
      .describe(`TTS model. Options: ${modelList(TTS_MODELS)}`),
    voice_url: z
      .string()
      .optional()
      .describe("Audio URL of voice to clone (for XTTS V2 and MiniMax Voice Cloning)"),
  },
  { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async ({ text, model: modelId, voice_url }) => {
    const client = getClient();
    const model = findModel(TTS_MODELS, modelId);

    const body: Record<string, unknown> = { text };
    if (voice_url) body.voice_url = voice_url;

    const result = await runModel(client, model, body);
    const url = extractResultUrl(result);
    return {
      content: [{
        type: "text" as const,
        text: url
          ? `Speech generated successfully!\n\n${url}`
          : `Complete.\n${JSON.stringify(result, null, 2)}`,
      }],
    };
  }
);

// ═══════════════════════════════════════════════════════════════
// 3D GENERATION — 4 Models
// ═══════════════════════════════════════════════════════════════

server.tool(
  "generate_3d_model",
  `Generate 3D models from text or images. ${THREE_D_MODELS.length} models: Hunyuan 3D 3.0, Trellis 2, Tripo3D v2.5, Hyper3D Rodin.`,
  {
    prompt: z.string().describe("Description of the 3D object to generate"),
    model: z
      .enum(modelEnum(THREE_D_MODELS))
      .default("hunyuan-3d")
      .describe(`3D model. Options: ${modelList(THREE_D_MODELS)}`),
    image_url: z
      .string()
      .optional()
      .describe("Reference image URL for image-to-3D"),
  },
  { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async ({ prompt, model: modelId, image_url }) => {
    const client = getClient();
    const model = findModel(THREE_D_MODELS, modelId);

    const body: Record<string, unknown> = { prompt };
    if (image_url) body.image_url = image_url;

    const result = await runModel(client, model, body);
    const url = extractResultUrl(result);
    return {
      content: [{
        type: "text" as const,
        text: url
          ? `3D model generated successfully!\n\n${url}`
          : `Complete.\n${JSON.stringify(result, null, 2)}`,
      }],
    };
  }
);

// ═══════════════════════════════════════════════════════════════
// VIRTUAL TRY-ON — 5 Models
// ═══════════════════════════════════════════════════════════════

server.tool(
  "virtual_try_on",
  `Virtual clothing and accessories try-on. ${TRYON_MODELS.length} models: Fashn VTON, Kling VTON, IDM VTON, Pixazo Accessories, Virtual Tryon.`,
  {
    person_image_url: z.string().describe("URL of the person/model image"),
    clothing_image_url: z.string().describe("URL of the clothing/garment/accessory image"),
    model: z
      .enum(modelEnum(TRYON_MODELS))
      .default("fashn-vton")
      .describe(`Try-on model. Options: ${modelList(TRYON_MODELS)}`),
  },
  { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
  async ({ person_image_url, clothing_image_url, model: modelId }) => {
    const client = getClient();
    const model = findModel(TRYON_MODELS, modelId);

    let body: Record<string, unknown>;

    switch (modelId) {
      case "idm-vton":
        body = { human_img: person_image_url, garm_img: clothing_image_url };
        break;
      case "kling-vton":
        body = { model_image: person_image_url, dress_image: clothing_image_url };
        break;
      default:
        body = { model_image: person_image_url, garment_image: clothing_image_url };
        break;
    }

    const result = await runModel(client, model, body);
    const url = extractResultUrl(result);
    return {
      content: [{
        type: "text" as const,
        text: url
          ? `Virtual try-on complete!\n\n${url}`
          : `Complete.\n${JSON.stringify(result, null, 2)}`,
      }],
    };
  }
);

// ═══════════════════════════════════════════════════════════════
// LIST MODELS
// ═══════════════════════════════════════════════════════════════

server.tool(
  "list_models",
  "List all available Pixazo AI models organized by category",
  {
    category: z
      .enum(["all", "image", "editing", "video", "music", "tts", "3d", "try-on"])
      .default("all")
      .describe("Filter by category"),
  },
  { readOnlyHint: true, destructiveHint: false },
  async ({ category }) => {
    const categories = category === "all" ? Object.keys(ALL_MODELS) : [category];
    let output = "# Available Pixazo Models\n\n";
    let totalCount = 0;

    for (const cat of categories) {
      const catModels = ALL_MODELS[cat as keyof typeof ALL_MODELS];
      if (!catModels) continue;
      totalCount += catModels.length;
      output += `## ${cat.charAt(0).toUpperCase() + cat.slice(1)} (${catModels.length} models)\n\n`;
      output += "| Model | ID | Best For |\n|---|---|---|\n";
      for (const m of catModels) {
        output += `| ${m.name} | \`${m.id}\` | ${m.bestFor} |\n`;
      }
      output += "\n";
    }

    output += `**Total: ${totalCount} models**\n`;

    return {
      content: [{ type: "text" as const, text: output }],
    };
  }
);

// ─── START SERVER ───────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
