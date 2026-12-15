import { useEffect, useState } from 'react'
import { ErrorMessage } from '../components/AuthCard'
import BarList from '../components/BarList'
import { computeDashboardStats, formatHours } from '../lib/dashboardStats'
import { fetchAllUseCases, fetchDepartments } from '../lib/useCases'

function Section({ title, note, children }) {
  return (
    <section className="rounded-lg bg-white p-5 shadow">
      <h2 className="text-base font-semibold text-slate-800">{title}</h2>
      {note && <p className="mb-4 text-sm text-slate-500">{note}</p>}
      {children}
    </section>
  )
}

// Manager dashboard. All numbers are calculated in the browser from the
// use cases the database lets this user read (RLS: managers read all).
export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchAllUseCases(), fetchDepartments()])
      .then(([useCases, departments]) => {
        if (!cancelled) setData(computeDashboardStats(useCases, departments))
      })
      .catch((err) => {
        if (!cancelled) setError(`Could not load the dashboard: ${err.message}`)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>

      <ErrorMessage text={error} />

      {!data && !error && <p className="text-slate-500">Loading…</p>}

      {data && data.totalUseCases === 0 && <p className="text-slate-500">No use cases yet.</p>}

      {data && data.totalUseCases > 0 && (
        <>
          <section className="rounded-lg bg-white p-6 shadow">
            <p className="text-sm font-medium text-slate-600">Weekly hours saved</p>
            <p className="mt-1 text-5xl font-bold tabular-nums text-slate-900">{formatHours(data.totalHoursInUse)}</p>
            <p className="mt-2 text-sm text-slate-500">
              From {data.inUseCount} use {data.inUseCount === 1 ? 'case' : 'cases'} with status “In use” (of{' '}
              {data.totalUseCases} in total)
            </p>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Use cases per status">
              <BarList items={data.countByStatus} />
            </Section>

            <Section title="Most used AI tools" note="Number of use cases per tool, all statuses">
              <BarList items={data.useCasesByTool} />
            </Section>

            <Section title="Hours saved per department" note="Weekly hours, only use cases “In use”">
              <BarList items={data.hoursByDepartment} format={formatHours} unit=" h" />
            </Section>
          </div>
        </>
      )}
    </main>
  )
}
