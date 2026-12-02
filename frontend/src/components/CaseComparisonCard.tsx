import { useQuery } from "@tanstack/react-query";

import { getCaseComparison, type ComparisonScan } from "../api/cases";
import { formatDate, formatDateTime } from "../format";
import { Alert, Loading } from "./ui";

function ScanColumn({ title, scan }: { title: string; scan: ComparisonScan }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <dl className="mt-3 space-y-2">
        <div>
          <dt className="text-xs uppercase text-slate-500">Scan date</dt>
          <dd className="text-sm text-slate-800">
            {scan.study_date ? formatDate(scan.study_date) : formatDateTime(scan.uploaded_at)}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-slate-500">Predicted class</dt>
          <dd className="text-lg font-semibold text-slate-800">{scan.predicted_class}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-slate-500">Probability of TB</dt>
          <dd className="text-2xl font-bold text-slate-900">{scan.probability_tb_pct.toFixed(1)}%</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-slate-500">Model version</dt>
          <dd className="text-sm text-slate-800">{scan.model_version ?? "Not recorded"}</dd>
        </div>
      </dl>
      <div className="mt-4 border-t border-slate-200 pt-3">
        <h4 className="text-sm font-semibold text-slate-800">Doctor's feedback</h4>
        {scan.doctor_feedback ? (
          <>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{scan.doctor_feedback}</p>
            <p className="mt-2 text-xs text-slate-500">
              {scan.doctor_name ? `Reviewed by ${scan.doctor_name}` : "Doctor not available"}
              {scan.reviewed_at ? ` · ${formatDateTime(scan.reviewed_at)}` : ""}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No doctor feedback saved for this scan.</p>
        )}
      </div>
    </div>
  );
}

export function CaseComparisonCard({ caseId }: { caseId: string }) {
  const comparison = useQuery({
    queryKey: ["case-comparison", caseId],
    queryFn: () => getCaseComparison(caseId),
  });

  return (
    <section aria-labelledby="comparison-title" className="rounded-lg bg-white p-6 shadow-sm">
      <h2 id="comparison-title" className="text-lg font-semibold text-slate-800">
        Previous CT Scan Comparison
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        The latest earlier completed CT scan for this same patient is used for comparison.
      </p>
      {comparison.isPending && <Loading>Loading previous scan comparison…</Loading>}
      {comparison.isError && <div className="mt-3"><Alert tone="error">{(comparison.error as Error).message}</Alert></div>}
      {comparison.data && (
        <div className="mt-4 space-y-4">
          {!comparison.data.previous ? (
            <Alert tone="info">{comparison.data.comparison_note}</Alert>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <ScanColumn title="Previous CT scan" scan={comparison.data.previous} />
                <ScanColumn title="Current CT scan" scan={comparison.data.current} />
              </div>
              {comparison.data.comparable_models ? (
                <div className="rounded-md bg-slate-50 p-4">
                  <p className="text-xs uppercase text-slate-500">Change in TB probability</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {comparison.data.probability_change_points! > 0 ? "+" : ""}
                    {comparison.data.probability_change_points!.toFixed(1)} percentage points
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Calculated as current probability minus previous probability.
                  </p>
                </div>
              ) : (
                <Alert tone="warning">{comparison.data.comparison_note}</Alert>
              )}
            </>
          )}
          <p className="text-xs text-slate-500">
            AI probabilities are decision-support estimates, not a diagnosis or proof of clinical improvement/worsening. Interpret them with the CT findings and clinical assessment.
          </p>
        </div>
      )}
    </section>
  );
}
