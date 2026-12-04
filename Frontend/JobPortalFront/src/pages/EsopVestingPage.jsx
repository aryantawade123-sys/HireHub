import { useState } from "react";
import { FaChartLine, FaInfoCircle } from "react-icons/fa";
import apiClient from "../api/client";

const initialForm = {
  totalUnits: "",
  grantDate: "",
  asOfDate: "",
  cliffMonths: 12,
  vestingMonths: 48,
  frequency: "MONTHLY",
};

function formatUnits(value) {
  return new Intl.NumberFormat().format(value);
}

export default function EsopVestingPage() {
  const [form, setForm] = useState(initialForm);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setResult(null);
    setSubmitting(true);
    try {
      const response = await apiClient.post("/offers/vesting/calculate", {
        ...form,
        totalUnits: Number(form.totalUnits),
        cliffMonths: Number(form.cliffMonths),
        vestingMonths: Number(form.vestingMonths),
      });
      setResult(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "We couldn't calculate this schedule. Check the terms and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-lg sm:p-9">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-indigo-100">
            <FaChartLine aria-hidden="true" /> EQUITY PLANNING
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Understand your vesting schedule.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-indigo-100 sm:text-base">
            Estimate vested and unvested units from a grant date, cliff, and vesting cadence. Your terms are sent to HireHub to calculate and are not stored.
          </p>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.85fr]">
          <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Grant details</h2>
              <p className="mt-1 text-sm text-slate-500">Enter the schedule exactly as described in your offer documents.</p>
            </div>

            <label className="block text-sm font-semibold text-slate-700">
              Total grant units
              <input
                required
                name="totalUnits"
                type="number"
                min="1"
                max="1000000000"
                step="1"
                value={form.totalUnits}
                onChange={updateForm}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Grant date
                <input required name="grantDate" type="date" value={form.grantDate} onChange={updateForm} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Calculate as of
                <input required name="asOfDate" type="date" value={form.asOfDate} onChange={updateForm} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block text-sm font-semibold text-slate-700">
                Cliff (months)
                <input required name="cliffMonths" type="number" min="0" max="600" step="1" value={form.cliffMonths} onChange={updateForm} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Term (months)
                <input required name="vestingMonths" type="number" min="1" max="600" step="1" value={form.vestingMonths} onChange={updateForm} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Frequency
                <select name="frequency" value={form.frequency} onChange={updateForm} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly</option>
                </select>
              </label>
            </div>

            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            <button disabled={submitting} className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "Calculating..." : "Calculate vesting"}
            </button>
          </form>

          <aside className="space-y-5">
            {result ? (
              <section aria-live="polite" className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-7">
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">{result.status.replaceAll("_", " ")}</p>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{result.vestedPercentage}% vested</h2>
                <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${result.vestedPercentage}%` }} />
                </div>
                <dl className="mt-6 divide-y divide-slate-100">
                  <div className="flex justify-between py-3 text-sm"><dt className="text-slate-600">Vested units</dt><dd className="font-bold text-slate-900">{formatUnits(result.vestedUnits)}</dd></div>
                  <div className="flex justify-between py-3 text-sm"><dt className="text-slate-600">Unvested units</dt><dd className="font-bold text-slate-900">{formatUnits(result.unvestedUnits)}</dd></div>
                  <div className="flex justify-between py-3 text-sm"><dt className="text-slate-600">Completed months</dt><dd className="font-bold text-slate-900">{result.completedMonths} / {result.vestingMonths}</dd></div>
                </dl>
              </section>
            ) : (
              <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center sm:p-8">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-xl text-indigo-600"><FaChartLine aria-hidden="true" /></div>
                <h2 className="mt-4 font-bold text-slate-900">Your estimate will appear here</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">Add your grant terms to see vested units, remaining units, and schedule progress.</p>
              </section>
            )}
            <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <FaInfoCircle aria-hidden="true" className="mt-1 shrink-0" />
              <p>This is an estimate, not legal, financial, tax, valuation, or liquidity advice. Your grant agreement and employer's plan control.</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
