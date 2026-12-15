import type { APIGatewayProxyResult } from "aws-lambda";
import { handleContact, type ContactEvent } from "./contact";
import { handleStonks, type StonksEvent } from "./stonks";

const YOUTUBE_PLAYLIST_ID = "PLjHbhxiY56y28ezRPYzMi3lzV3nMQt-1c";
const MAX_PLAYLIST_RESULTS = 50;

// Every response carries the cache header, failures included — a 500 that
// CloudFront will not cache turns an upstream outage into a Lambda stampede.
const RESPONSE_HEADERS: Record<string, string> = {
  "Content-Type": "application/json",
  "Cache-Control": "public, max-age=300",
};
const FETCH_FAILED = { error: "YouTube Fetch Failed" };

interface YouTubeRes {
  items?: {
    snippet: {
      title: string;
      publishedAt: string;
      thumbnails?: {
        medium?: { url: string };
      };
      resourceId: { videoId: string };
    };
    contentDetails?: {
      videoId?: string;
      videoPublishedAt?: string;
    };
  }[];
}

export interface MusicItem {
  title: string;
  videoId: string;
}

const asyncWrapper = async function <T>(
  promise: Promise<T>
): Promise<[Error | null, T | undefined]> {
  try {
    const data = await promise;
    return [null, data];
  } catch (err) {
    return [err instanceof Error ? err : new Error(String(err)), undefined];
  }
};

const jsonResponse = (statusCode: number, body: unknown): APIGatewayProxyResult => ({
  statusCode,
  headers: RESPONSE_HEADERS,
  body: JSON.stringify(body),
});

export const buildPlaylistUrl = (apiKey: string): string =>
  `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&maxResults=${MAX_PLAYLIST_RESULTS}&playlistId=${YOUTUBE_PLAYLIST_ID}&key=${apiKey}`;

// A 200 body without `items` would otherwise throw here and escape as an
// uncached Lambda error, so it is read as an empty playlist instead.
// Releases are sorted by upload date (newest first). YouTube's
// contentDetails.videoPublishedAt reflects the video's actual upload date,
// falling back to playlist snippet.publishedAt.
export const toMusicItems = (playList: YouTubeRes): MusicItem[] => {
  const items = [...(playList.items ?? [])];
  items.sort((a, b) => {
    const timeA = Date.parse(a.contentDetails?.videoPublishedAt ?? a.snippet?.publishedAt ?? "") || 0;
    const timeB = Date.parse(b.contentDetails?.videoPublishedAt ?? b.snippet?.publishedAt ?? "") || 0;
    return timeB - timeA;
  });
  return items.map(item => ({
    title: item.snippet.title,
    videoId: item.snippet.resourceId.videoId,
  }));
};

// A Function URL delivers the v2 shape (requestContext.http, rawPath); the
// local runner and older tests use the v1 shape (httpMethod, path).
export type LambdaEvent = ContactEvent & StonksEvent & {
  httpMethod?: string;
  path?: string;
  rawPath?: string;
  requestContext?: { http?: { method?: string; sourceIp?: string } };
};

export const handler = async (event: LambdaEvent): Promise<APIGatewayProxyResult> => {
  const path = (event.rawPath ?? event.path ?? "").replace(/\/+$/, "");
  if (path.startsWith("/api/stonks")) {
    return handleStonks(event);
  }
  if (path.endsWith("/api/contact")) {
    const method = event.requestContext?.http?.method ?? event.httpMethod;
    if (method === "POST") return handleContact(event);
    return {
      statusCode: 405,
      headers: { ...RESPONSE_HEADERS, "Cache-Control": "no-store", Allow: "POST" },
      body: JSON.stringify({ error: "Method Not Allowed" }),
    };
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return jsonResponse(500, { error: "Missing YOUTUBE_API_KEY" });

  const [fetchErr, response] = await asyncWrapper(fetch(buildPlaylistUrl(apiKey)));
  if (fetchErr || !response || !response.ok) return jsonResponse(500, FETCH_FAILED);

  const [parseErr, playList] = await asyncWrapper<YouTubeRes>(response.json());
  if (parseErr || !playList) return jsonResponse(500, FETCH_FAILED);

  return jsonResponse(200, { items: toMusicItems(playList) });
};
