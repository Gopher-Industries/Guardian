import api from "./api";

const root = "subscriptions";

async function read(path, params, signal) {
  const { data } = await api.get(path, { params, signal });
  return data;
}

export async function getBillingOrganizations(signal) {
  const { data } = await read(root + "/organizations", undefined, signal);
  return data;
}

export const getSubscriptions = (params, signal) => read(root, params, signal);
export const getSubscription = (id, orgId, signal) => read(root + "/" + encodeURIComponent(id), { orgId }, signal);
export const getInvoices = (params, signal) => read(root + "/invoices", params, signal);
export const getInvoiceById = (id, orgId, signal) => read(root + "/invoices/" + encodeURIComponent(id), { orgId }, signal);
export const getPaymentHistory = (params, signal) => read(root + "/payments", params, signal);
export const getBillingStats = (orgId, signal) => read(root + "/stats", { orgId }, signal);
