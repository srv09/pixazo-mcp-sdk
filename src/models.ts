export interface ModelConfig {
  id: string;
  name: string;
  bestFor: string;
  submitPath: string;
  pollPath?: string;
  /** Field name returned by submit (e.g. "request_id", "task_id", "id") */
  submitIdField?: string;
  /** Field name to send when polling (e.g. "request_id", "requestId", "task_id") */
  pollIdField?: string;
  statusField?: string;
  successValues?: string[];
  resultFields?: string[];
  /** Extra default params to include in every submit */
  extraParams?: Record<string, unknown>;
  /** If true, response is synchronous (no polling) */
  sync?: boolean;
  /** Max poll attempts */
  maxAttempts?: number;
  /** Poll interval in ms */
  intervalMs?: number;
}

// ─── HELPER: fal.ai Automate pattern ────────────────────────────
function falAutomate(
  id: string,
  name: string,
  bestFor: string,
  apiPath: string,
  apiName: string,
  extra?: Partial<ModelConfig>
): ModelConfig {
  return {
    id,
    name,
    bestFor,
    submitPath: `/${apiPath}/v1/${apiName}-request`,
    pollPath: `/${apiPath}/v1/${apiName}-request-result`,
    submitIdField: "request_id",
    pollIdField: "request_id",
    ...extra,
  };
}

// ─── HELPER: Replicate pattern ──────────────────────────────────
function replicate(
  id: string,
  name: string,
  bestFor: string,
  apiPath: string,
  modelPath: string,
  extra?: Partial<ModelConfig>
): ModelConfig {
  return {
    id,
    name,
    bestFor,
    submitPath: `/${apiPath}/v1/${modelPath}/generate`,
    pollPath: `/${apiPath}/v1/${modelPath}/prediction`,
    submitIdField: "prediction_id",
    pollIdField: "prediction_id",
    ...extra,
  };
}

// ═══════════════════════════════════════════════════════════════
// IMAGE GENERATION — 52 Models
// ═══════════════════════════════════════════════════════════════

export const IMAGE_MODELS: ModelConfig[] = [
  // --- fal.ai legacy ---
  {
    id: "flux-dev",
    name: "Flux Dev",
    bestFor: "High-quality general images",
    submitPath: "/flux-dev/v1/dev/textToImage",
    pollPath: "/flux-dev-polling/v1/dev/getFluxDevStatus",
    submitIdField: "request_id",
    pollIdField: "requestId",
    resultFields: ["images.0.url"],
    extraParams: {
      image_size: "landscape_16_9",
      num_inference_steps: 28,
      guidance_scale: 3.5,
      num_images: 1,
      output_format: "jpeg",
    },
  },
  {
    id: "flux-pro",
    name: "Flux Pro",
    bestFor: "Premium image quality",
    submitPath: "/flux-pro/v1/pro/textToImage",
    pollPath: "/flux-pro-polling/v1/pro/getFluxProStatus",
    submitIdField: "request_id",
    pollIdField: "requestId",
    resultFields: ["images.0.url"],
    extraParams: {
      image_size: "landscape_16_9",
      num_inference_steps: 28,
      guidance_scale: 3.5,
      num_images: 1,
      output_format: "jpeg",
    },
  },
  {
    id: "flux-general",
    name: "Flux General",
    bestFor: "General-purpose Flux generation",
    submitPath: "/flux-general/v1/flux-general/generateTextToImageRequest",
    pollPath: "/flux-general-polling/v1/flux-general/getStatus",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
  {
    id: "flux-pro-1.1-ultra",
    name: "Flux Pro 1.1 Ultra",
    bestFor: "Ultra premium Flux quality",
    submitPath: "/pro1.1/v1/pro1.1ultra/generateRequest",
    sync: true,
  },
  {
    id: "hunyuan-image",
    name: "Hunyuan Image",
    bestFor: "Tencent Hunyuan image generation",
    submitPath: "/hunyuan-image/v1/hunyuan-image/generateRequest",
    pollPath: "/hunyuan-image/v1/hunyuan-image/getResult",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
  {
    id: "nano-banana",
    name: "Nano Banana",
    bestFor: "Fast general images",
    submitPath: "/nano-banana/v1/nano-banana/generateTextToImageRequest",
    pollPath: "/nano-banana-polling/v1/nano-banana/getStatus",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },

  // --- SeedDream (Pixazo flagship) ---
  falAutomate("seedream-4.5", "SeedDream 4.5", "Pixazo default — high quality images", "seedream-4-5-text-to-image", "seedream-4-5-text-to-image"),

  // --- fal.ai Automate ---
  falAutomate("auraflow", "AuraFlow v0.3", "AuraFlow image generation", "auraflow-v0-3-512", "auraflow-v0-3"),
  falAutomate("flux-2-pro", "Flux 2 Pro T2I", "Latest Flux generation", "flux-2-pro-text-to-image-799", "flux-2-pro-text-to-image"),
  falAutomate("flux-2-pro-i2i", "Flux 2 Pro I2I", "Flux 2 Pro image-to-image", "flux-2-pro-image-to-image-866", "flux-2-pro-image-to-image"),
  falAutomate("flux-2-pro-t2i-trainer", "Flux 2 Pro T2I Trainer", "Flux 2 Pro with training", "flux-2-pro-text-to-image-trainer-712", "flux-2-pro-text-to-image-trainer"),
  falAutomate("flux-2-pro-i2i-trainer", "Flux 2 Pro I2I Trainer", "Flux 2 Pro I2I with training", "flux-2-pro-image-to-image-trainer-831", "flux-2-pro-image-to-image-trainer"),
  falAutomate("gpt-image", "GPT Image 1.5", "GPT-powered image generation", "gpt-image-1-5-api-923", "gpt-image-1-5-api"),
  falAutomate("grok-imagine", "Grok Imagine", "xAI image generation", "grok-imagine-api-641", "grok-imagine-api"),
  falAutomate("kandinsky-5", "Kandinsky 5.0 Pro", "Kandinsky image generation", "kandinsky-5-0-pro-953", "kandinsky-5-0-pro"),
  falAutomate("kling-o1-image", "Kling O1 Image", "Kling AI image generation", "kling-o1-image-208", "kling-o1-image"),
  falAutomate("longcat-image", "LongCat Image", "Long-context image generation", "longcat-image-498", "longcat-image"),
  falAutomate("nano-banana-pro", "Nano Banana Pro", "Premium fast images", "nano-banana-pro-770", "nano-banana-pro"),
  falAutomate("qwen-image-layered", "Qwen Image Layered", "Layered image generation", "qwen-image-layered", "qwen-image-layered"),
  falAutomate("recraft-v3", "Recraft V3", "Recraft image generation", "recraft-v3-860", "recraft-v3"),
  falAutomate("recraft-v4", "Recraft V4", "Enhanced Recraft generation", "recraft-v4-normal", "recraft-v4-normal"),
  falAutomate("recraft-v4-pro", "Recraft V4 Pro", "Professional design images", "recraft-v4-pro", "recraft-v4-pro"),
  falAutomate("seedream-5", "Seedream 5.0 Lite", "ByteDance image generation", "seedream-5-0-lite-text-to-image", "seedream-5-0-lite-text-to-image"),
  falAutomate("seedream-5-edit", "Seedream 5.0 Edit", "ByteDance image editing", "seedream-5-0-lite-edit", "seedream-5-0-lite-edit"),

  // --- Replicate ---
  replicate("nano-banana-2", "Nano Banana 2", "Updated Nano Banana model", "nano-banana-2", "nano-banana-2"),
  replicate("flux-fill-dev", "Flux Fill Dev", "Flux inpainting/fill", "flux-fill-dev", "flux-fill"),
  replicate("sticker-maker", "Sticker Maker", "AI sticker generation", "sticker", "sticker-maker"),
  replicate("studio-ghibli", "Studio Ghibli", "Ghibli-style art generation", "studio-ghibli", "studio-ghibli"),
  replicate("reve-image-edit", "Reve Image Edit", "Reve image editing", "reve-image", "reve-edit"),
  replicate("reve-image-remix", "Reve Image Remix", "Reve image remixing", "reve-image", "reve-remix"),
  replicate("qwen-edit-plus-lora", "Qwen Edit Plus Lora", "Qwen image edit with LoRA", "qwen-image-edit-plus", "qwen-image-edit-plus-lora"),

  // --- Ideogram (synchronous) ---
  {
    id: "ideogram-v2",
    name: "Ideogram V2",
    bestFor: "Excellent text in images",
    submitPath: "/ideogramV_2/v1/generate",
    sync: true,
  },
  {
    id: "ideogram-v2-turbo",
    name: "Ideogram V2 Turbo",
    bestFor: "Fast text in images",
    submitPath: "/ideogramV_2_Turbo/v1/generate",
    sync: true,
  },

  // --- Stable Diffusion family (sync/CF Workers) ---
  {
    id: "stable-diffusion-3.5",
    name: "Stable Diffusion 3.5 Large",
    bestFor: "Free, fast generation",
    submitPath: "/sd3-5/v1/r-sd-3-5-large",
    sync: true,
    extraParams: {
      aspect_ratio: "16:9",
      cfg: 4.5,
      steps: 40,
      output_format: "webp",
      output_quality: 90,
      prompt_strength: 0.85,
    },
  },
  {
    id: "stable-diffusion-3",
    name: "Stable Diffusion 3",
    bestFor: "SD3 image generation",
    submitPath: "/sd3/v1/getData",
    sync: true,
    extraParams: { steps: 28, cfg: 3.5, aspect_ratio: "1:1", output_format: "webp" },
  },
  {
    id: "sdxl-base",
    name: "SDXL Base 1.0",
    bestFor: "SDXL base model",
    submitPath: "/getImage/v1/getSDXLImage",
    sync: true,
  },
  {
    id: "sdxl-lightning",
    name: "SDXL Lightning",
    bestFor: "Ultra-fast SDXL generation",
    submitPath: "/sdxl_lightning/getImage/v1/getSDXLImage",
    sync: true,
  },
  {
    id: "sdxl-turbo",
    name: "SDXL Turbo V2",
    bestFor: "Turbo-speed SDXL",
    submitPath: "/sdxlTurbo/v1/getData",
    sync: true,
  },
  {
    id: "flux-schnell",
    name: "Flux Schnell",
    bestFor: "Fast Flux generation",
    submitPath: "/flux-1-schnell/v1/getData",
    sync: true,
  },
  {
    id: "flux-schnell-replicate",
    name: "Flux Schnell (Replicate)",
    bestFor: "Flux Schnell via Replicate",
    submitPath: "/black-forest-labs/v1/getData",
    sync: true,
  },
  {
    id: "dreamshaper",
    name: "Dreamshaper 8-lcm",
    bestFor: "Dreamshaper artistic images",
    submitPath: "/dreamshaper/v1/getDreamshaperImage",
    sync: true,
  },
  {
    id: "flawless",
    name: "Flawless",
    bestFor: "Flawless image generation",
    submitPath: "/flawless-api/v1/AppyText2Image",
    sync: true,
  },
  {
    id: "flux-2-dev",
    name: "Flux 2 Dev",
    bestFor: "Flux 2 development model",
    submitPath: "/flux-2-dev/v1/generateT2I",
    sync: true,
  },
  {
    id: "flux-2-klein",
    name: "Flux 2 Klein 4B",
    bestFor: "Lightweight Flux model",
    submitPath: "/flux-2-klein-4b/v1/generateImage",
    sync: true,
  },
  {
    id: "pixelforge-image",
    name: "Pixelforge Image",
    bestFor: "Qwen-powered image generation",
    submitPath: "/pixelforge-image/v1/qwen_image_gen/serve_image",
    sync: true,
  },

  // --- Alibaba Cloud ---
  {
    id: "qwen-image",
    name: "Qwen Image",
    bestFor: "Multi-modal image gen/edit",
    submitPath: "/qwen-image/v1/generateMultimodeTextToImageRequest",
    pollPath: "/qwen-image/v1/getMultimodeTextToImageResult",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
  {
    id: "wan-t2i",
    name: "Wan T2I",
    bestFor: "WAN text-to-image",
    submitPath: "/wan-t2i/v1/generateTextToImageRequest",
    pollPath: "/wan-t2i-polling/v1/getTextToImageResult",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
  {
    id: "wan-2.5-image",
    name: "Wan 2.5 Image",
    bestFor: "WAN 2.5 image generation",
    submitPath: "/wan-image-2-5/v1/generateTextToImage2-5Request",
    sync: true,
  },

  // --- MiniMax ---
  {
    id: "minimax-image",
    name: "MiniMax Image",
    bestFor: "MiniMax text-to-image",
    submitPath: "/image-generation/v1/t2i",
    sync: true,
  },

  // --- Google ---
  {
    id: "nano-banana-async",
    name: "Nano Banana Async",
    bestFor: "Async Nano Banana generation",
    submitPath: "/nano-banana-async/v1/nano-banana-text-to-image",
    pollPath: "/nano-banana-async/v1/nano-banana-image-result",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
  {
    id: "nano-banana-pro-async",
    name: "Nano Banana Pro Async",
    bestFor: "Async premium Nano Banana",
    submitPath: "/nano-banana-pro-async/v1/nano-banana-pro-text-to-image",
    pollPath: "/nano-banana-pro-async/v1/nano-banana-pro-image-result",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
];

// ═══════════════════════════════════════════════════════════════
// IMAGE EDITING — 7 Models
// ═══════════════════════════════════════════════════════════════

export const IMAGE_EDITING_MODELS: ModelConfig[] = [
  falAutomate("bria-rmbg", "BRIA RMBG 2.0", "Background removal", "bria-rmbg-2-0-682", "bria-rmbg-2-0"),
  replicate("crystal-upscaler", "Crystal Upscaler", "Image upscaling", "upscaler", "crystal-upscaler"),
  replicate("face-sticker", "Face Sticker", "Face to sticker", "face-sticker", "face-to-sticker"),
  replicate("firered-edit", "FireRed Image Edit", "AI image editing", "firered-image-edit", "firered-image-edit"),
  replicate("pixelforge-relight", "Pixelforge Relighting", "Image relighting", "pixelforge-relighting-api", "relighting"),
  {
    id: "seedvr-upscale",
    name: "SeedVR Upscale",
    bestFor: "Image/video upscaling",
    submitPath: "/seedvr-upscale/v1/upscale-image/generate",
    sync: true,
  },
  {
    id: "inpainting",
    name: "SD Inpainting",
    bestFor: "Inpainting and outpainting",
    submitPath: "/inpainting/v1/getImage",
    sync: true,
  },
];

// ═══════════════════════════════════════════════════════════════
// VIDEO GENERATION — 42 Models
// ═══════════════════════════════════════════════════════════════

export const VIDEO_MODELS: ModelConfig[] = [
  // --- MiniMax/Hailuo ---
  {
    id: "hailuo",
    name: "Hailuo 2.3",
    bestFor: "Fast, reliable video",
    submitPath: "/minimax-hailuo-ai/v1/generate",
    pollPath: "/minimax-hailuo-ai-polling/v1/getStatus",
    submitIdField: "task_id",
    pollIdField: "task_id",
    statusField: "status",
    successValues: ["Success"],
    resultFields: ["video_url"],
    extraParams: { duration: 6, resolution: "1080P" },
    maxAttempts: 120,
  },
  {
    id: "hailuo-i2v",
    name: "Hailuo 2.3 I2V",
    bestFor: "Fast image-to-video",
    submitPath: "/minimax-hailuo-ai/v1/imageToVideo",
    pollPath: "/minimax-hailuo-ai-polling/v1/getStatus",
    submitIdField: "task_id",
    pollIdField: "task_id",
    statusField: "status",
    successValues: ["Success"],
    resultFields: ["video_url"],
    extraParams: { duration: 6, resolution: "1080P" },
    maxAttempts: 120,
  },

  // --- BytePlus/Seedance ---
  {
    id: "seedance-t2v",
    name: "Seedance T2V",
    bestFor: "High-quality text-to-video",
    submitPath: "/byteplus/v1/generateVideoTask",
    pollPath: "/bytedance-polling/v1/getVideoResult",
    submitIdField: "id",
    pollIdField: "task_id",
    statusField: "status",
    successValues: ["succeeded"],
    resultFields: ["content.video_url"],
    extraParams: { model: "seedance-1-0-pro-250528" },
    maxAttempts: 120,
  },
  {
    id: "seedance-i2v",
    name: "Seedance I2V",
    bestFor: "High-quality image-to-video",
    submitPath: "/byteplus/v1/generateImage2VideoTask",
    pollPath: "/bytedance-polling/v1/getVideoResult",
    submitIdField: "id",
    pollIdField: "task_id",
    statusField: "status",
    successValues: ["succeeded"],
    resultFields: ["content.video_url"],
    extraParams: { model: "seedance-1-0-lite-i2v-250428" },
    maxAttempts: 120,
  },
  {
    id: "seedance-f2v",
    name: "Seedance Frame2Video",
    bestFor: "First/last frame to video",
    submitPath: "/byteplus/v1/generateFrame2VideoTask",
    pollPath: "/bytedance-polling/v1/getVideoResult",
    submitIdField: "id",
    pollIdField: "task_id",
    statusField: "status",
    successValues: ["succeeded"],
    resultFields: ["content.video_url"],
    extraParams: { model: "seedance-1-0-lite-f2v-250428" },
    maxAttempts: 120,
  },
  {
    id: "dreamactor-motion",
    name: "DreamActor Motion Control",
    bestFor: "Motion-controlled video",
    submitPath: "/dreamactor-motion-control-api/v1/generateDreamActorTask",
    pollPath: "/dreamactor-motion-control-api/v1/getDreamActorResult",
    submitIdField: "id",
    pollIdField: "task_id",
    maxAttempts: 120,
  },

  // --- Kling family ---
  falAutomate("kling-3.0-t2v", "Kling 3.0 T2V", "Kling AI text-to-video", "kling-3-0-text-to-video-standard", "kling-3-0-text-to-video-standard", { maxAttempts: 120 }),
  falAutomate("kling-3.0-i2v", "Kling 3.0 I2V", "Kling AI image-to-video", "kling-3-0-image-to-video-standard", "kling-3-0-image-to-video-standard", { maxAttempts: 120 }),
  falAutomate("kling-avatar-v2-pro", "Kling Avatar v2 Pro", "Kling avatar/talking head", "kling-ai-avatar-v2-pro-789", "kling-ai-avatar-v2-pro", { maxAttempts: 120 }),
  falAutomate("kling-o1-edit-video", "Kling O1 Edit Video", "Video-to-video editing", "kling-o1-edit-video-video-to-video-634", "kling-o1-edit-video-video-to-video", { maxAttempts: 120 }),
  falAutomate("kling-o1-frame2video", "Kling O1 Frame2Video", "First/last frame to video", "kling-o1-first-frame-last-frame-to-video-857", "kling-o1-first-frame-last-frame-to-video", { maxAttempts: 120 }),
  falAutomate("kling-o1-ref-i2v", "Kling O1 Ref I2V", "Reference image to video", "kling-o1-reference-image-to-video-382", "kling-o1-reference-image-to-video", { maxAttempts: 120 }),
  falAutomate("kling-o1-ref-v2v", "Kling O1 Ref V2V", "Reference video to video", "kling-o1-reference-video-to-video-315", "kling-o1-reference-video-to-video", { maxAttempts: 120 }),
  falAutomate("kling-v2.6-motion", "Kling v2.6 Motion", "Motion-controlled video", "kling-video-v2-6-standard-motion-control", "kling-video-v2-6-standard-motion-control", { maxAttempts: 120 }),
  {
    id: "kling-1.6-t2v",
    name: "Kling 1.6 T2V",
    bestFor: "Kling 1.6 text-to-video",
    submitPath: "/kling-ai-video/v1/generateVideoTask",
    pollPath: "/kling-ai-polling/v1/getVideoStatus",
    submitIdField: "task_id",
    pollIdField: "task_id",
    maxAttempts: 120,
  },
  {
    id: "kling-1.6-i2v",
    name: "Kling 1.6 I2V",
    bestFor: "Kling 1.6 image-to-video",
    submitPath: "/kling-ai-video/v1/getImageToVideoTask",
    pollPath: "/kling-ai-polling/v1/getImageToVideoStatus",
    submitIdField: "task_id",
    pollIdField: "task_id",
    maxAttempts: 120,
  },

  // --- OpenAI/Sora ---
  {
    id: "sora-t2v",
    name: "Sora T2V",
    bestFor: "OpenAI text-to-video",
    submitPath: "/sora-video/v1/video/generate",
    pollPath: "/sora-video/v1/video/result",
    submitIdField: "task_id",
    pollIdField: "task_id",
    maxAttempts: 120,
  },
  {
    id: "sora-i2v",
    name: "Sora I2V",
    bestFor: "OpenAI image-to-video",
    submitPath: "/sora-video/v1/video/i2v/generate",
    pollPath: "/sora-video/v1/video/result",
    submitIdField: "task_id",
    pollIdField: "task_id",
    maxAttempts: 120,
  },

  // --- Google/Veo ---
  replicate("veo-3.1", "Veo 3.1", "Google video generation", "veo", "veo-3.1", { maxAttempts: 120 }),

  // --- Runway ---
  replicate("runway-gen4.5", "Runway gen-4.5", "Runway premium video", "runway-gen-4-5", "gen-4.5", { maxAttempts: 120 }),

  // --- LTX/Lightricks ---
  replicate("ltx-v2-pro", "LTX V2 Pro", "Lightricks video generation", "lightricks", "ltx", { maxAttempts: 120 }),
  falAutomate("ltx-2-19b", "LTX-2 19B", "Large LTX video model", "ltx-2-19b-api-513", "ltx-2-19b-api", { maxAttempts: 120 }),
  falAutomate("ltx-2-video", "LTX-2 Video", "LTX-2 video generation", "ltx-2-video-api-581", "ltx-2-video-api", { maxAttempts: 120 }),

  // --- Luma ---
  falAutomate("luma-ray2-flash-i2v", "Luma Ray 2 Flash I2V", "Luma image-to-video", "luma-dream-machine-ray-2-flash-image-to-video", "luma-dream-machine-ray-2-flash-image-to-video", { maxAttempts: 120 }),

  // --- WAN family ---
  falAutomate("wan-2.6-t2v", "WAN 2.6 T2V", "WAN text-to-video", "wan-2-6-text-to-video-569", "wan-2-6-text-to-video", { maxAttempts: 120 }),
  falAutomate("wan-2.6-i2v", "WAN 2.6 I2V", "WAN image-to-video (high fidelity)", "wan-2-6-image-to-video-477", "wan-2-6-image-to-video", { maxAttempts: 120 }),
  falAutomate("wan-2.6-i2v-flash", "WAN 2.6 I2V Flash", "Fast WAN image-to-video", "wan-2-6-image-to-video-flash-api-353", "wan-2-6-image-to-video-flash-api", { maxAttempts: 120 }),
  falAutomate("wan-2.2-animate", "WAN 2.2 Animate", "WAN animation", "wan-2-2-animate-api-524", "wan-2-2-animate-api", { maxAttempts: 120 }),
  falAutomate("pixazo-wan-i2v", "Pixazo WAN I2V", "Pixazo WAN image-to-video", "pixazo-wan-image-to-video-1763709522", "pixazo-wan-image-to-video", { maxAttempts: 120 }),
  {
    id: "wan-2.2-i2v",
    name: "WAN 2.2 I2V",
    bestFor: "WAN 2.2 image-to-video",
    submitPath: "/wan-i2v-2-2/v1/generateImageToVideoRequest",
    pollPath: "/wan-i2v-2-2-polling/v1/getStatusImageToVideo",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },
  {
    id: "wan-2.2-s2v",
    name: "WAN 2.2 S2V",
    bestFor: "Speech-to-video / lip sync",
    submitPath: "/wan2.2-s2v/v1/generateSpeechToVideoRequest",
    pollPath: "/wan2.2-s2v-polling/v1/getStatusSpeechToVideo",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },
  {
    id: "wan-2.5-t2v",
    name: "WAN 2.5 T2V",
    bestFor: "WAN 2.5 text-to-video",
    submitPath: "/wan-video-2-5/v1/generateTextToVideo2-5Request",
    pollPath: "/wan-video-2-5-polling/v1/getTextToVideo2-5Result",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },
  {
    id: "wan-2.5-i2v",
    name: "WAN 2.5 I2V",
    bestFor: "WAN 2.5 image-to-video",
    submitPath: "/wan-video-2-5/v1/generateImageToVideo2-5Request",
    pollPath: "/wan-video-2-5-polling/v1/getTextToVideo2-5Result",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },
  {
    id: "wan-t2v",
    name: "WAN T2V (Alibaba)",
    bestFor: "WAN text-to-video via Alibaba",
    submitPath: "/wan-video/v1/generateTextToVideoRequest",
    pollPath: "/wan-video-polling/v1/getTextToVideoResult",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },
  {
    id: "wan-i2v-alibaba",
    name: "WAN I2V (Alibaba)",
    bestFor: "WAN image-to-video via Alibaba",
    submitPath: "/wan-i2v/v1/generateImageToVideoRequest",
    pollPath: "/wan-i2v-polling/v1/getImageToVideoResult",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },

  // --- Higgsfield ---
  {
    id: "higgsfield-soul",
    name: "Higgsfield AI Soul",
    bestFor: "Higgsfield AI video generation",
    submitPath: "/ai-model-api/v1/generateSoul",
    pollPath: "/ai-model-api-polling/v1/getGenerationResults",
    submitIdField: "id",
    pollIdField: "id",
    maxAttempts: 120,
  },
  {
    id: "higgsfield-i2v",
    name: "Higgsfield I2V",
    bestFor: "Higgsfield image-to-video",
    submitPath: "/ai-model-api/v1/generateImageToVideoRequest",
    pollPath: "/ai-model-api-polling/v1/getGenerationResults",
    submitIdField: "id",
    pollIdField: "id",
    maxAttempts: 120,
  },

  // --- Other fal.ai Automate ---
  falAutomate("omnihuman-v1.5", "ByteDance OmniHuman v1.5", "OmniHuman video generation", "bytedance-omnihuman-v1-5-290", "bytedance-omnihuman-v1-5", { maxAttempts: 120 }),
  falAutomate("decart-lucy", "Decart Lucy Edit Video", "Fast video editing", "decart-lucy-edit-video-fast-142", "decart-lucy-edit-video-fast", { maxAttempts: 120 }),
  falAutomate("dreamactor-v2", "Dreamactor v2", "Dreamactor video gen", "dreamactor-v2-332", "dreamactor-v2", { maxAttempts: 120 }),
  falAutomate("topaz-upscale-video", "Topaz Upscale Video", "Video upscaling", "topaz-upscale-video-753", "topaz-upscale-video", { maxAttempts: 120 }),
  falAutomate("veed-fabric", "VEED Fabric 1.0", "VEED video generation", "veed-fabric-1-0-api-130", "veed-fabric-1-0-api", { maxAttempts: 120 }),
  falAutomate("veed-bg-remover", "VEED Video BG Remover", "Video background removal", "veed-video-background-remover-541", "veed-video-background-remover", { maxAttempts: 120 }),
  falAutomate("vidu-q2-pro", "Vidu Q2 Pro", "Vidu reference-to-video", "vidu-q2-reference-to-video-pro-api-454", "vidu-q2-reference-to-video-pro-api", { maxAttempts: 120 }),

  // --- Other Replicate ---
  replicate("p-video", "P Video", "P Video generation", "p-video", "p-video", { maxAttempts: 120 }),

  // --- Other ---
  {
    id: "mochi-v1",
    name: "Mochi v1",
    bestFor: "Mochi video generation",
    submitPath: "/mochi-v1-clone/v1/generateRequest",
    pollPath: "/mochi-v1-polling-clone/v1/getStatus",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },
  {
    id: "baidu-genflare",
    name: "Baidu GenFlare 2.0",
    bestFor: "Baidu video generation",
    submitPath: "/baidu-genflare-2-0-api/v1/generateImageToVideo2-5Request",
    pollPath: "/baidu-genflare-2-0-api/v1/getTextToVideoResult",
    submitIdField: "request_id",
    pollIdField: "request_id",
    maxAttempts: 120,
  },
  {
    id: "sd-video",
    name: "SD Text to Video",
    bestFor: "Stable Diffusion video",
    submitPath: "/sdxl/image-to-video/v1/image2video",
    sync: true,
    maxAttempts: 120,
  },
];

// ═══════════════════════════════════════════════════════════════
// AUDIO / MUSIC — 4 Models
// ═══════════════════════════════════════════════════════════════

export const MUSIC_MODELS: ModelConfig[] = [
  {
    id: "ace-step",
    name: "ACE Step",
    bestFor: "Songs with lyrics",
    submitPath: "/ace-step/v1/generate",
    pollPath: "/ace-step/v1/status",
    submitIdField: "task_id",
    pollIdField: "task_id",
  },
  replicate("lyria", "Lyria 2", "Instrumental music", "lyria-2", "lyria-2"),
  falAutomate("elevenlabs-music", "ElevenLabs Music", "Music and voice", "elevenlabs-music-api-368", "elevenlabs-music-api", {
    statusField: "status",
    successValues: ["COMPLETED"],
  }),
  {
    id: "tracks",
    name: "Tracks",
    bestFor: "Music generation",
    submitPath: "/tracks/v1/generate",
    pollPath: "/tracks/v1/status",
    submitIdField: "task_id",
    pollIdField: "task_id",
  },
];

// ═══════════════════════════════════════════════════════════════
// AUDIO / TTS — 9 Models
// ═══════════════════════════════════════════════════════════════

export const TTS_MODELS: ModelConfig[] = [
  {
    id: "vibe-voice",
    name: "Vibe Voice",
    bestFor: "Text-to-speech",
    submitPath: "/vibevoice/v1/vibevoice/generateRequest",
    pollPath: "/vibevoice/v1/vibevoice/getResult",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
  falAutomate("vibe-voice-realtime", "Vibe Voice Realtime 0.5B", "Fast realtime TTS", "vibevoice-realtime-0-5b-135", "vibevoice-realtime-0-5b"),
  falAutomate("chatterbox", "Chatterbox TTS", "Natural speech", "chatterbox-text-to-speech", "chatterbox-text-to-speech"),
  falAutomate("eleven-v3", "Eleven v3 Alpha", "Next-gen TTS", "eleven-v3-alpha-954", "eleven-v3-alpha"),
  falAutomate("minimax-voice-design", "MiniMax Voice Design", "Voice design/creation", "minimax-voice-design-api-363", "minimax-voice-design-api"),
  falAutomate("qwen-tts", "Qwen3 TTS 1.7B", "Qwen text-to-speech", "qwen3-tts-1-7b-api-401", "qwen3-tts-1-7b-api"),
  replicate("xtts-v2", "XTTS V2", "Voice cloning TTS", "voice-clone", "xtts-v2"),
  {
    id: "minimax-speech",
    name: "MiniMax Hailuo Speech",
    bestFor: "Speech synthesis",
    submitPath: "/minimax-hailuo-ai-music/v1/getAudio",
    pollPath: "/minimax-hailuo-ai-music/v1/getAudioResult",
    submitIdField: "task_id",
    pollIdField: "task_id",
  },
  {
    id: "minimax-voice-clone",
    name: "MiniMax Voice Cloning",
    bestFor: "Voice cloning",
    submitPath: "/voicecloning/v1/voice-clone-generate",
    sync: true,
  },
];

// ═══════════════════════════════════════════════════════════════
// 3D GENERATION — 4 Models
// ═══════════════════════════════════════════════════════════════

export const THREE_D_MODELS: ModelConfig[] = [
  falAutomate("hunyuan-3d", "Hunyuan 3D 3.0", "Image/text to 3D", "hunyuan3d-3-0-api-294", "hunyuan3d-3-0-api", { maxAttempts: 120 }),
  falAutomate("trellis-2", "Trellis 2", "Image to 3D", "trellis-2-image-to-3d", "trellis-2-image-to-3d", { maxAttempts: 120 }),
  falAutomate("tripo3d", "Tripo3D v2.5", "3D model generation", "tripo3d-v2-5-413", "tripo3d-v2-5", { maxAttempts: 120 }),
  falAutomate("hyper3d-rodin", "Hyper3D Rodin", "3D model generation", "hyper3d-rodin-259", "hyper3d-rodin", { maxAttempts: 120 }),
];

// ═══════════════════════════════════════════════════════════════
// VIRTUAL TRY-ON — 5 Models
// ═══════════════════════════════════════════════════════════════

export const TRYON_MODELS: ModelConfig[] = [
  falAutomate("fashn-vton", "Fashn Virtual Try-On", "Clothing try-on", "fashn-virtual-try-on", "fashn-virtual-try-on"),
  {
    id: "kling-vton",
    name: "Kling VTON",
    bestFor: "Kling virtual try-on",
    submitPath: "/kling-ai-vton/v1/getVirtualTryOnTask",
    pollPath: "/kling-ai-polling/v1/getVirtualTryOnStatus",
    submitIdField: "task_id",
    pollIdField: "task_id",
  },
  {
    id: "idm-vton",
    name: "IDM VTON",
    bestFor: "Virtual try-on",
    submitPath: "/idm-vton-api/v1/r-idm-vton",
    sync: true,
  },
  {
    id: "pixazo-accessories",
    name: "Pixazo Accessories VTON",
    bestFor: "Glasses/accessories try-on",
    submitPath: "/glass-virtual-try-on/v1/api/glass-virtual-tryon",
    pollPath: "/glass-virtual-try-on-polling/v1/api/glass-virtual-tryon-result",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
  {
    id: "virtual-tryon",
    name: "Virtual Tryon",
    bestFor: "General virtual try-on",
    submitPath: "/virtual-tryon/v1/r-vton",
    pollPath: "/check-image-to-video-service/v1/image-to-video-polling",
    submitIdField: "request_id",
    pollIdField: "request_id",
  },
];

// ═══════════════════════════════════════════════════════════════
// ALL MODELS (aggregated)
// ═══════════════════════════════════════════════════════════════

export const ALL_MODELS = {
  image: IMAGE_MODELS,
  editing: IMAGE_EDITING_MODELS,
  video: VIDEO_MODELS,
  music: MUSIC_MODELS,
  tts: TTS_MODELS,
  "3d": THREE_D_MODELS,
  "try-on": TRYON_MODELS,
};

export function getModelById(id: string): ModelConfig | undefined {
  for (const category of Object.values(ALL_MODELS)) {
    const model = category.find((m) => m.id === id);
    if (model) return model;
  }
  return undefined;
}

export function getModelIds(models: ModelConfig[]): string[] {
  return models.map((m) => m.id);
}
