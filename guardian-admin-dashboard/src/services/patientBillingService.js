import api from "./api";

export const BILLING_STATUSES = Object.freeze({
  sent: "Sent",
  received: "Received",
  paid: "Paid",
  rejected: "Rejected",
});

function isId(value) {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

function parseDate(value) {
  if (value == null) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    throw new Error("Invalid billing date");
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value.slice(0, 10)) {
    throw new Error("Invalid billing date");
  }
  return value;
}

function toCents(total) {
  const scaled = total * 100;
  const cents = Math.round(scaled);
  if (typeof total !== "number" || total < 0 || !Number.isSafeInteger(cents) ||
      Math.abs(scaled - cents) > 1e-7) {
    throw new Error("Invalid billing amount");
  }
  return cents;
}

export function parseBillingSummary(data) {
  if (!Array.isArray(data)) throw new Error("Invalid billing response");
  const ids = new Set();
  return data.map((row) => {
    if (!row || !isId(row.id) || ids.has(row.id) || !isId(row.patientId) ||
        typeof row.patientName !== "string" || !row.patientName.trim() ||
        typeof row.service !== "string" || !row.service.trim() ||
        !Object.hasOwn(BILLING_STATUSES, row.status) ||
        (row.invoiceNumber != null && !Number.isSafeInteger(row.invoiceNumber))) {
      throw new Error("Invalid billing record");
    }
    ids.add(row.id);
    return {
      id: row.id,
      patientId: row.patientId,
      patientName: row.patientName,
      service: row.service,
      serviceDate: parseDate(row.serviceDate),
      invoiceNumber: row.invoiceNumber ?? null,
      invoiceDate: parseDate(row.invoiceDate),
      totalCents: toCents(row.total),
      status: row.status,
    };
  });
}

export function summarizeBilling(rows) {
  const patients = new Set();
  let billed = 0n;
  let markedPaid = 0n;
  let open = 0n;
  for (const row of rows) {
    patients.add(row.patientId);
    const amount = BigInt(row.totalCents);
    if (row.status !== "rejected") billed += amount;
    if (row.status === "paid") markedPaid += amount;
    if (row.status === "sent" || row.status === "received") open += amount;
  }
  return { patients: patients.size, billed, markedPaid, open };
}

export async function getBillingOrganizations(signal) {
  const { data } = await api.get("/orgs/mine", { signal });
  if (!Array.isArray(data?.orgs)) throw new Error("Invalid organisation response");
  return data.orgs
    .filter(org => isId(org?._id) && org.active !== false &&
      typeof org.name === "string" && org.name.trim())
    .map(org => ({ id: org._id, name: org.name }));
}

export async function getPatientBilling(orgId, signal) {
  if (!isId(orgId)) throw new Error("Invalid billing organisation");
  const { data } = await api.get("/billing", { params: { orgId, view: "summary" }, signal });
  return parseBillingSummary(data);
}
