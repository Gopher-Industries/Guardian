import { useEffect, useState } from "react";
import { AlertCircle, Calendar, CreditCard, DollarSign, LoaderCircle, User } from "lucide-react";
import {
  BILLING_STATUSES,
  getBillingOrganizations,
  getPatientBilling,
  summarizeBilling,
} from "../services/patientBillingService";
import { PATIENT_BILLING_ENABLED } from "../utils/constants";
import "./PatientBilling.css";

const dateFormat = new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeZone: "UTC" });
const wholeAmount = new Intl.NumberFormat("en-AU");

function formatAmount(cents) {
  const value = BigInt(cents);
  return "$" + wholeAmount.format(value / 100n) + "." + String(value % 100n).padStart(2, "0");
}

function formatDate(value) {
  return value ? dateFormat.format(new Date(value)) : "—";
}

function ErrorNotice({ children, retry }) {
  return (
    <div className="error-banner" role="alert">
      <AlertCircle aria-hidden="true" size={18} />
      <span>{children}</span>
      <button type="button" className="ui-button secondary" onClick={retry}>Retry</button>
    </div>
  );
}

function BillingRecords() {
  const [organizations, setOrganizations] = useState(null);
  const [organizationError, setOrganizationError] = useState(false);
  const [organizationAttempt, setOrganizationAttempt] = useState(0);
  const [organizationId, setOrganizationId] = useState("");
  const [recordAttempt, setRecordAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("all");
  const [tab, setTab] = useState("records");

  useEffect(() => {
    const controller = new AbortController();
    getBillingOrganizations(controller.signal).then((orgs) => {
      if (controller.signal.aborted) return;
      setOrganizations(orgs);
      setOrganizationId(orgs.length === 1 ? orgs[0].id : "");
    }).catch(() => {
      if (!controller.signal.aborted) setOrganizationError(true);
    });
    return () => controller.abort();
  }, [organizationAttempt]);

  useEffect(() => {
    if (!organizationId) return;
    const controller = new AbortController();
    const scope = { organizationId, recordAttempt };
    getPatientBilling(organizationId, controller.signal).then((rows) => {
      if (!controller.signal.aborted) setResult({ ...scope, rows });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ ...scope, error: true });
    });
    return () => controller.abort();
  }, [organizationId, recordAttempt]);

  const selected = result?.organizationId === organizationId && result.recordAttempt === recordAttempt
    ? result : null;
  const rows = selected?.rows;
  const stats = rows ? summarizeBilling(rows) : null;
  const visibleRows = rows?.filter(row => status === "all" || row.status === status);

  function switchOrganisation(event) {
    setOrganizationId(event.target.value);
    setStatus("all");
    setResult(null);
  }

  if (organizationError) {
    return (
      <ErrorNotice retry={() => {
        setOrganizationError(false);
        setOrganizationAttempt(attempt => attempt + 1);
      }}>Could not load billing organisations.</ErrorNotice>
    );
  }
  if (!organizations) return <p role="status"><LoaderCircle className="spinner" size={18} /> Loading organisations…</p>;
  if (!organizations.length) return <p role="status">No active organisations are available for billing.</p>;

  return (
    <>
      <div className="filter-section">
        <label htmlFor="billing-org">Organisation</label>
        <select id="billing-org" value={organizationId} onChange={switchOrganisation}>
          <option value="">Choose an organisation</option>
          {organizations.map(org => <option value={org.id} key={org.id}>{org.name}</option>)}
        </select>
      </div>

      {stats && (
        <div className="summary-cards">
          {[
            { label: "Patients billed", value: stats.patients, icon: <User aria-hidden="true" size={22} /> },
            { label: "Total billed", value: formatAmount(stats.billed), icon: <DollarSign aria-hidden="true" size={22} /> },
            { label: "Invoices marked paid", value: formatAmount(stats.markedPaid), icon: <CreditCard aria-hidden="true" size={22} />, tone: "success" },
            { label: "Open invoice value", value: formatAmount(stats.open), icon: <Calendar aria-hidden="true" size={22} />, tone: "warning" },
          ].map(({ label, value, icon, tone }) => (
            <div className="card" key={label}>
              <div className={"card-icon " + (tone || "")}>{icon}</div>
              <div className="card-content"><p className="label">{label}</p><p className="value">{value}</p></div>
            </div>
          ))}
        </div>
      )}

      <div className="tabs-container" aria-label="Patient billing sections">
        <button type="button" className={"tab-button " + (tab === "records" ? "active" : "")}
          aria-pressed={tab === "records"} onClick={() => setTab("records")}>Billing records</button>
        <button type="button" className={"tab-button " + (tab === "payments" ? "active" : "")}
          aria-pressed={tab === "payments"} onClick={() => setTab("payments")}>Payment history</button>
      </div>

      {tab === "payments" ? (
        <section className="table-wrapper">
          <h2>Payment history</h2>
          <p>Payment history is unavailable. Invoice status does not provide transaction details.</p>
        </section>
      ) : !organizationId ? (
        <p role="status">Choose an organisation to view its billing records.</p>
      ) : !selected ? (
        <p role="status"><LoaderCircle className="spinner" size={18} /> Loading billing records…</p>
      ) : selected.error ? (
        <ErrorNotice retry={() => setRecordAttempt(attempt => attempt + 1)}>
          Could not load patient billing records.
        </ErrorNotice>
      ) : (
        <>
          <div className="filter-section">
            <label htmlFor="billing-status">Invoice status</label>
            <select id="billing-status" value={status} onChange={event => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              {Object.entries(BILLING_STATUSES).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </div>
          <section className="table-wrapper">
            <h2>Billing records</h2>
            <div className="table-container">
              <table className="appointments-table">
                <thead><tr>
                  <th scope="col">Invoice</th><th scope="col">Patient</th><th scope="col">Service</th>
                  <th scope="col">Service date</th><th scope="col">Invoice date</th>
                  <th scope="col">Total</th><th scope="col">Status</th>
                </tr></thead>
                <tbody>
                  {visibleRows.map(row => (
                    <tr key={row.id}>
                      <td>{row.invoiceNumber ?? "—"}</td>
                      <td className="patient-name">{row.patientName}</td>
                      <td>{row.service}</td>
                      <td>{formatDate(row.serviceDate)}</td>
                      <td>{formatDate(row.invoiceDate)}</td>
                      <td className="amount">{formatAmount(row.totalCents)}</td>
                      <td><span className={"payment-status " + row.status}>{BILLING_STATUSES[row.status]}</span></td>
                    </tr>
                  ))}
                  {!visibleRows.length && (
                    <tr><td colSpan="7" className="no-data">
                      {rows.length ? "No billing records match this status." : "No billing records for this organisation."}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}

export default function PatientBilling() {
  return (
    <div className="billing-container">
      <header className="page-header">
        <h1>Patient Billing</h1>
        <p>Review patient invoices and billing status for your organisation.</p>
      </header>
      {PATIENT_BILLING_ENABLED ? <BillingRecords /> : (
        <p role="status">Patient billing is unavailable in this environment.</p>
      )}
    </div>
  );
}
