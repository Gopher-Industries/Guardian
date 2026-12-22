import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

const orgId = "111111111111111111111111";
const row = {
  id: "222222222222222222222222",
  patientId: "333333333333333333333333",
  patientName: "Synthetic patient",
  service: "Synthetic consultation",
  serviceDate: "2026-12-13T00:00:00.000Z",
  invoiceNumber: 42,
  invoiceDate: null,
  total: 0.1 + 0.2,
  status: "paid",
  notes: "excluded",
};

let vite;
let service;
let api;
before(async () => {
  vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null } });
  service = await vite.ssrLoadModule("/src/services/patientBillingService.js");
  api = (await vite.ssrLoadModule("/src/services/api.js")).default;
});
after(async () => vite?.close());

test("converts backend totals into integer cents and discards extra fields", () => {
  const [invoice] = service.parseBillingSummary([row]);
  assert.equal(invoice.totalCents, 30);
  assert.equal(invoice.invoiceNumber, 42);
  assert.equal(invoice.invoiceDate, null);
  assert.equal(Object.hasOwn(invoice, "notes"), false);
});

test("rejects invalid amounts, statuses and dates", () => {
  for (const fields of [{ total: -1 }, { total: 0.001 }, { total: Infinity }, { total: "1" },
    { status: "pending" }, { status: "constructor" }, { invoiceDate: "2026-02-30T00:00:00Z" }, { id: "bad" }]) {
    assert.throws(() => service.parseBillingSummary([{ ...row, ...fields }]), /Invalid billing/);
  }
});

test("accepts an empty array but rejects malformed envelopes and duplicate records", () => {
  assert.deepEqual(service.parseBillingSummary([]), []);
  assert.throws(() => service.parseBillingSummary({ rows: [] }), /Invalid billing response/);
  assert.throws(() => service.parseBillingSummary([row, row]), /Invalid billing record/);
});

test("sums open and paid invoice values without treating rejected records as revenue", () => {
  const records = ["paid", "sent", "received", "rejected"].map(status => ({
    patientId: row.patientId, totalCents: 101, status,
  }));
  assert.deepEqual(service.summarizeBilling(records), { patients: 1, billed: 303n, markedPaid: 101n, open: 202n });
});

test("uses the shared authenticated client, organisation scope and summary view", async (context) => {
  const previousStorage = globalThis.localStorage;
  const previousAdapter = api.defaults.adapter;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => "synthetic-session" } });
  context.after(() => {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, "localStorage", { configurable: true, value: previousStorage });
    api.defaults.adapter = previousAdapter;
  });
  const signal = new AbortController().signal;
  let requests = 0;
  api.defaults.adapter = async (config) => {
    requests++;
    assert.equal(config.url, "/billing");
    assert.equal(config.method, "get");
    assert.deepEqual(config.params, { orgId, view: "summary" });
    assert.equal(config.signal, signal);
    assert.equal(config.headers.Authorization, "Bearer synthetic-session");
    return { data: [row], status: 200, headers: {}, config };
  };
  assert.equal((await service.getPatientBilling(orgId, signal))[0].totalCents, 30);
  await assert.rejects(service.getPatientBilling("invalid", signal), /Invalid billing organisation/);
  assert.equal(requests, 1);
});
