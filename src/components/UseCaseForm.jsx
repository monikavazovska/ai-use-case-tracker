import { useState } from 'react'
import { AI_TOOLS } from '../lib/useCases'
import { ErrorMessage, inputClass, labelClass } from './AuthCard'

const EMPTY = { title: '', problem: '', ai_tool: '', department_id: '', hours_saved_per_week: '0' }

// Form for creating a new use case (initial = null) or editing one.
// It only knows about the five editable fields; status and manager_comment
// are not part of the form at all.
export default function UseCaseForm({ initial, departments, onSave, onCancel }) {
  const [values, setValues] = useState(
    initial
      ? {
          title: initial.title,
          problem: initial.problem,
          ai_tool: initial.ai_tool ?? '',
          department_id: initial.department_id ?? '',
          hours_saved_per_week: String(initial.hours_saved_per_week),
        }
      : EMPTY,
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function set(field) {
    return (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  }

  function validate() {
    if (!values.title.trim()) return 'Title is required.'
    if (!values.problem.trim()) return 'Problem is required.'
    if (!values.ai_tool) return 'Please choose an AI tool.'
    if (!values.department_id) return 'Please choose a department.'
    const hours = Number(values.hours_saved_per_week)
    if (values.hours_saved_per_week === '' || Number.isNaN(hours) || hours < 0)
      return 'Hours saved per week must be 0 or more.'
    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const problem = validate()
    if (problem) {
      setError(problem)
      return
    }
    setError('')
    setSaving(true)
    try {
      await onSave(values)
      // On success the parent closes the form.
    } catch (err) {
      setError(`Could not save: ${err.message}`)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg bg-white p-5 shadow">
      <h2 className="text-lg font-semibold text-slate-800">{initial ? 'Edit use case' : 'New use case'}</h2>

      <div>
        <label htmlFor="title" className={labelClass}>
          Title *
        </label>
        <input id="title" type="text" required value={values.title} onChange={set('title')} className={inputClass} />
      </div>

      <div>
        <label htmlFor="problem" className={labelClass}>
          Problem *
        </label>
        <textarea
          id="problem"
          required
          rows={3}
          value={values.problem}
          onChange={set('problem')}
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="ai_tool" className={labelClass}>
            AI tool *
          </label>
          <select id="ai_tool" required value={values.ai_tool} onChange={set('ai_tool')} className={inputClass}>
            <option value="">Choose…</option>
            {AI_TOOLS.map((tool) => (
              <option key={tool} value={tool}>
                {tool}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="department_id" className={labelClass}>
            Department *
          </label>
          <select
            id="department_id"
            required
            value={values.department_id}
            onChange={set('department_id')}
            className={inputClass}
          >
            <option value="">Choose…</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          {departments.length === 0 && (
            <p className="mt-1 text-xs text-amber-700">No departments yet. Ask an admin to add them.</p>
          )}
        </div>

        <div>
          <label htmlFor="hours" className={labelClass}>
            Hours saved per week *
          </label>
          <input
            id="hours"
            type="number"
            required
            min="0"
            step="0.5"
            value={values.hours_saved_per_week}
            onChange={set('hours_saved_per_week')}
            className={inputClass}
          />
        </div>
      </div>

      <ErrorMessage text={error} />

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Create use case'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
