const currencies = ["USD", "CAD", "EUR", "GBP", "INR", "AUD", "SGD", "JPY", "KWD"];
const periods = [
  { value: "ANNUAL", label: "Per year" },
  { value: "MONTHLY", label: "Per month" },
  { value: "HOURLY", label: "Per hour" },
];

export default function CompensationFields({ job, onChange }) {
  const updateCompensation = (event) => {
    const { name, value } = event.target;
    const normalizedValue = value === "" ? null : value;
    const next = { [name]: normalizedValue };
    if ((name === "compensationMinimum" || name === "compensationMaximum") && value !== "") {
      if (!job.compensationCurrency) next.compensationCurrency = "USD";
      if (!job.compensationPeriod) next.compensationPeriod = "ANNUAL";
    }
    const nextMinimum = name === "compensationMinimum" ? normalizedValue : job.compensationMinimum;
    const nextMaximum = name === "compensationMaximum" ? normalizedValue : job.compensationMaximum;
    if (nextMinimum == null && nextMaximum == null) {
      next.compensationCurrency = null;
      next.compensationPeriod = null;
    }
    onChange(next);
  };

  return (
    <fieldset className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
      <legend className="px-2 text-sm font-bold text-slate-800">Compensation range (optional)</legend>
      <p className="mb-4 text-xs leading-5 text-slate-600">
        Share a range to help candidates compare roles. Both amounts, currency, and pay period are required together.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Minimum
          <input
            type="number"
            name="compensationMinimum"
            min="0"
            step="0.001"
            value={job.compensationMinimum ?? ""}
            onChange={updateCompensation}
            placeholder="e.g. 80000"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Maximum
          <input
            type="number"
            name="compensationMaximum"
            min="0"
            step="0.001"
            value={job.compensationMaximum ?? ""}
            onChange={updateCompensation}
            placeholder="e.g. 120000"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Currency
          <select
            name="compensationCurrency"
            value={job.compensationCurrency ?? ""}
            onChange={updateCompensation}
            disabled={job.compensationMinimum == null && job.compensationMaximum == null}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">Select currency</option>
            {currencies.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Pay period
          <select
            name="compensationPeriod"
            value={job.compensationPeriod ?? ""}
            onChange={updateCompensation}
            disabled={job.compensationMinimum == null && job.compensationMaximum == null}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">Select period</option>
            {periods.map((period) => <option key={period.value} value={period.value}>{period.label}</option>)}
          </select>
        </label>
      </div>
    </fieldset>
  );
}
