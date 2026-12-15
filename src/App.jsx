import { useState } from 'react'
import Footer from './components/Footer'
import Header from './components/Header'
import { useAuth } from './lib/useAuth'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import ManagerReview from './pages/ManagerReview'
import MyUseCases from './pages/MyUseCases'
import SignUp from './pages/SignUp'

function App() {
  const { session, profile, loading } = useAuth()
  const [authPage, setAuthPage] = useState('login') // 'login' or 'signup'
  const [view, setView] = useState('mine') // 'mine', or for managers also 'review' / 'dashboard'

  const isManager = profile?.role === 'manager'

  let content
  if (loading) {
    content = (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-slate-500">Loading…</p>
      </main>
    )
  } else if (!session) {
    // Logged out: only the login and sign-up pages are reachable.
    content =
      authPage === 'signup' ? (
        <SignUp onGoToLogin={() => setAuthPage('login')} />
      ) : (
        <Login onGoToSignUp={() => setAuthPage('signup')} />
      )
  } else {
    content = (
      <>
        <Header
          profile={profile}
          email={session.user.email}
          isManager={isManager}
          view={view}
          onChangeView={setView}
        />
        {isManager && view === 'review' ? (
          <ManagerReview />
        ) : isManager && view === 'dashboard' ? (
          <Dashboard />
        ) : (
          <MyUseCases userId={session.user.id} />
        )}
      </>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {content}
      <Footer />
    </div>
  )
}

export default App
