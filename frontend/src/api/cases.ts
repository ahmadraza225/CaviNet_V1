import {
  apiErrorFromBody,
  apiFetch,
  apiFetchBlob,
  apiFetchFile,
  ApiError,
  getAccessToken,
  refreshSession,
  type DownloadedFile,
} from "./client";

export type CaseStatus =
  "uploaded" | "validating" | "queued" | "preprocessing" | "analysing" | "completed" | "failed";

export interface TimelineEntry {
  status: CaseStatus;
  at: string;
  message: string | null;
}

export interface ScanDetails {
  study_date: string | null;
  num_slices: number | null;
  slice_thickness_mm: number | null;
  slice_spacing_mm: number | null;
  pixel_spacing_mm: [number, number] | null;
  rows: number | null;
  columns: number | null;
  manufacturer: string | null;
  model: string | null;
  kernel: string | null;
  series_found: number | null;
  series_number: number | null;
}

export interface CaseResult {
  label: string;
  is_stub: boolean;
  is_demo: boolean;
  analyser: string | null;
  note: string | null;
  probability_tb_pct: number | null;
  confidence_pct: number | null;
  band: string | null;
}

export type ConfidenceBand = "High" | "Moderate" | "Low";

/** FR-06.1 to FR-06.4 for a completed case (GET /api/cases/{id}/result). */
export interface AiResult {
  case_id: string;
  patient: { id: string; full_name: string; mr_number: string };
  predicted_class: "TB" | "NTM";
  probability_tb: number;
  probability_tb_pct: number;
  confidence_pct: number;
  band: ConfidenceBand;
  inconclusive: boolean;
  explanation: string;
  disclaimer: string;
  is_demo: boolean;
  demo_banner: string | null;
  model: {
    name: string;
    version: string;
    trained_at: string | null;
    folds: number | null;
    is_demo: boolean;
  };
  validated_performance: {
    auc: number | null;
    sensitivity: number | null;
    specificity: number | null;
    cases: number | null;
    dataset: string | null;
  };
  warnings: string[];
  processing_seconds: number | null;
  step_seconds: Record<string, number>;
  lung_volume_ml: number | null;
  preview_count: number;
  heatmap?: HeatmapInfo | null;
  /** M-12: symptoms entered at upload (null = not entered) and the combined result. */
  symptoms?: string[] | null;
  combined?: CombinedResult | null;
  combined_note?: string | null;
  completed_at: string | null;
}

/** M-12 (FR-12.2, FR-12.3): the CT result combined with age, sex and symptoms. */
export interface CombinedResult {
  predicted_class: "TB" | "NTM";
  probability_tb_pct: number;
  confidence_pct: number;
  band: ConfidenceBand;
  inconclusive: boolean;
  explanation: string;
  age: number | null;
  sex: string | null;
  symptoms: string[];
  fusion_version: string;
  is_demo: boolean;
}

/** FR-12.1: the 12 symptoms of the dataset, in its order (keys sent to the API). */
export const SYMPTOMS: { key: string; label: string }[] = [
  { key: "chest_pain", label: "Chest pain" },
  { key: "cough", label: "Cough" },
  { key: "expectoration", label: "Expectoration" },
  { key: "fever", label: "Fever" },
  { key: "chest_tightness", label: "Chest tightness" },
  { key: "haemoptysis", label: "Haemoptysis" },
  { key: "gasp", label: "Gasp" },
  { key: "dyspnoea", label: "Dyspnoea" },
  { key: "chills", label: "Chills" },
  { key: "fatigue", label: "Fatigue" },
  { key: "night_sweats", label: "Night sweats" },
  { key: "weight_loss", label: "Weight loss" },
];

/** M-11 (FR-11.1 to FR-11.3): the Grad-CAM overlays of a case. */
export interface HeatmapInfo {
  label: string;
  target: "TB" | "NTM";
  count: number;
  top: number[];
  lung_share: number | null;
}

export interface CaseDetail {
  id: string;
  patient: { id: string; full_name: string; mr_number: string };
  status: CaseStatus;
  uploaded_at: string;
  uploaded_by: string | null;
  completed_at: string | null;
  failure_reason: string | null;
  timeline: TimelineEntry[];
  upload: { kind: "zip" | "dcm"; files: number; bytes: number; symptoms?: string[] | null };
  scan: ScanDetails | null;
  result: CaseResult | null;
}

export const getCase = (id: string) => apiFetch<CaseDetail>(`/api/cases/${id}`);

export const getResult = (id: string) => apiFetch<AiResult>(`/api/cases/${id}/result`);

export interface DoctorAssessment {
  feedback: string | null;
  doctor_name: string | null;
  reviewed_at: string | null;
}

export interface ComparisonScan {
  case_id: string;
  study_date: string | null;
  uploaded_at: string;
  completed_at: string | null;
  predicted_class: string;
  probability_tb_pct: number;
  model_version: string | null;
  is_demo: boolean;
  doctor_feedback: string | null;
  doctor_name: string | null;
  reviewed_at: string | null;
}

export interface CaseComparison {
  patient_id: string;
  previous: ComparisonScan | null;
  current: ComparisonScan;
  probability_change_points: number | null;
  comparable_models: boolean;
  comparison_note: string | null;
}

export const getCaseComparison = (id: string) =>
  apiFetch<CaseComparison>(`/api/cases/${id}/comparison`);

export const getDoctorAssessment = (id: string) =>
  apiFetch<DoctorAssessment>(`/api/cases/${id}/assessment`);

export const saveDoctorAssessment = (id: string, feedback: string) =>
  apiFetch<DoctorAssessment>(`/api/cases/${id}/assessment`, {
    method: "PUT",
    body: { feedback },
  });

/** The browser's time zone (e.g. "Asia/Karachi"), so the report date is in local time. */
function localTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/** FR-07.1: the PDF report of a completed case. The download is audited (FR-07.3). */
export function downloadReport(id: string): Promise<DownloadedFile> {
  const tz = localTimeZone();
  const query = tz ? `?tz=${encodeURIComponent(tz)}` : "";
  return apiFetchFile(`/api/cases/${id}/report${query}`, "CaviNet-report.pdf");
}

/** FR-06.4: preview slice `index` (0 = nearest the head) as an object URL for <img>. */
export async function getPreviewUrl(id: string, index: number): Promise<string> {
  return URL.createObjectURL(await apiFetchBlob(`/api/cases/${id}/previews/${index}`));
}

/** FR-11.2: the transparent heatmap overlay of preview slice `index`, as an object URL. */
export async function getHeatmapUrl(id: string, index: number): Promise<string> {
  return URL.createObjectURL(await apiFetchBlob(`/api/cases/${id}/heatmaps/${index}`));
}

export const NETWORK_ERROR =
  "The upload failed because the connection was lost. Check the connection and try again.";
export const UPLOAD_CANCELLED = "Upload cancelled.";
export const TOO_LARGE =
  "The upload is larger than the 1.5 GB limit. Upload only the chest CT series, or compress it as a .zip.";

interface XhrResult {
  status: number;
  body: unknown;
}

function send(
  url: string,
  files: File[],
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
  symptoms?: string[] | null,
): Promise<XhrResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Accept", "application/json");
    const token = getAccessToken();
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // Not JSON: the status code alone describes the problem.
      }
      resolve({ status: xhr.status, body });
    };
    xhr.onerror = () => reject(new ApiError(0, NETWORK_ERROR, "network_error"));
    xhr.onabort = () => reject(new ApiError(0, UPLOAD_CANCELLED, "cancelled"));
    signal?.addEventListener("abort", () => xhr.abort());
    const form = new FormData();
    if (symptoms) form.append("symptoms", JSON.stringify(symptoms));
    for (const file of files) form.append("files", file, file.name);
    xhr.send(form);
  });
}

/**
 * FR-04.1: upload one .zip or several .dcm files for a patient. Uses XMLHttpRequest because
 * fetch cannot report upload progress. Resolves with the new case (status "queued", or
 * "failed" with the reason); rejects with an ApiError for refused requests. `symptoms`
 * (FR-12.1): the ticked symptom keys; null or undefined when none were entered.
 */
export async function uploadScan(
  patientId: string,
  files: File[],
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
  symptoms?: string[] | null,
): Promise<CaseDetail> {
  const url = `/api/patients/${patientId}/cases`;
  if (!getAccessToken()) await refreshSession();
  let result = await send(url, files, onProgress, signal, symptoms);
  if (result.status === 401 && (await refreshSession())) {
    result = await send(url, files, onProgress, signal, symptoms);
  }
  if (result.status === 413 && result.body === null) {
    // nginx's own refusal (an HTML page) when the body is over its limit.
    throw new ApiError(413, TOO_LARGE, "upload_too_large");
  }
  if (result.status < 200 || result.status >= 300) {
    throw apiErrorFromBody(result.status, result.body);
  }
  return result.body as CaseDetail;
}
