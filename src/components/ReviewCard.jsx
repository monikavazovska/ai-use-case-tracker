import { useState } from 'react'
import { STATUSES } from '../lib/useCases'
import { ErrorMessage, inputClass, labelClass } from './AuthCard'
import StatusBadge from './StatusBadge'

// One use case in the manager review list.
// The manager can change only status and manager_comment here.
export default function ReviewCard({ useCase, onSave }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const changed = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSave() {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      await onSave(status, comment)
      setComment(comment.trim())
      setSaved(true)
    } catch (err) {
      setError(`Could not save: ${err.message}`)
    }
    setSaving(false)
  }

  const idPrefix = `review-${useCase.id}`

  return (
    <article className="rounded-lg bg-white p-5 shadow">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{useCase.title}</h3>
          <p className="text-sm text-slate-500">by {useCase.profiles?.full_name || 'Unknown author'}</p>
        </div>
        <StatusBadge status={useCase.status} />
      </div>

      <p className="mt-2 whitespace-pre-line text-slate-700">{useCase.problem}</p>

      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
        <div>
          <dt className="inline font-medium">AI tool: </dt>
          <dd className="inline">{useCase.ai_tool ?? '—'}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Department: </dt>
          <dd className="inline">{useCase.departments?.name ?? '—'}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Hours saved / week: </dt>
          <dd className="inline">{useCase.hours_saved_per_week}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Created: </dt>
          <dd className="inline">{new Date(useCase.created_at).toLocaleDateString()}</dd>
        </div>
      </dl>

      <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[12rem_1fr]">
        <div>
          <label htmlFor={`${idPrefix}-status`} className={labelClass}>
            Status
          </label>
          <select
            id={`${idPrefix}-status`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setSaved(false)
            }}
            className={inputClass}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-comment`} className={labelClass}>
            Manager comment
          </label>
          <textarea
            id={`${idPrefix}-comment`}
            rows={2}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value)
              setSaved(false)
            }}
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <ErrorMessage text={error} />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !changed}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          {saved && !changed && <span className="text-sm text-green-700">Saved</span>}
        </div>
      </div>
    </article>
  )
}
