import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import { STORAGE_KEYS, TASK_AND_ROSTER_ROLES } from "../src/utils/constants.js";

let vite;
let NurseDashboard;
let storedRole;
let previousStorage;

before(async () => {
  previousStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: key => key === STORAGE_KEYS.user ? JSON.stringify({ role: storedRole }) : null },
  });
  vite = await createServer({
    configFile: false,
    esbuild: { jsx: "automatic" },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  ({ default: NurseDashboard } = await vite.ssrLoadModule("/src/pages/dashboards/NurseDashboard.jsx"));
});

after(async () => {
  await vite?.close();
  if (previousStorage) Object.defineProperty(globalThis, "localStorage", previousStorage);
  else delete globalThis.localStorage;
});

const routeLinks = ["/dashboard/task-management", "/dashboard/nurse-roster"];
function render(role) {
  storedRole = role;
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(NurseDashboard)));
}

test("keeps the established route policy for task and roster", () => {
  assert.deepEqual(TASK_AND_ROSTER_ROLES, ["admin", "doctor", "nurse"]);
});

test("caretaker dashboard hides both guarded shortcuts while retaining the hero", () => {
  const page = render("caretaker");
  assert.match(page, /Welcome back/);
  for (const path of routeLinks) assert.ok(!page.includes(path), path);
});

test("nurse dashboard keeps both authorised shortcuts", () => {
  const page = render("nurse");
  for (const path of routeLinks) assert.ok(page.includes(path), path);
});
