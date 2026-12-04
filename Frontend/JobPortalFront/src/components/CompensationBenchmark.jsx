import { useState } from "react";
import { FaChartBar, FaInfoCircle } from "react-icons/fa";
import apiClient from "../api/client";

const initialSearch = {
  title: "",
  location: "",
  currency: "USD",
  period: "ANNUAL",
};

export default function CompensationBenchmark() {
  const [search, setSearch] = useState(initialSearch);
  const [benchmark, setBenchmark] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (event) => {
    const { name, value } = event.target;
    setSearch((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setBenchmark(null);
    setMessage("");
    setLoading(true);
    try {
      const response = await apiClient.get("/jobs/compensation/benchmark", { params: search });
      setBenchmark(response.data);
    } catch (error) {
      if (error.response?.status === 404) {
        setMessage("There aren't enough matching salary disclosures to show a privacy-protective benchmark yet.");
      } else {
        setMessage(error.response?.data?.message || "Unable to load the benchmark right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm"><FaChartBar aria-hidden="true" /></span>
        <div>
          <h2 className="font-bold text-slate-900">Compare posted salary ranges</h2>
          <p className="mt-1 text-sm text-slate-600">See an estimate from active HireHub listings. At least three matching ranges are needed.</p>
        </div>
      </div>
      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold text-slate-700">
          Role keywords
          <input required name="title" value={search.title} onChange={update} maxLength={200} placeholder="e.g. frontend engineer" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Location (optional)
          <input name="location" value={search.location} onChange={update} maxLength={200} placeholder="e.g. Remote" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Currency
          <select name="currency" value={search.currency} onChange={update} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
            {["USD", "CAD", "EUR", "GBP", "INR", "AUD", "SGD", "JPY", "KWD"].map((currency) => <option key={currency} value={currency}>{currency}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Pay period
          <select name="period" value={search.period} onChange={update} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100">
            <option value="ANNUAL">Annual</option>
            <option value="MONTHLY">Monthly</option>
            <option value="HOURLY">Hourly</option>
          </select>
        </label>
        <button disabled={loading} className="self-end rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? "Checking..." : "View benchmark"}
        </button>
      </form>

      {message && <p role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{message}</p>}
      {benchmark && (
        <div aria-live="polite" className="mt-4 rounded-xl border border-indigo-100 bg-white p-4">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["Lowest posted", benchmark.minimum],
              ["Average range midpoint", benchmark.averageRangeMidpoint],
              ["Highest posted", benchmark.maximum],
            ].map(([label, amount]) => (
              <div key={label}>
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">
                  {new Intl.NumberFormat(undefined, { style: "currency", currency: benchmark.currency, maximumFractionDigits: 3 }).format(amount)}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Based on {benchmark.sampleCount} active postings. This listing-derived estimate is not verified survey data.
          </p>
        </div>
      )}
      <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-500"><FaInfoCircle aria-hidden="true" className="mt-0.5 shrink-0" />Only anonymized aggregate figures are shown; results are hidden for fewer than three matching postings.</p>
    </section>
  );
}
