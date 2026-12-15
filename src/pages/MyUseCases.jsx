import { useEffect, useState } from 'react'
import { ErrorMessage } from '../components/AuthCard'
import UseCaseCard from '../components/UseCaseCard'
import UseCaseForm from '../components/UseCaseForm'
import { createUseCase, deleteUseCase, fetchDepartments, fetchMyUseCases, updateUseCase } from '../lib/useCases'

// Employee page: list, create, edit and delete your own use cases.
export default function MyUseCases({ userId }) {
  const [useCases, setUseCases] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // Load (and reload after every change) the use cases and departments.
  useEffect(() => {
    let cancelled = false
    Promise.all([fetchMyUseCases(userId), fetchDepartments()])
      .then(([myUseCases, deps]) => {
        if (cancelled) return
        setUseCases(myUseCases)
        setDepartments(deps)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(`Could not load your use cases: ${err.message}`)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const reload = () => setReloadKey((k) => k + 1)

  async function handleCreate(values) {
    await createUseCase(userId, values)
    setCreating(false)
    reload()
  }

  async function handleUpdate(id, values) {
    await updateUseCase(id, values)
    setEditingId(null)
    reload()
  }

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setError('')
    setDeletingId(useCase.id)
    try {
      await deleteUseCase(useCase.id)
      reload()
    } catch (err) {
      setError(`Could not delete: ${err.message}`)
    }
    setDeletingId(null)
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-slate-800">My use cases</h1>
        {!creating && (
          <button
            type="button"
            onClick={() => {
              setCreating(true)
              setEditingId(null)
            }}
            className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
          >
            New use case
          </button>
        )}
      </div>

      <ErrorMessage text={error} />

      {creating && (
        <UseCaseForm initial={null} departments={departments} onSave={handleCreate} onCancel={() => setCreating(false)} />
      )}

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : useCases.length === 0 ? (
        <p className="text-slate-500">You have not added any use cases yet.</p>
      ) : (
        <div className="space-y-4">
          {useCases.map((uc) =>
            editingId === uc.id ? (
              <UseCaseForm
                key={uc.id}
                initial={uc}
                departments={departments}
                onSave={(values) => handleUpdate(uc.id, values)}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <UseCaseCard
                key={uc.id}
                useCase={uc}
                busy={deletingId === uc.id}
                onEdit={() => {
                  setEditingId(uc.id)
                  setCreating(false)
                }}
                onDelete={() => handleDelete(uc)}
              />
            ),
          )}
        </div>
      )}
    </main>
  )
}
