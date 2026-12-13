const REPO_URL = 'https://github.com/monikavazovska/ai-use-case-tracker'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-4 text-center text-sm text-slate-500">
        AI Use-Case Tracker ·{' '}
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
          GitHub repository
        </a>
      </div>
    </footer>
  )
}
