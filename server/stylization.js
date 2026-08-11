/**
 * Stylization providers — image-to-image anime/comic transfer.
 * Keys stay on the server only.
 */

function toDataUri(imageBase64) {
  if (!imageBase64) {
    return '';
  }
  if (String(imageBase64).startsWith('data:')) {
    return String(imageBase64);
  }
  return `data:image/jpeg;base64,${imageBase64}`;
}

function clampStrength(v, fallback = 0.45) {
  const n = Number(v);
  if (!Number.isFinite(n)) {
    return fallback;
  }
  return Math.min(0.55, Math.max(0.35, n));
}

async function urlToDataUri(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download stylized image (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const contentType = res.headers.get('content-type') || 'image/jpeg';
  return `data:${contentType};base64,${buf.toString('base64')}`;
}

function extractUrl(output) {
  if (typeof output === 'string') {
    return output;
  }
  if (Array.isArray(output) && output[0]) {
    const first = output[0];
    if (typeof first === 'string') {
      return first;
    }
    if (first && typeof first.url === 'function') {
      return String(first.url());
    }
    if (first && typeof first.url === 'string') {
      return first.url;
    }
  }
  if (output && typeof output.url === 'string') {
    return output.url;
  }
  return null;
}

class ReplicateProvider {
  constructor(token) {
    this.name = 'replicate';
    this.token = token;
    this.strength = clampStrength(process.env.REPLICATE_STRENGTH);
    this.model =
      process.env.REPLICATE_MODEL || 'black-forest-labs/flux-dev';
  }

  async stylize(imageBase64, style = 'anime') {
    if (!this.token) {
      throw new Error('REPLICATE_API_TOKEN missing');
    }
    let Replicate;
    try {
      Replicate = require('replicate');
    } catch {
      throw new Error('replicate package not installed');
    }
    const client = new Replicate({auth: this.token});
    const image = toDataUri(imageBase64);
    const styleHint =
      style === 'comic'
        ? 'western comic book style, bold outlines, halftone accents'
        : 'japanese anime style, soft cel shading, expressive linework';
    const prompt = `anime comic illustration, clean ink lines, cel shading, vibrant colors, same composition and pose, keep framing identical, ${styleHint}`;

    const output = await client.run(this.model, {
      input: {
        prompt,
        image,
        input_image: image,
        strength: this.strength,
        prompt_strength: this.strength,
        guidance: 7,
        guidance_scale: 7,
        num_inference_steps: 28,
        negative_prompt:
          'photorealistic, blurry, deformed, changed pose, different background layout',
        output_format: 'jpg',
      },
    });

    const url = extractUrl(output);
    if (!url) {
      throw new Error('Replicate returned no image');
    }
    return url.startsWith('data:') ? url : urlToDataUri(url);
  }
}

class FalProvider {
  constructor(apiKey) {
    this.name = 'fal';
    this.apiKey = apiKey;
    this.strength = clampStrength(process.env.FAL_STRENGTH);
    this.endpoint =
      process.env.FAL_MODEL_ENDPOINT ||
      'https://fal.run/fal-ai/flux/dev/image-to-image';
  }

  async stylize(imageBase64, style = 'anime') {
    if (!this.apiKey) {
      throw new Error('FAL_KEY missing');
    }
    const image_url = toDataUri(imageBase64);
    const styleHint =
      style === 'comic'
        ? 'western comic book style, bold outlines'
        : 'japanese anime style, soft cel shading';
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Key ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image_url,
        prompt: `anime comic illustration, clean ink lines, cel shading, same composition and pose, ${styleHint}`,
        strength: this.strength,
        num_inference_steps: 28,
        guidance_scale: 7,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`fal.ai error ${res.status}: ${body.slice(0, 300)}`);
    }
    const json = await res.json();
    const url = json?.images?.[0]?.url || json?.image?.url;
    if (!url) {
      throw new Error('fal.ai returned no image');
    }
    return urlToDataUri(url);
  }
}

/**
 * Free-tier fallback (no API key): Pollinations image-to-image.
 * Best-effort — composition preservation varies.
 */
class PollinationsProvider {
  constructor() {
    this.name = 'pollinations';
    this.strength = clampStrength(process.env.POLLINATIONS_STRENGTH, 0.4);
  }

  async stylize(imageBase64, style = 'anime') {
    const dataUri = toDataUri(imageBase64);
    const prompt =
      style === 'comic'
        ? 'comic book illustration same scene same pose'
        : 'anime illustration cel shading same scene same pose keep framing';
    const url =
      `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
      `?model=flux&width=768&height=768&nologo=true&enhance=true` +
      `&image=${encodeURIComponent(dataUri)}` +
      `&strength=${this.strength}`;

    // Pollinations can reject huge data-URIs — try once; caller may fall through
    const res = await fetch(url, {
      headers: {Accept: 'image/*'},
    });
    if (!res.ok) {
      throw new Error(`Pollinations failed (${res.status})`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) {
      throw new Error('Pollinations returned non-image');
    }
    return `data:${contentType};base64,${buf.toString('base64')}`;
  }
}

function createStylizationProvider() {
  const choice = String(process.env.STYLIZATION_PROVIDER || 'auto').toLowerCase();
  if (choice === 'fal') {
    return new FalProvider(process.env.FAL_KEY || '');
  }
  if (choice === 'replicate') {
    return new ReplicateProvider(process.env.REPLICATE_API_TOKEN || '');
  }
  if (choice === 'pollinations') {
    return new PollinationsProvider();
  }
  // auto: prefer paid keys, else free fallback
  if (process.env.REPLICATE_API_TOKEN) {
    return new ReplicateProvider(process.env.REPLICATE_API_TOKEN);
  }
  if (process.env.FAL_KEY) {
    return new FalProvider(process.env.FAL_KEY);
  }
  return new PollinationsProvider();
}

module.exports = {
  createStylizationProvider,
  ReplicateProvider,
  FalProvider,
  PollinationsProvider,
};
