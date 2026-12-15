import { useEffect, useState } from 'react'
import { ErrorMessage, inputClass, labelClass } from '../components/AuthCard'
import ReviewCard from '../components/ReviewCard'
import { STATUSES, fetchAllUseCases, fetchDepartments, reviewUseCase } from '../lib/useCases'

// Manager page: all use cases with author names, filters by status and
// department, and status / manager_comment updates.
// Only shown to managers in the UI; the database enforces the real rules.
export default function ManagerReview() {
  const [useCases, setUseCases] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchAllUseCases(), fetchDepartments()])
      .then(([all, deps]) => {
        if (cancelled) return
        setUseCases(all)
        setDepartments(deps)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(`Could not load use cases: ${err.message}`)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Saves the review, then updates that one use case in the list
  // (no full reload, so the filters and scroll position stay).
  async function handleSave(id, status, comment) {
    await reviewUseCase(id, status, comment)
    setUseCases((list) =>
      list.map((uc) => (uc.id === id ? { ...uc, status, manager_comment: comment.trim() || null } : uc)),
    )
  }

  const visible = useCases.filter(
    (uc) =>
      (!statusFilter || uc.status === statusFilter) && (!departmentFilter || uc.department_id === departmentFilter),
  )

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800">Review use cases</h1>

      <div className="flex flex-wrap items-end gap-4 rounded-lg bg-white p-4 shadow">
        <div className="w-48">
          <label htmlFor="filter-status" className={labelClass}>
            Status
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="w-48">
          <label htmlFor="filter-department" className={labelClass}>
            Department
          </label>
          <select
            id="filter-department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className={inputClass}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        {!loading && (
          <p className="pb-2 text-sm text-slate-500">
            Showing {visible.length} of {useCases.length}
          </p>
        )}
      </div>

      <ErrorMessage text={error} />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="text-slate-500">No use cases match these filters.</p>
      ) : (
        <div className="space-y-4">
          {visible.map((uc) => (
            <ReviewCard key={uc.id} useCase={uc} onSave={(status, comment) => handleSave(uc.id, status, comment)} />
          ))}
        </div>
      )}
    </main>
  )
}
