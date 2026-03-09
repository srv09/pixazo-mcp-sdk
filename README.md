# Pixazo MCP Server

A **Model Context Protocol (MCP)** server that allows AI assistants like **Claude**, **Cursor**, and other MCP-compatible tools to generate **images, videos, music, speech, and 3D models** using the **Pixazo API**.

**One API key → Access to 127+ AI models**

Images • Videos • Music • Speech • 3D • Virtual Try-On

---

# What is MCP?

**Model Context Protocol (MCP)** allows AI assistants to connect to external tools and APIs.

This MCP server enables AI assistants to call **Pixazo's media generation APIs**, allowing them to generate images, videos, music, speech, and 3D models directly from chat.

---

# How It Works

```
AI Assistant (Claude, Cursor, etc.)
            │
            ▼
      Pixazo MCP Server
            │
            ▼
         Pixazo API
            │
            ▼
      127+ AI Models
```

1. The AI assistant sends a request to the **Pixazo MCP server**
2. The server calls the **Pixazo API**
3. Pixazo runs the request using one of its AI models
4. The generated result is returned to the assistant

---

# Features

Pixazo provides access to **127+ AI models** across multiple categories.

## Image Generation

Generate images using models like:

* Flux
* Recraft
* Ideogram
* Stable Diffusion
* GPT Image
* Grok
* SDXL
* Dreamshaper
* Hunyuan
* Kandinsky
* Seedream

---

## Image Editing

Edit or enhance images with:

* Background removal
* Image upscaling
* Relighting
* Inpainting
* Face-to-sticker

---

## Video Generation

Generate videos using models like:

* Hailuo
* Kling
* Sora
* Veo
* Runway
* WAN
* Luma
* Mochi
* Vidu
* Dreamactor
* OmniHuman

Supported modes:

* Text → Video
* Image → Video
* Frame → Video
* Video Editing
* Lip Sync

---

## Music Generation

Generate songs or instrumental music.

* ACE Step (lyrics + music)
* Lyria 2
* ElevenLabs Music
* Tracks

---

## Text To Speech

Convert text into natural speech.

* Vibe Voice
* ElevenLabs v3
* XTTS V2
* MiniMax Speech
* Qwen TTS

---

## 3D Model Generation

Create 3D models from images or text.

* Hunyuan 3D
* Trellis 2
* Tripo3D
* Hyper3D Rodin

---

## Virtual Try-On

AI clothing and accessories try-on.

* Fashn
* Kling VTON
* IDM
* Pixazo Accessories
* Virtual Try-On

---

# Quick Start

## Option 1: Easy Setup (Recommended)

Download and run the setup script:

```bash
curl -fsSL https://raw.githubusercontent.com/Pixazo/pixazo-mcp-sdk/main/setup.js | node
```

This will:
- Install the Pixazo MCP server
- Prompt for your API key
- Configure Claude Desktop automatically

## Option 2: Manual Setup

### 1. Get Your API Key

Create a free API key:

https://api-console.pixazo.ai/api_keys

---

### 2. Install

Install globally:

```bash
npm install -g pixazo-mcp-sdk
```

Or run with **npx**:

```bash
npx pixazo-mcp-sdk
```

---

### 3. Configure Claude Desktop

Add Pixazo MCP to your Claude Desktop configuration.

#### macOS

```
~/Library/Application Support/Claude/claude_desktop_config.json
```

#### Windows

```
%APPDATA%\Claude\claude_desktop_config.json
```

Add the following configuration:

```json
{
  "mcpServers": {
    "pixazo": {
      "command": "npx",
      "args": ["-y", "pixazo-mcp-sdk"],
      "env": {
        "PIXAZO_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

---

## 4. Restart Claude Desktop

Restart Claude Desktop and Pixazo tools will become available automatically.

---

# Available Tools

| Tool              | Description                                  |
| ----------------- | -------------------------------------------- |
| generate_image    | Generate images from text or images          |
| edit_image        | Remove background, upscale, relight, inpaint |
| generate_video    | Text/image to video generation               |
| generate_music    | Create music or songs                        |
| text_to_speech    | Convert text to speech                       |
| generate_3d_model | Generate 3D models                           |
| virtual_try_on    | Try clothing or accessories                  |
| list_models       | List available AI models                     |

---

# Usage Examples

Once configured, simply ask your AI assistant.

Generate image

```
Generate an image of a sunset over a mountain lake using Flux Pro
```

Create video

```
Create a video of a cat playing piano using Hailuo
```

Generate music

```
Make a summer pop song with upbeat vibes
```

Animate image

```
Animate this image into a video with gentle camera motion
```

Remove background

```
Remove the background from this image
```

Text to speech

```
Convert this text to speech using Vibe Voice
```

Generate 3D model

```
Create a 3D model of a medieval sword
```

Virtual try-on

```
Show what this dress looks like on this person
```

---

# Privacy

Pixazo MCP connects to the **Pixazo API** to process requests.

Key points:

* Only prompts, image URLs, and parameters are sent to Pixazo
* No user data is stored locally
* API keys are stored locally in your AI client configuration
* Generated media is hosted on Pixazo infrastructure
* No analytics or tracking code is included

Full privacy policy:

https://pixazo.ai/privacy-policy

---

# Support

GitHub Issues

https://github.com/Pixazo/pixazo-mcp-sdk/issues

Pixazo Support

https://pixazo.ai/support

---

# Development

Clone repository

```bash
git clone https://github.com/Pixazo/pixazo-mcp-sdk.git
cd pixazo-mcp-sdk
```

Install dependencies

```bash
npm install
```

Build project

```bash
npm run build
```

Run locally

```bash
PIXAZO_API_KEY=your-key node dist/index.js
```

---

# Local Development with Claude Desktop

Use your local build in Claude Desktop:

```json
{
  "mcpServers": {
    "pixazo": {
      "command": "node",
      "args": ["/path/to/pixazo-mcp-sdk/dist/index.js"],
      "env": {
        "PIXAZO_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

---

# License

MIT
