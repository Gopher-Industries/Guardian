import { useCallback, useEffect, useState } from "react";
import {
  getBillingOrganizations, getBillingStats, getInvoiceById, getInvoices,
  getPaymentHistory, getSubscription, getSubscriptions,
} from "../services/subscriptionService";
import "./SubscriptionPage.css";

const pageSize = 10;
const invoiceStatuses = ["draft", "pending", "paid", "overdue", "cancelled"];

function useRequest(load, key, enabled = true) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    load(controller.signal).then(
      data => { if (!controller.signal.aborted) setResult({ key, data }); },
      error => { if (!controller.signal.aborted) setResult({ key, error }); },
    );
    return () => controller.abort();
  }, [load, key, enabled]);
  return enabled && result?.key === key ? result : null;
}

function message(error) {
  switch (error.response?.status) {
    case 401: return "Your session has expired. Sign in again.";
    case 403: return "You do not have access to subscription billing for this organisation.";
    case 404: return "This record is unavailable.";
    default: return "Unable to load subscription billing. Try again or choose an organisation.";
  }
}

function Result({ result, children }) {
  if (!result) return <p role="status">Loading…</p>;
  if (result.error) return <p role="alert" className="billing-error-banner">{message(result.error)}</p>;
  return children(result.data);
}

function money(cents, currency) {
  const amount = BigInt(cents);
  const whole = new Intl.NumberFormat("en-AU").format(amount / 100n);
  const fraction = String(amount % 100n).padStart(2, "0");
  return currency + " " + whole + "." + fraction;
}

function date(value) {
  return value ? new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value)) : "—";
}

function List({ title, load, orgId, status, columns, cells, empty }) {
  const [page, setPage] = useState(1);
  const key = JSON.stringify([page, status]);
  const request = useRequest(useStableLoader(load, orgId, page, status), key);
  return (
    <section className="billing-section">
      <div className="section-header"><h2>{title}</h2></div>
      <Result result={request}>{({ data, pagination }) => {
        const pages = Math.max(1, Math.min(1000, Math.ceil(pagination.total / pageSize)));
        return <>
          {data.length ? <div className="invoices-table"><table>
            <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>{data.map(row => <tr key={row.id}>{cells(row).map((cell, index) => <td key={columns[index]}>{cell}</td>)}</tr>)}</tbody>
          </table></div> : <p className="empty-state">{empty}</p>}
          {(pages > 1 || page > 1) && <nav className="pagination" aria-label={title + " pages"}>
            <button type="button" className="ui-button secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button type="button" className="ui-button secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </nav>}
        </>;
      }}</Result>
    </section>
  );
}

function useStableLoader(load, orgId, page, status) {
  return useCallback(signal => load({ orgId, page, limit: pageSize, status }, signal), [load, orgId, page, status]);
}

function Details({ selection, orgId, close }) {
  const { type, id } = selection;
  const load = type === "Invoice" ? getInvoiceById : getSubscription;
  const request = useRequest(useCallback(signal => load(id, orgId, signal), [load, id, orgId]), id);
  return (
    <section className="billing-section" aria-label={type + " details"}>
      <div className="section-header"><h2>{type} details</h2><button type="button" className="ui-button secondary" onClick={close}>Close details</button></div>
      <Result result={request}>{row => <dl className="invoice-detail-grid">
        <div><dt>{type}</dt><dd>{row.invoiceNumber ?? row.planName}</dd></div>
        <div><dt>Status</dt><dd>{row.status}</dd></div>
        <div><dt>Amount</dt><dd>{money(row.amountCents, row.currency)}</dd></div>
        {type === "Invoice" ? <>
          <div><dt>Issued</dt><dd>{date(row.issueDate)}</dd></div>
          <div><dt>Due</dt><dd>{date(row.dueDate)}</dd></div>
          <div><dt>Paid</dt><dd>{date(row.paidDate)}</dd></div>
          <div><dt>Description</dt><dd>{row.description || "—"}</dd></div>
        </> : <>
          <div><dt>Billing cycle</dt><dd>{row.billingCycle}</dd></div>
          <div><dt>Starts</dt><dd>{date(row.startDate)}</dd></div>
          <div><dt>Ends</dt><dd>{date(row.endDate)}</dd></div>
          <div><dt>Automatic renewal</dt><dd>{row.autoRenew ? "Yes" : "No"}</dd></div>
        </>}
      </dl>}</Result>
    </section>
  );
}

function Billing({ orgId }) {
  const [status, setStatus] = useState("");
  const [selection, setSelection] = useState(null);
  const statistics = useRequest(useCallback(signal => getBillingStats(orgId, signal), [orgId]), orgId);
  return <>
    <Result result={statistics}>{stats => <div className="billing-summary-grid">
      <div className="billing-summary-card"><h2>Invoices</h2><p>{stats.totalInvoices} total · {stats.paidInvoices} paid</p></div>
      {stats.byCurrency.map(row => <div className="billing-summary-card" key={row.currency}>
        <h2>{row.currency}</h2>
        <p>Paid revenue: {money(row.paidRevenueCents, row.currency)}</p>
        <p>Outstanding: {money(row.outstandingBalanceCents, row.currency)}</p>
      </div>)}
    </div>}</Result>
    <List title="Subscriptions" orgId={orgId} load={getSubscriptions}
      columns={["Plan", "Cycle", "Amount", "Status"]} empty="No subscriptions found"
      cells={row => [<button className="ui-button secondary" onClick={() => setSelection({ type: "Subscription", id: row.id })}>{row.planName}</button>,
        row.billingCycle, money(row.amountCents, row.currency), row.status]} />
    <label className="status-filter">Invoice status{" "}
      <select value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">All statuses</option>
        {invoiceStatuses.map(value => <option key={value}>{value}</option>)}
      </select>
    </label>
    <List key={status} title="Invoices" orgId={orgId} status={status || undefined} load={getInvoices}
      columns={["Invoice", "Description", "Amount", "Issued", "Due", "Status"]} empty="No invoices found"
      cells={row => [<button className="ui-button secondary" onClick={() => setSelection({ type: "Invoice", id: row.id })}>{row.invoiceNumber}</button>,
        row.description, money(row.amountCents, row.currency), date(row.issueDate), date(row.dueDate), row.status]} />
    {selection && <Details key={selection.id} selection={selection} orgId={orgId} close={() => setSelection(null)} />}
    <List title="Payment history" orgId={orgId} load={getPaymentHistory}
      columns={["Invoice", "Description", "Amount", "Payment date", "Status"]} empty="No payments found"
      cells={row => [row.invoiceNumber, row.description, money(row.amountCents, row.currency), date(row.paymentDate), row.status]} />
  </>;
}

export default function SubscriptionPage() {
  const [orgId, setOrgId] = useState("");
  const [attempt, setAttempt] = useState(0);
  const organizations = useRequest(getBillingOrganizations, attempt);
  const orgs = organizations?.data ?? [];
  const selectedOrg = orgs.find(org => org.id === orgId);
  const effectiveOrg = selectedOrg?.id ?? (orgs.length === 1 ? orgs[0].id : undefined);

  return <section className="billing-page">
    <header className="billing-header">
      <h1>Billing &amp; invoices</h1>
      <button type="button" className="ui-button secondary" onClick={() => setAttempt(value => value + 1)}>Refresh billing</button>
    </header>
    <Result result={organizations}>{() => <>
      {orgs.length > 1 && <label className="status-filter">Organisation{" "}
        <select value={selectedOrg?.id ?? ""} onChange={event => setOrgId(event.target.value)}>
          <option value="">Select an organisation</option>
          {orgs.map(org => <option value={org.id} key={org.id}>{org.name}</option>)}
        </select>
      </label>}
      {orgs.length === 1 && <p>{orgs[0].name}</p>}
      {!effectiveOrg
        ? <p>{orgs.length ? "Select an organisation to see its billing records." : "No active billing organisations found."}</p>
        : <Billing key={JSON.stringify([effectiveOrg, attempt])} orgId={effectiveOrg} />}
    </>}</Result>
  </section>;
}
