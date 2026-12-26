export default function formatCompensation(job) {
  if (job.salary) return job.salary;
  const { compensationMinimum: low, compensationMaximum: high, compensationCurrency: currency = 'USD' } = job;
  if (low == null && high == null) return 'Salary undisclosed';
  const money = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0
  });
  const range = low == null ? 'Up to ' + money.format(high) : high == null ? 'From ' + money.format(low)
    : money.format(low) + ' – ' + money.format(high);
  const period = { ANNUAL: 'year', MONTHLY: 'month', HOURLY: 'hour' }[job.compensationPeriod];
  return period ? range + ' / ' + period : range;
}
