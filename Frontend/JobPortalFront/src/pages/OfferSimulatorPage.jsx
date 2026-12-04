import { useMemo, useState } from "react";
import { FaBalanceScale, FaInfoCircle, FaRegLightbulb } from "react-icons/fa";

const currencies = ["USD", "CAD", "EUR", "GBP", "INR", "AUD", "SGD"];
const initialOffers = [
  {
    name: "Offer A",
    role: "",
    baseSalary: 0,
    bonusPercent: 0,
    signingBonus: 0,
    equityGrant: 0,
    vestYears: 4,
    annualBenefits: 0,
  },
  {
    name: "Offer B",
    role: "",
    baseSalary: 0,
    bonusPercent: 0,
    signingBonus: 0,
    equityGrant: 0,
    vestYears: 4,
    annualBenefits: 0,
  },
];

function nonNegative(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function calculateOffer(offer) {
  const base = nonNegative(offer.baseSalary);
  const bonus = base * nonNegative(offer.bonusPercent) / 100;
  const signing = nonNegative(offer.signingBonus);
  const equity = nonNegative(offer.equityGrant) / Math.max(1, nonNegative(offer.vestYears));
  const benefits = nonNegative(offer.annualBenefits);

  return {
    recurringCash: base + bonus,
    firstYearCash: base + bonus + signing,
    estimatedAnnualTotal: base + bonus + equity + benefits,
    firstYearTotal: base + bonus + signing + equity + benefits,
  };
}

function money(value, currency) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(Number.isFinite(value) ? value : 0);
  } catch {
    return `${currency} ${Math.round(Number.isFinite(value) ? value : 0).toLocaleString()}`;
  }
}

function OfferForm({ offer, currency, onChange }) {
  const numberField = (key, label, description, step = "1000", unit = currency) => (
    <label className="block">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
      <div className="mt-2 flex rounded-xl border border-slate-200 bg-white focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
        <span className="flex items-center border-r border-slate-100 px-3 text-sm font-medium text-slate-500">{unit}</span>
        <input
          type="number"
          min="0"
          step={step}
          value={offer[key]}
          onChange={(event) => onChange(key, event.target.value)}
          className="min-w-0 flex-1 rounded-r-xl px-3 py-3 text-sm text-slate-900 outline-none"
          inputMode="decimal"
        />
      </div>
    </label>
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">{offer.name}</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Compensation details</h2>
        </div>
        <FaBalanceScale aria-hidden="true" className="text-xl text-indigo-200" />
      </div>
      <div className="space-y-4">
        <label className="block">
          <span className="text-sm font-semibold text-slate-800">Role or company (optional)</span>
          <input
            value={offer.role}
            onChange={(event) => onChange("role", event.target.value)}
            maxLength={80}
            placeholder="e.g. Product Designer"
            className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
        </label>
        {numberField("baseSalary", "Base salary", "Annual amount")}
        <div className="grid gap-4 sm:grid-cols-2">
          {numberField("bonusPercent", "Target bonus", "Percent of base", "0.5", "%")}
          {numberField("signingBonus", "Signing bonus", "One-time, first year")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {numberField("equityGrant", "Equity grant value", "Total estimated grant value")}
          <label className="block">
            <span className="text-sm font-semibold text-slate-800">Vesting period</span>
            <span className="mt-0.5 block text-xs text-slate-500">Years used to annualize equity</span>
            <select
              value={offer.vestYears}
              onChange={(event) => onChange("vestYears", event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            >
              {[1, 2, 3, 4, 5].map((years) => (
                <option key={years} value={years}>{years} {years === 1 ? "year" : "years"}</option>
              ))}
            </select>
          </label>
        </div>
        {numberField("annualBenefits", "Annual benefits estimate", "Optional employer-paid value")}
      </div>
    </section>
  );
}

export default function OfferSimulatorPage() {
  const [currency, setCurrency] = useState("USD");
  const [offers, setOffers] = useState(initialOffers);
  const totals = useMemo(() => offers.map(calculateOffer), [offers]);
  const difference = totals[0].firstYearTotal - totals[1].firstYearTotal;
  const preferred = difference > 0 ? 0 : difference < 0 ? 1 : -1;

  const updateOffer = (index, key, value) => {
    setOffers((current) => current.map((offer, offerIndex) =>
      offerIndex === index ? { ...offer, [key]: value } : offer
    ));
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:py-10">
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-lg sm:p-9">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100">
                <FaBalanceScale aria-hidden="true" /> OFFER SIMULATOR
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Compare the whole offer.</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 sm:text-base">
                Explore annual cash, one-time signing pay, estimated equity vesting, and benefits side by side.
                Use the same currency for both offers; values are not converted. Your entries stay in this browser session.
              </p>
            </div>
            <label className="min-w-36">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-indigo-100">Offer currency (same for both)</span>
              <select
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-3 text-sm font-semibold text-white outline-none focus:ring-2 focus:ring-white/40 [&>option]:text-slate-900"
              >
                {currencies.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>
        </header>

        <section aria-live="polite" className="grid gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-5 sm:grid-cols-3 sm:items-center">
          <div className="sm:col-span-1">
            <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Estimated first-year total</p>
            <p className="mt-1 text-xs text-slate-600">Illustrative value, not guaranteed compensation</p>
          </div>
          {offers.map((offer, index) => (
            <div key={offer.name} className="rounded-xl bg-white/80 p-3">
              <p className="text-xs font-semibold text-slate-500">{offer.role || offer.name}</p>
              <p className={`mt-1 text-xl font-extrabold ${preferred === index ? "text-indigo-800" : "text-slate-900"}`}>
                {money(totals[index].firstYearTotal, currency)}
              </p>
            </div>
          ))}
          {preferred !== -1 && difference !== 0 && (
            <p className="text-sm text-indigo-800 sm:col-span-3">
              {offers[preferred].role || offers[preferred].name} is higher by an estimated{" "}
              <strong>{money(Math.abs(difference), currency)}</strong> in first-year total value.
            </p>
          )}
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          {offers.map((offer, index) => (
            <OfferForm
              key={offer.name}
              offer={offer}
              currency={currency}
              onChange={(key, value) => updateOffer(index, key, value)}
            />
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Side-by-side breakdown</h2>
            <p className="mt-1 text-xs text-slate-500">Equity is annualized evenly across the selected vesting period.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Compensation</th>
                  {offers.map((offer) => (
                    <th key={offer.name} scope="col" className="px-5 py-3 font-semibold">{offer.role || offer.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {[
                  ["Recurring annual cash", "recurringCash"],
                  ["First-year cash (incl. sign-on)", "firstYearCash"],
                  ["Annualized equity estimate", null],
                  ["Annual benefits estimate", "annualBenefits"],
                  ["Estimated annual total", "estimatedAnnualTotal"],
                  ["Estimated first-year total", "firstYearTotal"],
                ].map(([label, key]) => (
                  <tr key={label}>
                    <th scope="row" className="px-5 py-3 font-medium">{label}</th>
                    {offers.map((offer, index) => {
                      const amount = key ? totals[index][key] : nonNegative(offer.equityGrant) / Math.max(1, nonNegative(offer.vestYears));
                      return <td key={offer.name} className="px-5 py-3 font-semibold">{money(amount, currency)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="grid gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950 sm:grid-cols-[auto_1fr]">
          <FaInfoCircle aria-hidden="true" className="mt-1 text-amber-700" />
          <div>
            <p className="font-bold">Estimates, not financial advice</p>
            <p className="mt-1">
              Bonus is assumed to pay at 100% of target. Equity is a simple grant-value estimate divided by vesting years;
              it does not model taxes, share-price changes, liquidity, vesting cliffs, or forfeiture. Benefits are user-entered
              estimates. Compare written offer terms and consult a qualified professional for tax or investment advice.
            </p>
          </div>
          <FaRegLightbulb aria-hidden="true" className="mt-1 text-amber-700" />
          <p className="text-xs text-amber-900">
            No offer data is saved or sent to HireHub. Refreshing the page clears your comparison.
          </p>
        </aside>
      </div>
    </main>
  );
}
