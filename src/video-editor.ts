import { execFile } from "child_process";
import { promisify } from "util";
import { createWriteStream, mkdirSync } from "fs";
import { writeFile, unlink, readFile } from "fs/promises";
import { tmpdir, homedir } from "os";
import { join, basename, extname } from "path";
import { get as httpsGet } from "https";
import { get as httpGet } from "http";
import { IncomingMessage } from "http";

const execFileAsync = promisify(execFile);

// Output directory — mirrors what the /pixazo-agent page uses
const OUTPUT_DIR = join(homedir(), "Downloads", "remotion");

export function ensureOutputDir(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

export function outputPath(name: string): string {
  ensureOutputDir();
  return join(OUTPUT_DIR, name);
}

// ─── Download a URL to a temp file ──────────────────────────────

function downloadUrl(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const getter = url.startsWith("https") ? httpsGet : httpGet;
    getter(url, (res: IncomingMessage) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // Follow redirect
        downloadUrl(res.headers.location, dest).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download ${url}: HTTP ${res.statusCode}`));
        return;
      }
      const stream = createWriteStream(dest);
      res.pipe(stream);
      stream.on("finish", resolve);
      stream.on("error", reject);
    }).on("error", reject);
  });
}

async function downloadToTemp(url: string, suffix: string): Promise<string> {
  const dest = join(tmpdir(), `pixazo_${Date.now()}_${Math.random().toString(36).slice(2)}${suffix}`);
  await downloadUrl(url, dest);
  return dest;
}

async function cleanupFiles(files: string[]): Promise<void> {
  await Promise.allSettled(files.map((f) => unlink(f)));
}

// ─── ffmpeg runner ───────────────────────────────────────────────

async function runFfmpeg(args: string[]): Promise<void> {
  try {
    await execFileAsync("ffmpeg", ["-y", ...args]);
  } catch (err: unknown) {
    const e = err as { stderr?: string; message?: string };
    throw new Error(`ffmpeg error: ${e.stderr || e.message}`);
  }
}

// ─── Tool: Merge Videos ──────────────────────────────────────────

export interface MergeVideosOptions {
  videoUrls: string[];
  transition?: "none" | "fade" | "crossfade";
  outputName?: string;
}

export async function mergeVideos(opts: MergeVideosOptions): Promise<string> {
  const { videoUrls, transition = "none", outputName } = opts;
  if (videoUrls.length < 2) throw new Error("Need at least 2 videos to merge");

  const tempFiles: string[] = [];
  try {
    // Download all videos
    const downloaded: string[] = [];
    for (const url of videoUrls) {
      const ext = extname(new URL(url).pathname) || ".mp4";
      const tmp = await downloadToTemp(url, ext);
      downloaded.push(tmp);
      tempFiles.push(tmp);
    }

    const out = outputPath(outputName ?? `merged_${Date.now()}.mp4`);

    if (transition === "none") {
      // Simple concat using concat demuxer
      const listFile = join(tmpdir(), `pixazo_concat_${Date.now()}.txt`);
      tempFiles.push(listFile);
      const listContent = downloaded.map((f) => `file '${f}'`).join("\n");
      await writeFile(listFile, listContent);
      await runFfmpeg([
        "-f", "concat", "-safe", "0",
        "-i", listFile,
        "-c", "copy",
        out,
      ]);
    } else if (transition === "fade" || transition === "crossfade") {
      // Re-encode and apply xfade filter between clips
      // First, probe durations
      const durations = await Promise.all(
        downloaded.map((f) => getVideoDuration(f))
      );

      // Build filter complex for xfade
      const fadeDuration = 0.5; // seconds
      let filterParts: string[] = [];
      let inputs = downloaded.map((_, i) => `-i`).flatMap((flag, i) => [flag, downloaded[i]]);

      // Map inputs and chain xfade filters
      let prev = "[0:v]";
      let offset = durations[0] - fadeDuration;

      for (let i = 1; i < downloaded.length; i++) {
        const next = `[v${i}]`;
        const isLast = i === downloaded.length - 1;
        const out_label = isLast ? "[vout]" : next;
        const xfadeType = transition === "crossfade" ? "dissolve" : "fade";
        filterParts.push(
          `${prev}[${i}:v]xfade=transition=${xfadeType}:duration=${fadeDuration}:offset=${offset.toFixed(3)}${out_label}`
        );
        prev = out_label;
        if (i < downloaded.length - 1) {
          offset += durations[i] - fadeDuration;
        }
      }

      // Audio concat
      const audioConcat = downloaded.map((_, i) => `[${i}:a]`).join("") +
        `concat=n=${downloaded.length}:v=0:a=1[aout]`;
      filterParts.push(audioConcat);

      const filterComplex = filterParts.join(";");

      await runFfmpeg([
        ...inputs,
        "-filter_complex", filterComplex,
        "-map", "[vout]",
        "-map", "[aout]",
        "-c:v", "libx264",
        "-c:a", "aac",
        "-movflags", "+faststart",
        out,
      ]);
    }

    return out;
  } finally {
    await cleanupFiles(tempFiles);
  }
}

// ─── Tool: Trim Video ────────────────────────────────────────────

export interface TrimVideoOptions {
  videoUrl: string;
  startSeconds: number;
  endSeconds: number;
  outputName?: string;
}

export async function trimVideo(opts: TrimVideoOptions): Promise<string> {
  const { videoUrl, startSeconds, endSeconds, outputName } = opts;
  if (endSeconds <= startSeconds) throw new Error("endSeconds must be greater than startSeconds");

  const ext = extname(new URL(videoUrl).pathname) || ".mp4";
  const tmpIn = await downloadToTemp(videoUrl, ext);
  try {
    const out = outputPath(outputName ?? `trimmed_${Date.now()}.mp4`);
    const duration = endSeconds - startSeconds;
    await runFfmpeg([
      "-ss", String(startSeconds),
      "-i", tmpIn,
      "-t", String(duration),
      "-c", "copy",
      out,
    ]);
    return out;
  } finally {
    await cleanupFiles([tmpIn]);
  }
}

// ─── Tool: Add Audio to Video ────────────────────────────────────

export interface AddAudioOptions {
  videoUrl: string;
  audioUrl: string;
  /** Replace original audio (default: true). false = mix both. */
  replaceAudio?: boolean;
  outputName?: string;
}

export async function addAudioToVideo(opts: AddAudioOptions): Promise<string> {
  const { videoUrl, audioUrl, replaceAudio = true, outputName } = opts;

  const videoExt = extname(new URL(videoUrl).pathname) || ".mp4";
  const audioExt = extname(new URL(audioUrl).pathname) || ".mp3";
  const [tmpVideo, tmpAudio] = await Promise.all([
    downloadToTemp(videoUrl, videoExt),
    downloadToTemp(audioUrl, audioExt),
  ]);

  try {
    const out = outputPath(outputName ?? `with_audio_${Date.now()}.mp4`);
    const videoDuration = await getVideoDuration(tmpVideo);

    if (replaceAudio) {
      await runFfmpeg([
        "-i", tmpVideo,
        "-i", tmpAudio,
        "-map", "0:v",
        "-map", "1:a",
        "-c:v", "copy",
        "-c:a", "aac",
        "-t", String(videoDuration),
        "-shortest",
        out,
      ]);
    } else {
      // Mix original audio with new audio
      await runFfmpeg([
        "-i", tmpVideo,
        "-i", tmpAudio,
        "-filter_complex", "[0:a][1:a]amix=inputs=2:duration=first[aout]",
        "-map", "0:v",
        "-map", "[aout]",
        "-c:v", "copy",
        "-c:a", "aac",
        out,
      ]);
    }

    return out;
  } finally {
    await cleanupFiles([tmpVideo, tmpAudio]);
  }
}

// ─── Tool: Create Slideshow ──────────────────────────────────────

export interface CreateSlideshowOptions {
  imageUrls: string[];
  /** Seconds per slide */
  slideDurationSeconds?: number;
  transition?: "none" | "fade" | "crossfade";
  /** Optional audio URL to add as background */
  audioUrl?: string;
  fps?: number;
  outputName?: string;
}

export async function createSlideshow(opts: CreateSlideshowOptions): Promise<string> {
  const {
    imageUrls,
    slideDurationSeconds = 3,
    transition = "fade",
    audioUrl,
    fps = 30,
    outputName,
  } = opts;

  if (imageUrls.length < 1) throw new Error("Need at least 1 image");

  const tempFiles: string[] = [];
  try {
    // Download images
    const downloaded: string[] = [];
    for (const url of imageUrls) {
      const ext = extname(new URL(url).pathname) || ".jpg";
      const tmp = await downloadToTemp(url, ext);
      downloaded.push(tmp);
      tempFiles.push(tmp);
    }

    const out = outputPath(outputName ?? `slideshow_${Date.now()}.mp4`);

    if (transition === "none") {
      // Simple: loop each image for slideDurationSeconds
      const listFile = join(tmpdir(), `pixazo_slides_${Date.now()}.txt`);
      tempFiles.push(listFile);
      const listContent = downloaded
        .map((f) => `file '${f}'\nduration ${slideDurationSeconds}`)
        .join("\n");
      await writeFile(listFile, listContent);

      const args = [
        "-f", "concat", "-safe", "0",
        "-i", listFile,
        "-vf", `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=${fps}`,
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
      ];

      if (audioUrl) {
        const audioExt = extname(new URL(audioUrl).pathname) || ".mp3";
        const tmpAudio = await downloadToTemp(audioUrl, audioExt);
        tempFiles.push(tmpAudio);
        args.push("-i", tmpAudio, "-c:a", "aac", "-shortest");
      }

      args.push(out);
      await runFfmpeg(args);
    } else {
      // Fade/crossfade between slides using xfade
      const fadeDuration = 0.5;
      const inputs = downloaded.flatMap((f) => ["-loop", "1", "-t", String(slideDurationSeconds), "-i", f]);

      // Scale filter for each input
      const scaledLabels = downloaded.map((_, i) =>
        `[${i}:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=${fps},format=yuv420p[s${i}]`
      );

      // Chain xfade
      let prev = "[s0]";
      const xfadeParts: string[] = [];
      let offset = slideDurationSeconds - fadeDuration;
      const xfadeType = transition === "crossfade" ? "dissolve" : "fade";

      for (let i = 1; i < downloaded.length; i++) {
        const isLast = i === downloaded.length - 1;
        const outLabel = isLast ? "[vout]" : `[x${i}]`;
        xfadeParts.push(
          `${prev}[s${i}]xfade=transition=${xfadeType}:duration=${fadeDuration}:offset=${offset.toFixed(3)}${outLabel}`
        );
        prev = outLabel;
        offset += slideDurationSeconds - fadeDuration;
      }

      const filterParts = [...scaledLabels, ...xfadeParts];
      const finalLabel = downloaded.length === 1 ? "[s0]" : "[vout]";
      const filterComplex = filterParts.join(";") + (downloaded.length === 1 ? `;[s0]copy[vout]` : "");

      const args: string[] = [
        ...inputs,
        "-filter_complex", filterComplex,
        "-map", finalLabel,
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
      ];

      if (audioUrl) {
        const audioExt = extname(new URL(audioUrl).pathname) || ".mp3";
        const tmpAudio = await downloadToTemp(audioUrl, audioExt);
        tempFiles.push(tmpAudio);
        args.push("-i", tmpAudio, "-map", `${downloaded.length}:a`, "-c:a", "aac", "-shortest");
      }

      args.push(out);
      await runFfmpeg(args);
    }

    return out;
  } finally {
    await cleanupFiles(tempFiles);
  }
}

// ─── Tool: Add Text Overlay ──────────────────────────────────────

export interface AddTextOverlayOptions {
  videoUrl: string;
  text: string;
  position?: "top" | "center" | "bottom";
  /** "intro" = first N seconds, "outro" = last N seconds, "full" = entire video */
  placement?: "intro" | "outro" | "full";
  durationSeconds?: number;
  fontSize?: number;
  fontColor?: string;
  backgroundColor?: string;
  outputName?: string;
}

export async function addTextOverlay(opts: AddTextOverlayOptions): Promise<string> {
  const {
    videoUrl,
    text,
    position = "center",
    placement = "intro",
    durationSeconds = 3,
    fontSize = 64,
    fontColor = "white",
    backgroundColor = "black@0.5",
    outputName,
  } = opts;

  const ext = extname(new URL(videoUrl).pathname) || ".mp4";
  const tmpIn = await downloadToTemp(videoUrl, ext);

  try {
    const out = outputPath(outputName ?? `text_overlay_${Date.now()}.mp4`);
    const videoDuration = await getVideoDuration(tmpIn);

    // Escape special chars in text for ffmpeg drawtext
    const safeText = text.replace(/'/g, "\u2019").replace(/:/g, "\\:").replace(/\\/g, "\\\\");

    // Y position
    const yPos =
      position === "top" ? "50" :
      position === "bottom" ? "h-th-50" :
      "(h-th)/2";

    // Time enable expression
    const enableExpr =
      placement === "intro" ? `between(t,0,${durationSeconds})` :
      placement === "outro" ? `between(t,${Math.max(0, videoDuration - durationSeconds)},${videoDuration})` :
      `between(t,0,${videoDuration})`;

    const drawtext = [
      `drawtext=text='${safeText}'`,
      `fontsize=${fontSize}`,
      `fontcolor=${fontColor}`,
      `box=1`,
      `boxcolor=${backgroundColor}`,
      `boxborderw=10`,
      `x=(w-tw)/2`,
      `y=${yPos}`,
      `enable='${enableExpr}'`,
    ].join(":");

    await runFfmpeg([
      "-i", tmpIn,
      "-vf", drawtext,
      "-c:v", "libx264",
      "-c:a", "copy",
      "-movflags", "+faststart",
      out,
    ]);

    return out;
  } finally {
    await cleanupFiles([tmpIn]);
  }
}

// ─── Helper: get video duration via ffprobe ──────────────────────

async function getVideoDuration(filePath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      filePath,
    ]);
    const dur = parseFloat(stdout.trim());
    return isNaN(dur) ? 5 : dur;
  } catch {
    return 5; // fallback
  }
}
