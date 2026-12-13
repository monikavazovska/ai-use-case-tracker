// Shared layout and styles for the Login and SignUp pages.

export const labelClass = 'mb-1 block text-sm font-medium text-slate-700'

export const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'

export const primaryButtonClass =
  'w-full rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50'

export function AuthCard({ subtitle, children }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow">
        <h1 className="mb-1 text-2xl font-bold text-slate-800">AI Use-Case Tracker</h1>
        <p className="mb-6 text-slate-500">{subtitle}</p>
        {children}
      </div>
    </main>
  )
}

export function ErrorMessage({ text }) {
  if (!text) return null
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {text}
    </p>
  )
}
