import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { apiFetch } from "../../api/client";
import { Alert, Button, Loading, SelectField, TextField } from "../../components/ui";

type Doctor = { id: string; full_name: string; email: string };
type PatientRow = { id: string; full_name: string; mr_number: string; date_of_birth: string; phone: string | null; phone_country_code: string | null; assigned_doctor_id: string | null };
type PatientPage = { items: PatientRow[]; total: number };
const COUNTRIES = [
  { iso: "PK", label: "Pakistan (+92)", digits: 10 },
  { iso: "US", label: "United States (+1)", digits: 10 },
  { iso: "GB", label: "United Kingdom (+44)", digits: 10 },
  { iso: "AE", label: "UAE (+971)", digits: 9 },
  { iso: "SA", label: "Saudi Arabia (+966)", digits: 9 },
  { iso: "CA", label: "Canada (+1)", digits: 10 },
  { iso: "AU", label: "Australia (+61)", digits: 9 },
  { iso: "IN", label: "India (+91)", digits: 10 },
];

export function ManagementPatientsPage() {
  const qc = useQueryClient();
  const doctors = useQuery({ queryKey: ["management-doctors"], queryFn: () => apiFetch<Doctor[]>("/api/management/doctors") });
  const patients = useQuery({ queryKey: ["management-patients"], queryFn: () => apiFetch<PatientPage>("/api/management/patients") });
  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [sex, setSex] = useState("female");
  const [country, setCountry] = useState("PK");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const selectedCountry = COUNTRIES.find((x) => x.iso === country)!;
  const reassign = useMutation({
    mutationFn: ({ patientId, doctorId }: { patientId: string; doctorId: string }) => apiFetch<PatientRow>(`/api/management/patients/${patientId}?assigned_doctor_id=${encodeURIComponent(doctorId)}`, { method: "PATCH", body: {} }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["management-patients"] }),
  });
  const create = useMutation({
    mutationFn: () => apiFetch<PatientRow>(`/api/management/patients?assigned_doctor_id=${encodeURIComponent(doctorId)}`, {
      method: "POST", body: { full_name: fullName, date_of_birth: dob, sex, phone: phone || null, phone_country_code: phone ? country : null, notes: notes || null },
    }),
    onSuccess: () => { setFullName(""); setDob(""); setPhone(""); setNotes(""); setError(null); void qc.invalidateQueries({ queryKey: ["management-patients"] }); },
    onError: (e) => setError((e as Error).message),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !dob || !doctorId) { setError("Enter patient name, date of birth and select a doctor."); return; }
    if (phone && phone.replace(/\D/g, "").length !== selectedCountry.digits) { setError(`${selectedCountry.label} requires exactly ${selectedCountry.digits} digits.`); return; }
    create.mutate();
  }
  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-brand-700">Patient Management</h1><p className="mt-1 text-sm text-slate-500">Register patient demographics and assign each patient to a doctor. MR numbers are generated automatically.</p></div>
    {error && <Alert tone="error">{error}</Alert>}
    <form onSubmit={submit} className="grid gap-4 rounded-xl bg-white p-6 shadow-sm md:grid-cols-2">
      <TextField label="Patient full name" id="mg-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <TextField label="Date of birth" id="mg-dob" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} />
      <SelectField label="Sex" id="mg-sex" value={sex} onChange={(e) => setSex(e.target.value)}><option value="female">Female</option><option value="male">Male</option></SelectField>
      <SelectField label="Assign to doctor" id="mg-doctor" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)}><option value="">Select doctor…</option>{(doctors.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.full_name} ({d.email})</option>)}</SelectField>
      <SelectField label="Phone country" id="mg-country" value={country} onChange={(e) => { setCountry(e.target.value); setPhone(""); }}>{COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{c.label}</option>)}</SelectField>
      <TextField label={`Phone number (${selectedCountry.digits} digits)`} id="mg-phone" type="tel" value={phone} maxLength={selectedCountry.digits} hint="Enter digits only, without country prefix." onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} />
      <div className="md:col-span-2"><label htmlFor="mg-notes" className="mb-1 block text-sm font-medium text-slate-700">Administrative notes (optional)</label><textarea id="mg-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" /></div>
      <div className="md:col-span-2"><Button type="submit" disabled={create.isPending || doctors.isPending || !doctors.data?.length}>{create.isPending ? "Registering…" : "Register patient and assign"}</Button></div>
    </form>
    <section className="overflow-x-auto rounded-xl bg-white shadow-sm">
      <h2 className="p-5 text-lg font-semibold text-slate-800">Registered patients</h2>
      {patients.isPending ? <Loading className="p-5">Loading patients…</Loading> : <table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Patient</th><th className="p-3">MR number</th><th className="p-3">Phone</th><th className="p-3">Assigned doctor</th></tr></thead><tbody>{(patients.data?.items ?? []).map((patient) => <tr key={patient.id} className="border-t border-slate-100"><td className="p-3">{patient.full_name}</td><td className="p-3 font-mono">{patient.mr_number}</td><td className="p-3">{patient.phone ? `${({ PK: "+92", US: "+1", GB: "+44", AE: "+971", SA: "+966", CA: "+1", AU: "+61", IN: "+91" } as Record<string, string>)[patient.phone_country_code ?? ""] ?? ""} ${patient.phone}` : "—"}</td><td className="p-3"><select aria-label={`Assign ${patient.full_name}`} value={patient.assigned_doctor_id ?? ""} onChange={(e) => e.target.value && reassign.mutate({ patientId: patient.id, doctorId: e.target.value })} className="rounded border border-slate-300 px-2 py-1"><option value="">Unassigned</option>{(doctors.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}</select></td></tr>)}</tbody></table>}
    </section>
  </div>;
}
