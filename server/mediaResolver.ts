import { execFile } from "node:child_process";
import dns from "node:dns/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import net from "node:net";
import path from "node:path";
import { Readable } from "node:stream";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export type ResolvedMediaKind = "video" | "image";

export interface ResolvedMediaItem {
  kind: ResolvedMediaKind;
  streamUrl: string;
  fallbackStreamUrl?: string;
  audioStreamUrl?: string;
  mimeType?: string;
  width?: number;
  height?: number;
}

export interface ResolveResponse {
  platform: string;
  title: string;
  watermarkFree: boolean;
  items: ResolvedMediaItem[];
}

interface StreamEntry {
  url: string;
  headers: Record<string, string>;
  createdAt: number;
}

const STREAM_TTL_MS = 30 * 60 * 1000;
const MAX_STREAM_ENTRIES = 120;
const streamStore = new Map<string, StreamEntry>();

function pruneStreamStore(): void {
  const now = Date.now();
  for (const [id, entry] of streamStore.entries()) {
    if (now - entry.createdAt > STREAM_TTL_MS) {
      streamStore.delete(id);
    }
  }
  while (streamStore.size > MAX_STREAM_ENTRIES) {
    const oldestKey = streamStore.keys().next().value;
    if (oldestKey) streamStore.delete(oldestKey);
    else break;
  }
}

function registerStream(
  url: string,
  headers: Record<string, string> = {}
): string {
  pruneStreamStore();
  const id = crypto.randomUUID();
  streamStore.set(id, { url, headers, createdAt: Date.now() });
  return `/api/stream/${id}`;
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("::ffff:")) {
      return isPrivateIp(lower.slice(7));
    }
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
    if (lower.startsWith("fe80")) return true;
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported");
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local")) {
    throw new Error("Local/private hosts are blocked");
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private IP addresses are blocked");
    return parsed;
  }
  const records = await dns.lookup(host, { all: true });
  if (records.length === 0) throw new Error("Hostname could not be resolved");
  for (const rec of records) {
    if (isPrivateIp(rec.address)) {
      throw new Error("Target resolves to a private IP address");
    }
  }
  return parsed;
}

async function safeFetch(
  rawUrl: string,
  init: RequestInit = {},
  maxRedirects = 5
): Promise<Response> {
  let currentUrl = rawUrl;
  for (let i = 0; i <= maxRedirects; i++) {
    const validated = await assertPublicHttpUrl(currentUrl);
    const res = await fetch(validated.toString(), {
      ...init,
      redirect: "manual",
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return res;
      currentUrl = new URL(loc, validated).toString();
      continue;
    }
    return res;
  }
  throw new Error("Too many redirects");
}

function detectPlatform(urlStr: string): string {
  const host = new URL(urlStr).hostname.toLowerCase();
  if (host.includes("tiktok.com")) return "TikTok";
  if (host.includes("instagram.com")) return "Instagram";
  if (host.includes("youtube.com") || host.includes("youtu.be")) return "YouTube";
  if (host === "x.com" || host.endsWith(".x.com") || host.includes("twitter.com"))
    return "X / Twitter";
  if (host.includes("pinterest.") || host === "pin.it") return "Pinterest";
  if (host.includes("reddit.com") || host === "redd.it" || host === "v.redd.it" || host === "i.redd.it")
    return "Reddit";
  if (host.includes("threads.net") || host.includes("threads.com")) return "Threads";
  if (host.includes("vk.com") || host.includes("vkvideo.ru")) return "VK";
  if (host.includes("facebook.com") || host === "fb.watch") return "Facebook";
  return host.replace(/^www\./, "");
}

function ytDlpPath(): string {
  return path.resolve(process.cwd(), ".venv/bin/yt-dlp");
}

interface YtDlpFormat {
  url?: string;
  ext?: string;
  vcodec?: string;
  acodec?: string;
  protocol?: string;
  format_id?: string;
  format_note?: string;
  width?: number;
  height?: number;
  tbr?: number;
  http_headers?: Record<string, string>;
  cookies?: string;
}

interface YtDlpInfo {
  title?: string;
  fulltitle?: string;
  extractor_key?: string;
  url?: string;
  ext?: string;
  width?: number;
  height?: number;
  http_headers?: Record<string, string>;
  cookies?: string;
  formats?: YtDlpFormat[];
  entries?: YtDlpInfo[];
}

function buildHeadersFromYtDlp(
  fmtHeaders?: Record<string, string>,
  cookies?: string
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (fmtHeaders) {
    for (const [k, v] of Object.entries(fmtHeaders)) {
      if (v) headers[k] = v;
    }
  }
  if (cookies) {
    const cookiePairs = cookies
      .split(";")
      .map((part) => part.trim())
      .filter(
        (part) =>
          part.includes("=") &&
          !/^(Domain|Path|Expires|Max-Age|SameSite)=/i.test(part)
      );
    if (cookiePairs.length > 0) {
      headers["Cookie"] = cookiePairs.join("; ");
    }
  }
  return headers;
}

function scoreVideoFormat(f: YtDlpFormat): number {
  let score = 0;
  const vcodec = (f.vcodec || "").toLowerCase();
  const ext = (f.ext || "").toLowerCase();
  if (ext === "mp4") score += 400;
  else if (ext === "webm") score += 250;
  if (vcodec.startsWith("avc") || vcodec.includes("h264")) score += 500;
  else if (vcodec.startsWith("vp9") || vcodec.startsWith("vp09")) score += 320;
  else if (vcodec.startsWith("av01")) score += 120;
  else if (vcodec.includes("h265") || vcodec.includes("hev1") || vcodec.includes("bytevc")) score -= 200;

  const h = f.height || 0;
  if (h > 0 && h <= 1080) score += h * 0.25;
  else if (h > 1080) score += 200;
  return score;
}

async function resolveWithYtDlp(urlStr: string): Promise<ResolveResponse | null> {
  const bin = ytDlpPath();
  const args = [
    "--js-runtimes",
    `node:${process.execPath}`,
    "--no-warnings",
    "--no-playlist",
    "-J",
    urlStr,
  ];
  let stdout = "";
  try {
    const res = await execFileAsync(bin, args, {
      timeout: 25000,
      maxBuffer: 12 * 1024 * 1024,
    });
    stdout = res.stdout;
  } catch {
    return null;
  }
  if (!stdout.trim()) return null;

  let info = JSON.parse(stdout) as YtDlpInfo;
  if (info.entries && info.entries.length > 0) {
    info = info.entries[0];
  }

  const formats = (info.formats || []).filter((f) => {
    if (!f.url) return false;
    const proto = (f.protocol || "").toLowerCase();
    if (proto !== "http" && proto !== "https") return false;
    const note = (f.format_note || "").toLowerCase();
    const fid = (f.format_id || "").toLowerCase();
    if (note.includes("watermarked") || fid === "download") return false;
    return true;
  });

  const muxed = formats
    .filter(
      (f) =>
        f.vcodec &&
        f.vcodec !== "none" &&
        f.acodec &&
        f.acodec !== "none"
    )
    .sort((a, b) => scoreVideoFormat(b) - scoreVideoFormat(a));

  if (muxed.length > 0 && muxed[0].url) {
    const best = muxed[0];
    const headers = buildHeadersFromYtDlp(
      best.http_headers || info.http_headers,
      best.cookies || info.cookies
    );
    return {
      platform: detectPlatform(urlStr),
      title: info.title || info.fulltitle || detectPlatform(urlStr),
      watermarkFree: true,
      items: [
        {
          kind: "video",
          streamUrl: registerStream(best.url!, headers),
          width: best.width,
          height: best.height,
        },
      ],
    };
  }

  const videoOnly = formats
    .filter((f) => f.vcodec && f.vcodec !== "none")
    .sort((a, b) => scoreVideoFormat(b) - scoreVideoFormat(a));
  const audioOnly = formats
    .filter((f) => (!f.vcodec || f.vcodec === "none") && f.acodec && f.acodec !== "none")
    .sort((a, b) => (b.tbr || 0) - (a.tbr || 0));

  if (videoOnly.length > 0 && videoOnly[0].url) {
    const bestV = videoOnly[0];
    const vHeaders = buildHeadersFromYtDlp(
      bestV.http_headers || info.http_headers,
      bestV.cookies || info.cookies
    );
    let audioStreamUrl: string | undefined;
    if (audioOnly.length > 0 && audioOnly[0].url) {
      const bestA = audioOnly[0];
      audioStreamUrl = registerStream(
        bestA.url!,
        buildHeadersFromYtDlp(
          bestA.http_headers || info.http_headers,
          bestA.cookies || info.cookies
        )
      );
    }
    return {
      platform: detectPlatform(urlStr),
      title: info.title || info.fulltitle || detectPlatform(urlStr),
      watermarkFree: true,
      items: [
        {
          kind: "video",
          streamUrl: registerStream(bestV.url!, vHeaders),
          audioStreamUrl,
          width: bestV.width,
          height: bestV.height,
        },
      ],
    };
  }

  if (info.url && (info.url.startsWith("http://") || info.url.startsWith("https://"))) {
    const headers = buildHeadersFromYtDlp(info.http_headers, info.cookies);
    return {
      platform: detectPlatform(urlStr),
      title: info.title || detectPlatform(urlStr),
      watermarkFree: true,
      items: [
        {
          kind: "video",
          streamUrl: registerStream(info.url, headers),
          width: info.width,
          height: info.height,
        },
      ],
    };
  }

  return null;
}

async function resolveTikTok(urlStr: string): Promise<ResolveResponse | null> {
  try {
    const apiUrl = `https://www.tikwm.com/api/?url=${encodeURIComponent(urlStr)}&hd=1`;
    const res = await fetch(apiUrl, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      code?: number;
      data?: {
        title?: string;
        hdplay?: string;
        play?: string;
        images?: string[];
      };
    };
    if (json.code !== 0 || !json.data) return null;

    if (Array.isArray(json.data.images) && json.data.images.length > 0) {
      return {
        platform: "TikTok",
        title: json.data.title || "TikTok Photo Slideshow",
        watermarkFree: true,
        items: json.data.images.map((imgUrl) => ({
          kind: "image",
          streamUrl: registerStream(imgUrl, { "User-Agent": USER_AGENT }),
        })),
      };
    }

    const h264Url = json.data.play;
    const hdUrl = json.data.hdplay;
    const primaryUrl = h264Url || hdUrl;
    if (primaryUrl) {
      const headers = {
        "User-Agent": USER_AGENT,
        Referer: "https://www.tikwm.com/",
      };
      return {
        platform: "TikTok",
        title: json.data.title || "TikTok Video",
        watermarkFree: true,
        items: [
          {
            kind: "video",
            streamUrl: registerStream(primaryUrl, headers),
            fallbackStreamUrl:
              hdUrl && hdUrl !== primaryUrl
                ? registerStream(hdUrl, headers)
                : undefined,
          },
        ],
      };
    }
  } catch {
    // Fall through to yt-dlp
  }
  return null;
}

async function resolveTwitter(urlStr: string): Promise<ResolveResponse | null> {
  try {
    const parsed = new URL(urlStr);
    const match = parsed.pathname.match(/\/([^/]+)\/status\/(\d+)/);
    if (!match) return null;
    const apiUrl = `https://api.fxtwitter.com/${match[1]}/status/${match[2]}`;
    const res = await fetch(apiUrl, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      code?: number;
      tweet?: {
        text?: string;
        media?: {
          all?: Array<{
            type?: string;
            url?: string;
            width?: number;
            height?: number;
          }>;
        };
      };
    };
    const mediaList = json.tweet?.media?.all;
    if (!Array.isArray(mediaList) || mediaList.length === 0) return null;

    const items: ResolvedMediaItem[] = [];
    for (const item of mediaList) {
      if (!item.url) continue;
      const isVid = item.type === "video" || item.type === "gif";
      items.push({
        kind: isVid ? "video" : "image",
        streamUrl: registerStream(item.url, { "User-Agent": USER_AGENT }),
        width: item.width,
        height: item.height,
      });
    }
    if (items.length > 0) {
      return {
        platform: "X / Twitter",
        title: json.tweet?.text?.slice(0, 80) || "X Post",
        watermarkFree: true,
        items,
      };
    }
  } catch {
    // Fall through to yt-dlp
  }
  return null;
}

async function resolveReddit(urlStr: string): Promise<ResolveResponse | null> {
  try {
    const parsed = new URL(urlStr);
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    const jsonUrl = `${parsed.origin}${cleanPath}.json`;
    const res = await safeFetch(jsonUrl, {
      headers: { "User-Agent": "GlyphFlow/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      data?: {
        children?: Array<{
          data?: {
            title?: string;
            url?: string;
            is_video?: boolean;
            secure_media?: { reddit_video?: { fallback_url?: string } };
            media_metadata?: Record<string, { s?: { u?: string; gif?: string } }>;
            preview?: { images?: Array<{ source?: { url?: string } }> };
          };
        }>;
      };
    }>;
    const post = data?.[0]?.data?.children?.[0]?.data;
    if (!post) return null;

    if (post.is_video && post.secure_media?.reddit_video?.fallback_url) {
      const vidUrl = post.secure_media.reddit_video.fallback_url.replace(/&amp;/g, "&");
      return {
        platform: "Reddit",
        title: post.title || "Reddit Video",
        watermarkFree: true,
        items: [
          {
            kind: "video",
            streamUrl: registerStream(vidUrl, { "User-Agent": USER_AGENT }),
          },
        ],
      };
    }

    if (post.media_metadata) {
      const imgs: ResolvedMediaItem[] = [];
      for (const meta of Object.values(post.media_metadata)) {
        const raw = meta?.s?.u || meta?.s?.gif;
        if (raw) {
          imgs.push({
            kind: "image",
            streamUrl: registerStream(raw.replace(/&amp;/g, "&"), {
              "User-Agent": USER_AGENT,
            }),
          });
        }
      }
      if (imgs.length > 0) {
        return {
          platform: "Reddit",
          title: post.title || "Reddit Gallery",
          watermarkFree: true,
          items: imgs,
        };
      }
    }

    const directImg = post.url && /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(post.url)
      ? post.url
      : post.preview?.images?.[0]?.source?.url?.replace(/&amp;/g, "&");

    if (directImg) {
      return {
        platform: "Reddit",
        title: post.title || "Reddit Image",
        watermarkFree: true,
        items: [
          {
            kind: "image",
            streamUrl: registerStream(directImg, { "User-Agent": USER_AGENT }),
          },
        ],
      };
    }
  } catch {
    // Fall through
  }
  return null;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x3D;/g, "=")
    .replace(/&#39;/g, "'");
}

function extractMetaContent(html: string, property: string): string | null {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i"),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return decodeHtmlEntities(m[1]);
  }
  return null;
}

async function resolveInstagramEmbedOrMeta(urlStr: string): Promise<ResolveResponse | null> {
  const parsed = new URL(urlStr);
  const match = parsed.pathname.match(/\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if (!match) return null;
  const shortcode = match[2];
  try {
    const embedUrl = `https://www.instagram.com/${match[1]}/${shortcode}/embed/captioned/`;
    const res = await safeFetch(embedUrl, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) {
      const html = await res.text();
      const videoMatch = html.match(/"video_url":"(https:[^"]+)"/);
      if (videoMatch?.[1]) {
        const cleanVideo = videoMatch[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/");
        return {
          platform: "Instagram",
          title: `Instagram ${shortcode}`,
          watermarkFree: true,
          items: [
            {
              kind: "video",
              streamUrl: registerStream(cleanVideo, { "User-Agent": USER_AGENT }),
            },
          ],
        };
      }
      const imgMatches = [...html.matchAll(/class="EmbeddedMediaImage"[^>]+src="([^"]+)"/g)];
      const displayUrls = [...html.matchAll(/"display_url":"(https:[^"]+)"/g)].map((m) =>
        m[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/")
      );
      const ogImg = extractMetaContent(html, "og:image");
      const candidates = [
        ...displayUrls,
        ...imgMatches.map((m) => decodeHtmlEntities(m[1])),
      ];
      if (candidates.length === 0 && ogImg) candidates.push(ogImg);
      if (candidates.length > 0) {
        return {
          platform: "Instagram",
          title: `Instagram ${shortcode}`,
          watermarkFree: true,
          items: Array.from(new Set(candidates)).map((u) => ({
            kind: "image",
            streamUrl: registerStream(u, { "User-Agent": USER_AGENT }),
          })),
        };
      }
    }
  } catch {
    // Fall through
  }
  return null;
}

async function resolveDirectOrOpenGraph(urlStr: string): Promise<ResolveResponse | null> {
  const res = await safeFetch(urlStr, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,image/*,video/*,*/*;q=0.8",
    },
    signal: AbortSignal.timeout(12000),
  });

  const ct = (res.headers.get("content-type") || "").toLowerCase();
  if (ct.startsWith("image/")) {
    await res.body?.cancel();
    return {
      platform: detectPlatform(urlStr),
      title: path.basename(new URL(res.url || urlStr).pathname) || "Image",
      watermarkFree: true,
      items: [
        {
          kind: "image",
          streamUrl: registerStream(res.url || urlStr, { "User-Agent": USER_AGENT }),
          mimeType: ct,
        },
      ],
    };
  }
  if (ct.startsWith("video/")) {
    await res.body?.cancel();
    return {
      platform: detectPlatform(urlStr),
      title: path.basename(new URL(res.url || urlStr).pathname) || "Video",
      watermarkFree: true,
      items: [
        {
          kind: "video",
          streamUrl: registerStream(res.url || urlStr, { "User-Agent": USER_AGENT }),
          mimeType: ct,
        },
      ],
    };
  }

  if (!ct.includes("html")) {
    await res.body?.cancel();
    return null;
  }

  const html = await res.text();
  const title =
    extractMetaContent(html, "og:title") ||
    extractMetaContent(html, "twitter:title") ||
    detectPlatform(urlStr);

  const ogVideo =
    extractMetaContent(html, "og:video:secure_url") ||
    extractMetaContent(html, "og:video:url") ||
    extractMetaContent(html, "og:video") ||
    extractMetaContent(html, "twitter:player:stream");

  if (ogVideo && (ogVideo.includes(".mp4") || ogVideo.includes("video"))) {
    const absVideo = new URL(ogVideo, res.url || urlStr).toString();
    return {
      platform: detectPlatform(urlStr),
      title,
      watermarkFree: true,
      items: [
        {
          kind: "video",
          streamUrl: registerStream(absVideo, {
            "User-Agent": USER_AGENT,
            Referer: res.url || urlStr,
          }),
        },
      ],
    };
  }

  // For Pinterest, upgrade pinimg resize path to originals if possible
  let ogImage =
    extractMetaContent(html, "og:image:secure_url") ||
    extractMetaContent(html, "og:image") ||
    extractMetaContent(html, "twitter:image");

  if (ogImage) {
    let absImg = new URL(ogImage, res.url || urlStr).toString();
    if (absImg.includes("i.pinimg.com/")) {
      const origUrl = absImg.replace(/i\.pinimg\.com\/\d+x\//, "i.pinimg.com/originals/");
      if (origUrl !== absImg) {
        try {
          const probe = await safeFetch(origUrl, {
            method: "HEAD",
            headers: { "User-Agent": USER_AGENT },
            signal: AbortSignal.timeout(4000),
          });
          await probe.body?.cancel();
          if (probe.ok) absImg = origUrl;
        } catch {
          // Keep original working og:image resolution
        }
      }
    }
    return {
      platform: detectPlatform(urlStr),
      title,
      watermarkFree: true,
      items: [
        {
          kind: "image",
          streamUrl: registerStream(absImg, {
            "User-Agent": USER_AGENT,
            Referer: res.url || urlStr,
          }),
        },
      ],
    };
  }

  return null;
}

export async function resolveSocialMediaUrl(rawUrl: string): Promise<ResolveResponse> {
  const normalized = rawUrl.trim();
  const parsed = await assertPublicHttpUrl(normalized);
  const host = parsed.hostname.toLowerCase();

  // 1. Check direct CDN image/video URLs fast via HEAD/GET sniff
  if (/\.(mp4|webm|mov|m4v|jpg|jpeg|png|webp|gif)(\?|$)/i.test(parsed.pathname)) {
    const direct = await resolveDirectOrOpenGraph(normalized);
    if (direct) return direct;
  }

  // 2. Platform-specialized watermark-free & photo-capable resolvers
  if (host.includes("tiktok.com")) {
    const tt = await resolveTikTok(normalized);
    if (tt) return tt;
  }

  if (host === "x.com" || host.endsWith(".x.com") || host.includes("twitter.com")) {
    const tw = await resolveTwitter(normalized);
    if (tw) return tw;
  }

  if (host.includes("reddit.com") || host === "redd.it") {
    const rd = await resolveReddit(normalized);
    if (rd) return rd;
  }

  if (host.includes("instagram.com")) {
    const ytIg = await resolveWithYtDlp(normalized);
    if (ytIg) return ytIg;
    const igEmbed = await resolveInstagramEmbedOrMeta(normalized);
    if (igEmbed) return igEmbed;
  }

  // 3. Universal yt-dlp extractor (YouTube, TikTok fallback, VK, Facebook, Threads, Pinterest video, etc.)
  const yt = await resolveWithYtDlp(normalized);
  if (yt) return yt;

  // 4. OpenGraph / Direct Media fallback (Pinterest photos, direct CDN links, web pages)
  const og = await resolveDirectOrOpenGraph(normalized);
  if (og) return og;

  throw new Error(
    "Could not extract public video or image from this URL (post may be private or unsupported)"
  );
}

export async function handleResolveApi(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  try {
    const body = await new Promise<string>((resolve, reject) => {
      let data = "";
      req.on("data", (chunk) => {
        data += chunk;
        if (data.length > 32 * 1024) reject(new Error("Payload too large"));
      });
      req.on("end", () => resolve(data));
      req.on("error", reject);
    });
    const parsed = JSON.parse(body || "{}") as { url?: string };
    if (!parsed.url || typeof parsed.url !== "string") {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Missing url field" }));
      return;
    }

    const result = await resolveSocialMediaUrl(parsed.url);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result));
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Resolution failed";
    res.writeHead(422, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: msg }));
  }
}

export async function handleStreamApi(
  req: IncomingMessage,
  res: ServerResponse,
  tokenId: string
): Promise<void> {
  const entry = streamStore.get(tokenId);
  if (!entry) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Stream token expired or not found" }));
    return;
  }

  try {
    const upstreamHeaders: Record<string, string> = {
      "User-Agent": USER_AGENT,
      ...entry.headers,
    };
    const range = req.headers.range;
    if (range) upstreamHeaders["Range"] = range;

    const upstream = await safeFetch(entry.url, {
      method: req.method === "HEAD" ? "HEAD" : "GET",
      headers: upstreamHeaders,
      signal: AbortSignal.timeout(30000),
    });

    const outHeaders: Record<string, string> = {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "private, max-age=300",
    };

    const passthroughHeaders = [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
    ];
    for (const key of passthroughHeaders) {
      const val = upstream.headers.get(key);
      if (val) outHeaders[key] = val;
    }
    if (!outHeaders["accept-ranges"]) {
      outHeaders["accept-ranges"] = "bytes";
    }

    res.writeHead(upstream.status, outHeaders);
    if (req.method === "HEAD" || !upstream.body) {
      res.end();
      return;
    }

    const nodeStream = Readable.fromWeb(
      upstream.body as unknown as import("node:stream/web").ReadableStream
    );
    nodeStream.on("error", () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.on("close", () => {
      nodeStream.destroy();
    });
    nodeStream.pipe(res);
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : "Upstream stream error",
        })
      );
    }
  }
}
