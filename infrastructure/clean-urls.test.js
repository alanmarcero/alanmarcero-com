import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const handler = runInNewContext(readFileSync(require.resolve("./clean-urls.js"), "utf8") + "\nhandler");
const request = (uri) => handler({ request: { uri } });

test("preserves clean page routes and the contact API", () => {
  expect(request("/flights").uri).toBe("/pages/flights/index.html");
  expect(request("/neworleans/tours").uri).toBe("/pages/neworleans/tours.html");
  expect(request("/api/contact").uri).toBe("/api/contact");
  expect(request("/pages/flights/index.html").headers.location.value).toBe("/flights");
});

test("rejects backslashes in a redirect path", () => {
  expect(request("/pages/docs\\intro.html").statusCode).toBe(400);
  expect(request("/pages/docs%5Cintro.html").statusCode).toBe(400);
});
