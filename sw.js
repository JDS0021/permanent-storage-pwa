const SHARE_CACHE = "tps-share-cache-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Intercept Web Share Target POST
  if (event.request.method === "POST" && url.pathname.endsWith("/index.html")) {
    event.respondWith(handleSharePost(event.request));
    return;
  }
});

async function handleSharePost(request) {
  const formData = await request.formData();
  const title = formData.get("title") || "";
  const text = formData.get("text") || "";
  const link = formData.get("url") || "";
  const mediaFiles = formData.getAll("media").filter((f) => f && f.size > 0);

  const cache = await caches.open(SHARE_CACHE);

  // Save metadata JSON
  await cache.put(
    new Request("./__shared_meta__"),
    new Response(JSON.stringify({ title, text, url: link, fileCount: mediaFiles.length }), {
      headers: { "Content-Type": "application/json" }
    })
  );

  // Save each shared file
  for (let i = 0; i < mediaFiles.length; i++) {
    const file = mediaFiles[i];
    await cache.put(
      new Request(`./__shared_file_${i}__`),
      new Response(file, {
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "X-File-Name": encodeURIComponent(file.name || `attachment_${i}`)
        }
      })
    );
  }

  return Response.redirect("./index.html?shared=1", 303);
}
