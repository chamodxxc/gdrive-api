
// Google Drive Downloader API for Deno Deploy
// Creator: Chamod Nimsara
// Contact: 0704896880

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

function extractFileId(url) {
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /id=([a-zA-Z0-9_-]+)/,
    /folders\/([a-zA-Z0-9_-]+)/,
    /^([a-zA-Z0-9_-]+)$/
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

serve(async (req) => {
  const urlObj = new URL(req.url);
  const driveUrl = urlObj.searchParams.get("url");

  if (!driveUrl) {
    return new Response(JSON.stringify({ error: true, message: "Missing url parameter" }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  const API_KEY = "AIzaSyAA9ERw-9LZVEohRYtCWka_TQc6oXmvcVU";
  const fileId = extractFileId(driveUrl);

  if (!fileId) {
    return new Response(JSON.stringify({ error: true, message: "Invalid Google Drive URL" }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?key=${API_KEY}&fields=id,name,mimeType,size,webContentLink,owners,createdTime`
    );

    const metadata = await metaRes.json();

    if (!metaRes.ok) throw new Error(metadata.error?.message || "Google API error");

    if (metadata.mimeType === "application/vnd.google-apps.folder") {
      const listRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?key=${API_KEY}&q='${fileId}'+in+parents&fields=files(id,name,mimeType,size,owners,createdTime)`
      );
      const list = await listRes.json();

      const files = list.files || [];

      return new Response(JSON.stringify({
        creator: "Chamod Nimsara",
        contact: "0704896880",
        type: "folder",
        folder: {
          id: metadata.id,
          name: metadata.name,
          totalFiles: files.length,
          createdTime: metadata.createdTime
        },
        contents: files.map(file => ({
          id: file.id,
          name: file.name,
          size: file.size || "N/A",
          mimeType: file.mimeType,
          downloadUrl: `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&key=${API_KEY}`
        }))
      }), { headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({
      creator: "Chamod Nimsara",
      contact: "0704896880",
      type: "file",
      file: {
        id: metadata.id,
        name: metadata.name,
        mimeType: metadata.mimeType,
        size: metadata.size || "N/A"
      },
      downloadUrl: `https://www.googleapis.com/drive/v3/files/${metadata.id}?alt=media&key=${API_KEY}`,
      directDownload: metadata.webContentLink
    }), { headers: { "Content-Type": "application/json" } });

  } catch (e) {
    return new Response(JSON.stringify({ error: true, message: e.message }), {
      headers: { "Content-Type": "application/json" },
    });
  }
});
