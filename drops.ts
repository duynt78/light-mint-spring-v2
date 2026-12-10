import { handleDropRequest } from "../../src/lib/drops.server";

interface DropEvent {
  url: URL;
  req: { method: string };
}

export default async function dropsMiddleware(event: DropEvent, next: () => unknown | Promise<unknown>): Promise<unknown> {
  const path = event.url.pathname;
  if (!path.startsWith("/d/")) return next();
  if ((event.req.method ?? "GET").toUpperCase() !== "GET") {
    return new Response("Method Not Allowed", { status: 405, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  return (await handleDropRequest(path)) ?? next();
}
