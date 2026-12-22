export const PATIENT_BILLING_ENABLED = import.meta.env?.VITE_PATIENT_BILLING_ENABLED === "true";
export const PATIENT_BILLING_ROLES = ["admin"];

export const ADMIN_NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", path: "/dashboard", roles: ["admin", "doctor", "nurse","caretaker"] },
  {
    id: "staff-management",
    label: "Staff Management",
    path: "/dashboard/staff-management", 
    roles: ["admin"]
  },
  {
    id: "org-assignment",
    label: "Organisation",
    path: "/dashboard/org-assignment", 
    roles: ["admin"] 
  },
  {
    id: "locations",
    label: "Location",
    path: "/dashboard/locations",
    roles: ["admin"],
  },
  { id: "patients", label: "Patients", path: "/dashboard/patients", roles: ["admin", "doctor", "nurse"] },
  {
  id: "patient-overview",
  label: "Patient Overview",
  path: "/dashboard/patient-overview", 
  roles: ["admin", "doctor", "nurse"]
},
  {
    id: "task-management",
    label: "Task Management",
    path: "/dashboard/task-management",
    roles: ["admin", "doctor", "nurse","caretaker"]
  },

  {
    id: "logs-management",
    label: "Logs Management",
    path: "/dashboard/logs-management",
  },

  {
  id: "doctor-assignments",
  label: "Doctor Assignments",
  path: "/dashboard/doctor-assignments",
  roles: ["admin", "doctor"]
  },
  {
  id: "pending-approvals",
  label: "Pending Approvals",
  path: "/dashboard/pending-approvals",
  roles: ["admin"],
},
  
  { id: "nurse-roster", label: "Staff Roster", path: "/dashboard/nurse-roster",roles: ["admin", "doctor", "nurse","caretaker"] },
  { id: "receptionist", label: "Receptionist", path: "/dashboard/receptionist",roles: ["admin", "doctor", "nurse","caretaker"]  },
  { id: "support-ticket", label: "Support Ticket", path: "/dashboard/support-ticket", roles: ["admin", "doctor", "nurse","caretaker"] },
  { id: "reports", label: "Reports", path: "/dashboard/reports", roles: ["admin"]  },
  ...(PATIENT_BILLING_ENABLED ? [{
    id: "patient-billing",
    label: "Patient Billing",
    path: "/dashboard/patient-billing",
    roles: PATIENT_BILLING_ROLES,
  }] : []),
  {
  id: "email-templates",
  label: "Email Templates",
  path: "/dashboard/email-templates",
  roles: ["admin"]
  },
  { id: "settings", label: "Settings", path: "/dashboard/settings", roles: ["admin", "doctor", "nurse","caretaker"] },
  {
    id: "emotion-recognition",
    label: "Emotion Recognition",
    path: "/dashboard/emotion-recognition",
    roles: ["admin", "doctor", "nurse", "caretaker"],
  },
];
export const DASHBOARD_STATS = [
  {
    title: "Patients",
    value: "--",
    description: "Patient data module to be connected",
    tone: "primary",
  },
  {
    title: "Critical Alerts",
    value: "--",
    description: "Live alerts integration pending",
    tone: "danger",
  },
  {
    title: "Care Staff",
    value: "--",
    description: "Organisation staff data pending",
    tone: "success",
  },
  {
    title: "Pending Reports",
    value: "--",
    description: "Reporting module to be connected",
    tone: "warning",
  },
];

export const DOCTOR_DASHBOARD_STATS = [
  {
    title: "Assigned Patients",
    value: "--",
    description: "Patient assignment data pending",
    tone: "primary",
  },
  {
    title: "Pending Tasks",
    value: "--",
    description: "Tasks awaiting your review",
    tone: "warning",
  },
  {
    title: "Nurses on Roster",
    value: "--",
    description: "Nurse roster data pending",
    tone: "success",
  },
  {
    title: "Open Support Tickets",
    value: "--",
    description: "Your submitted tickets",
    tone: "danger",
  },
];

export const NURSE_DASHBOARD_STATS = [
  {
    title: "Assigned Patients",
    value: "--",
    description: "Patient assignment data pending",
    tone: "primary",
  },
  {
    title: "Tasks Today",
    value: "--",
    description: "Tasks assigned to you today",
    tone: "warning",
  },
  {
    title: "Shift Status",
    value: "--",
    description: "Roster data pending",
    tone: "success",
  },
  {
    title: "Open Support Tickets",
    value: "--",
    description: "Your submitted tickets",
    tone: "danger",
  },
];

export const STORAGE_KEYS = {
  token: "guardian_admin_token",
  user: "guardian_admin_user",
};

export const ROLE_OPTIONS = [
  { value: 'doctor', label: 'Doctor' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'caretaker', label: 'Caretaker' },
];

export const TICKET_ISSUE_TYPE_OPTIONS = [
  { value: 'technical', label: 'Technical' },
  { value: 'billing', label: 'Billing' },
  { value: 'general', label: 'General' },
  { value: 'feature_request', label: 'Feature Request' },
];

export const TICKET_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const TICKET_STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];
