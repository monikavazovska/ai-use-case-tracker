// Home page for logged-in users. Use case features come in later branches.
export default function Home({ profile, email }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800">Welcome, {profile?.full_name || email}</h1>
      <p className="mt-2 text-slate-600">
        Your role:{' '}
        <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
          {profile?.role ?? 'loading…'}
        </span>
      </p>
    </main>
  )
}
