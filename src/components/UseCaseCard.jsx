const STATUS_STYLES = {
  Idea: 'bg-slate-100 text-slate-700',
  Testing: 'bg-amber-100 text-amber-800',
  'In use': 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
}

// One use case in the list. status and manager_comment are shown read-only:
// only a manager can change them.
export default function UseCaseCard({ useCase, onEdit, onDelete, busy }) {
  return (
    <article className="rounded-lg bg-white p-5 shadow">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-lg font-semibold text-slate-800">{useCase.title}</h3>
        <span
          className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${STATUS_STYLES[useCase.status] ?? STATUS_STYLES.Idea}`}
        >
          {useCase.status}
        </span>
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

      <div className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
        <span className="font-medium text-slate-700">Manager comment: </span>
        <span className="text-slate-600">{useCase.manager_comment || 'No comment yet.'}</span>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onEdit}
          disabled={busy}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    </article>
  )
}
