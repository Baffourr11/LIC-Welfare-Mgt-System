export function isDemoMode() {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

export const demoMemberLedger = {
  memberId: "00000000-0000-4000-8000-000000000001",
  membershipNumber: "LIC-01024",
  joinedOn: "2025-03-14",
  name: "Ama Mensah",
  status: "active" as const,
  totalDues: 30000,
  outstandingDues: 5000,
  availableCredit: 12000,
  advanceContributions: 8000,
  overdraftBalance: 3000,
  overdraftFacilities: [
    {
      id: "00000000-0000-4000-8000-000000000011",
      status: "open" as const,
      cached_balance: 3000,
      authorized_limit: 10000,
    },
  ],
};

export const demoPayments = [
  { id: "00000000-0000-4000-8000-000000000101", amount: 15000, method: "mobile_money", reference: "PAY-2026-1201", status: "recorded", received_at: "2026-12-01T09:30:00Z" },
  { id: "00000000-0000-4000-8000-000000000102", amount: 5000, method: "cash", reference: "CASH-242", status: "recorded", received_at: "2026-11-05T14:15:00Z" },
  { id: "00000000-0000-4000-8000-000000000103", amount: 10000, method: "bank", reference: "TRF-8821", status: "recorded", received_at: "2026-10-03T11:00:00Z" },
];

export const demoMembers = [
  { id: "00000000-0000-4000-8000-000000000201", membership_number: "LIC-01024", joined_on: "2025-03-14", profile: { full_name: "Ama Mensah", phone: "024 111 2233", status: "active" } },
  { id: "00000000-0000-4000-8000-000000000202", membership_number: "LIC-01025", joined_on: "2026-11-28", profile: { full_name: "Kwame Boateng", phone: "055 400 7812", status: "pending" } },
  { id: "00000000-0000-4000-8000-000000000203", membership_number: "LIC-01026", joined_on: "2026-10-12", profile: { full_name: "Abena Osei", phone: "050 771 0098", status: "active" } },
  { id: "00000000-0000-4000-8000-000000000204", membership_number: "LIC-01027", joined_on: "2026-09-02", profile: { full_name: "Joseph Addo", phone: "027 220 1145", status: "suspended" } },
];

export const demoCycles = [
  { id: "00000000-0000-4000-8000-000000000301", label: "December 2026", due_date: "2026-12-31", amount: 5000, status: "open" },
  { id: "00000000-0000-4000-8000-000000000302", label: "November 2026", due_date: "2026-11-30", amount: 5000, status: "closed" },
  { id: "00000000-0000-4000-8000-000000000303", label: "October 2026", due_date: "2026-10-31", amount: 5000, status: "closed" },
];

export const demoAdminPayments = demoPayments.map((payment) => ({
  ...payment,
  members: { membership_number: "LIC-01024", profiles: { full_name: "Ama Mensah" } },
}));

export const demoOutstanding = [
  { id: "00000000-0000-4000-8000-000000000401", outstandingMinor: 5000, member: { name: "Ama Mensah", membershipNumber: "LIC-01024" }, cycle: { label: "December 2026", due_date: "2026-12-31" } },
  { id: "00000000-0000-4000-8000-000000000402", outstandingMinor: 5000, member: { name: "Joseph Addo", membershipNumber: "LIC-01027" }, cycle: { label: "December 2026", due_date: "2026-12-31" } },
];

export const demoCredits = {
  wallets: [
    { balance: 12000, member: { name: "Ama Mensah", membershipNumber: "LIC-01024" } },
    { balance: 3000, member: { name: "Abena Osei", membershipNumber: "LIC-01026" } },
  ],
  advances: [
    { balance: 8000, member: { name: "Ama Mensah", membershipNumber: "LIC-01024" } },
    { balance: 5000, member: { name: "Kwame Boateng", membershipNumber: "LIC-01025" } },
  ],
};

export const demoOverdrafts = [
  { id: "00000000-0000-4000-8000-000000000501", member: { name: "Ama Mensah", membershipNumber: "LIC-01024" }, reason: "Temporary support for December levy", status: "open", cached_balance: 3000, authorized_limit: 10000 },
  { id: "00000000-0000-4000-8000-000000000502", member: { name: "Abena Osei", membershipNumber: "LIC-01026" }, reason: "Approved welfare shortfall", status: "closed", cached_balance: 0, authorized_limit: 5000 },
];

export const demoWelfareRequests = [
  { id: "10000000-0000-4000-8000-000000000601", member: "Ama Mensah", details: "Support with medical expense", status: "pending", created_at: "2026-12-01T10:00:00Z" },
  { id: "10000000-0000-4000-8000-000000000602", member: "Abena Osei", details: "School fees assistance", status: "approved", created_at: "2026-11-24T12:30:00Z" },
];

export const demoWelfareExpenses = [
  { id: "10000000-0000-4000-8000-000000000701", description: "Medical support", amount: 120000, created_at: "2026-12-02T09:00:00Z" },
  { id: "10000000-0000-4000-8000-000000000702", description: "Funeral support", amount: 80000, created_at: "2026-11-20T15:00:00Z" },
];

export const demoNotifications = [
  { id: "10000000-0000-4000-8000-000000000801", title: "December contribution reminder", body: "The December welfare contribution is due on 31 December.", created_at: "2026-12-02T08:00:00Z", audience: "All members" },
  { id: "10000000-0000-4000-8000-000000000802", title: "Payment received", body: "Your December payment has been recorded.", created_at: "2026-12-01T09:45:00Z", audience: "Ama Mensah" },
];

export const demoBuses = [
  { id: "10000000-0000-4000-8000-000000000901", name: "Faith Chapel Bus 01", capacity: 35, active: true },
  { id: "10000000-0000-4000-8000-000000000902", name: "Faith Chapel Bus 02", capacity: 28, active: true },
];

export const demoSchedules = [
  { id: "10000000-0000-4000-8000-000000000911", destination: "Accra - Kumasi", departure_at: "2026-12-15T06:00:00Z", return_at: "2026-12-17T18:00:00Z", bus: "Faith Chapel Bus 01", capacity: 35, booked: 22, status: "Available" },
  { id: "10000000-0000-4000-8000-000000000912", destination: "Cape Coast", departure_at: "2026-12-20T07:00:00Z", return_at: "2026-12-20T19:00:00Z", bus: "Faith Chapel Bus 02", capacity: 28, booked: 28, status: "Full" },
];

export const demoBookings = [
  { id: "10000000-0000-4000-8000-000000000921", member: "Ama Mensah", destination: "Accra - Kumasi", seats: 2, status: "pending" },
  { id: "10000000-0000-4000-8000-000000000922", member: "Kwame Boateng", destination: "Accra - Kumasi", seats: 1, status: "approved" },
  { id: "10000000-0000-4000-8000-000000000923", member: "Abena Osei", destination: "Cape Coast", seats: 3, status: "rejected" },
];
