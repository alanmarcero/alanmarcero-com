import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const handler = runInNewContext(readFileSync(require.resolve("./clean-urls.js"), "utf8") + "\nhandler");
const request = (uri, headers = {}) => handler({
  request: { uri, headers },
  viewer: { ip: "203.0.113.9" },
});

test("preserves clean page routes and the contact API", () => {
  expect(request("/flights").uri).toBe("/pages/flights/index.html");
  expect(request("/stonks").uri).toBe("/pages/stonks/index.html");
  expect(request("/neworleans/tours").uri).toBe("/pages/neworleans/tours.html");
  expect(request("/api/contact").uri).toBe("/api/contact");
  expect(request("/api/stonks/quotes").uri).toBe("/api/stonks/quotes");
  expect(request("/stonks-data/metrics.json").uri).toBe("/stonks-data/metrics.json");
  expect(request("/pages/flights/index.html").headers.location.value).toBe("/flights");
  expect(request("/pages/stonks/index.html").headers.location.value).toBe("/stonks");
});

test("rejects backslashes in a redirect path", () => {
  expect(request("/pages/docs\\intro.html").statusCode).toBe(400);
  expect(request("/pages/docs%5Cintro.html").statusCode).toBe(400);
});

test("sets the observed viewer IP on contact requests", () => {
  const headers = { "x-site-viewer-ip": { value: "192.0.2.1" } };
  expect(request("/api/contact", headers).headers["x-site-viewer-ip"].value).toBe("203.0.113.9");
  expect(request("/api").headers).toEqual({});
});
