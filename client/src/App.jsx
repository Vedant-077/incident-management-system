import { useEffect, useMemo, useState } from 'react'

const configuredApi = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '')
const API = configuredApi || (import.meta.env.DEV ? 'http://localhost:5000/api' : null)
const statuses = ['open', 'in_progress', 'resolved']
const severities = ['low', 'medium', 'high', 'critical']
const categories = ['Server', 'Database', 'Network', 'Application']
const emptyForm = { title: '', description: '', severity: 'medium', category: 'Application', assignedTo: '' }

async function request(path, { token, ...options } = {}) {
  if (!API) throw new Error('The API URL is not configured. Set VITE_API_URL for this deployment.')
  const response = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.message || body.error?.message || 'Request failed. Please try again.')
  }
  return response.status === 204 ? null : response.json()
}

const pretty = (value) => value.replace('_', ' ')
const formatDate = (value) => value ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value)) : '—'

function App() {
  const [session, setSession] = useState(() => { try { return JSON.parse(localStorage.getItem('incident-session')) } catch { return null } })
  const [incidents, setIncidents] = useState([])
  const [counts, setCounts] = useState({ all: 0, open: 0, in_progress: 0, resolved: 0, critical: 0 })
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [mode, setMode] = useState('login')
  const [statusFilter, setStatusFilter] = useState('all')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const visibleIncidents = useMemo(() => incidents.filter((item) => `${item.title} ${item.description} ${item.assignedTo}`.toLowerCase().includes(search.toLowerCase())), [incidents, search])

  function signOut() {
    localStorage.removeItem('incident-session'); setSession(null); setIncidents([]); setError('')
  }

  async function loadIncidents(page = 1) {
    if (!session?.token) return
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' })
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (severityFilter !== 'all') params.set('severity', severityFilter)
      if (categoryFilter !== 'all') params.set('category', categoryFilter)
      const data = await request(`/incidents?${params}`, { token: session.token })
      setIncidents(data.incidents); setCounts(data.counts); setPagination(data.pagination)
    } catch (err) {
      setError(err.message)
      if (err.message.includes('session expired')) signOut()
    } finally { setLoading(false) }
  }

  useEffect(() => { if (session?.token) loadIncidents(1) }, [session?.token, statusFilter, severityFilter, categoryFilter])

  async function authenticate(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const payload = Object.fromEntries(new FormData(event.currentTarget))
      const result = await request(`/auth/${mode === 'login' ? 'login' : 'register'}`, { method: 'POST', body: JSON.stringify(payload) })
      localStorage.setItem('incident-session', JSON.stringify(result)); setSession(result)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  function startCreate() { setForm(emptyForm); setEditingId(''); setError('') }
  function startEdit(item) {
    setEditingId(item._id)
    setForm({ title: item.title, description: item.description || '', severity: item.severity || 'medium', category: item.category || 'Application', assignedTo: item.assignedTo || '' })
    setError('')
  }
  function cancelEdit() { setEditingId(''); setForm(emptyForm) }

  async function saveIncident(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      if (editingId) await request(`/incidents/${editingId}`, { token: session.token, method: 'PATCH', body: JSON.stringify(form) })
      else await request('/incidents', { token: session.token, method: 'POST', body: JSON.stringify(form) })
      cancelEdit(); await loadIncidents(1)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  async function changeStatus(item, status) {
    setError('')
    try {
      await request(`/incidents/${item._id}`, { token: session.token, method: 'PATCH', body: JSON.stringify({ status }) })
      await loadIncidents(pagination.page)
    } catch (err) { setError(err.message) }
  }

  async function removeIncident(item) {
    setError('')
    try {
      await request(`/incidents/${item._id}`, { token: session.token, method: 'DELETE' })
      await loadIncidents(incidents.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page)
    } catch (err) { setError(err.message) }
  }

  if (!session?.token) return <main className="auth-page">
    <div className="auth-brand"><div className="brand-mark">P</div><span>Pulse<span className="brand-light">desk</span></span></div>
    <section className="auth-card"><div className="eyebrow">INCIDENT MANAGEMENT</div><h1>{mode === 'login' ? 'Welcome back' : 'Create account'}</h1>
      {error && <div className="alert" role="alert">{error}</div>}
      <form onSubmit={authenticate} className="auth-form">
        {mode === 'register' && <label>Name<input name="name" placeholder="Your name" required maxLength="80" autoComplete="name" /></label>}
        <label>Email<input name="email" type="email" placeholder="you@company.com" required autoComplete="email" /></label>
        <label>Password<input name="password" type="password" placeholder="At least 8 characters" required minLength="8" maxLength="128" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        <button className="primary-button full-button" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
      <div className="auth-switch">{mode === 'login' ? 'Need an account?' : 'Already registered?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></div>
    </section>
  </main>

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="auth-brand"><div className="brand-mark">P</div><span>Pulse<span className="brand-light">desk</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      <div className="workspace"><span className="workspace-avatar">{session.user.name.slice(0, 1).toUpperCase()}</span><span className="workspace-name">Incident response<small>Shared workspace</small></span></div>
      <div className="nav-label">OPERATIONS</div><div className="nav-item selected"><span className="nav-icon">Incidents</span></div>
      <div className="sidebar-note"><strong>Incident queue</strong><p>Review updates and track ownership.</p></div>
      <div className="profile"><div className="profile-name">{session.user.name}<small>{session.user.email}</small></div><button className="logout-button" onClick={signOut}>Log out</button></div>
    </aside>

    <main className="main-content">
      <header className="topbar"><div><span className="breadcrumb-muted">Workspace</span><span className="breadcrumb-sep">/</span><strong>Incidents</strong></div><div className="topbar-right">Signed in as {session.user.name}</div></header>
      <div className="page-wrap">
        <div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>Incidents</h1><p className="muted">Review and update incidents across the workspace.</p></div></div>
        {error && <div className="alert page-alert" role="alert">{error}<button onClick={() => setError('')}>Dismiss</button></div>}

        <section className="stats-grid" aria-label="Incident counts">
          {[['All incidents', counts.all, 'All records', 'ALL', 'stat-blue'], ['Open', counts.open, 'Needs attention', 'OP', 'stat-orange'], ['In progress', counts.in_progress, 'Being worked on', 'IP', 'stat-violet'], ['Resolved', counts.resolved, 'Closed out', 'OK', 'stat-green'], ['Critical', counts.critical, 'Critical severity', 'CR', 'stat-red']].map(([label, count, sub, mark, cls]) => <article className="stat-card" key={label}><div className={`stat-icon ${cls}`}>{mark}</div><div className="stat-label">{label}</div><div className="stat-value">{count}</div><div className="stat-sub">{sub}</div></article>)}
        </section>

        <section className="new-incident panel">
          <div className="section-heading"><div><h2>{editingId ? 'Edit incident' : 'Report an incident'}</h2><p className="muted">{editingId ? 'Update the incident details below.' : 'Add an incident to the shared queue.'}</p></div></div>
          <form className="incident-form extended-form" onSubmit={saveIncident}>
            <label className="title-field">Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Incident title" required maxLength="140" /></label>
            <label>Severity<select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })}>{severities.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label>Assigned to<input value={form.assignedTo} onChange={(event) => setForm({ ...form, assignedTo: event.target.value })} placeholder="Optional" maxLength="80" /></label>
            <button className="primary-button report-button" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Report incident'}</button>
            <label className="description-field">Details<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Incident details" rows="2" maxLength="3000" /></label>
            {editingId && <button type="button" className="secondary-button cancel-edit" onClick={cancelEdit} disabled={busy}>Cancel edit</button>}
          </form>
        </section>

        <section className="incidents-section">
          <div className="incidents-head"><div><h2>Incident queue</h2><p className="muted">{pagination.total} incidents across all pages.</p></div><label className="search-box"><span>Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Title, details or assignee" /></label></div>
          <div className="filter-row"><label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{pretty(value)}</option>)}</select></label><label>Severity<select value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}><option value="all">All severities</option>{severities.map((value) => <option key={value}>{value}</option>)}</select></label><label>Category<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select></label></div>
          <div className="queue-panel">
            {loading ? <div className="empty-state"><strong>Loading incidents…</strong></div> : visibleIncidents.length ? <div className="incident-list">{visibleIncidents.map((item) => <article className="incident-row" key={item._id}>
              <div className={`priority-mark priority-${item.severity}`}></div>
              <div className="incident-info"><div className="incident-title-line"><strong>{item.title}</strong><span className={`priority-pill priority-pill-${item.severity}`}>{item.severity}</span><span className="category-pill">{item.category || 'Application'}</span></div>{item.description && <p>{item.description}</p>}<div className="incident-meta"><span className="incident-id">INC-{item._id.slice(-6).toUpperCase()}</span><span>{item.assignedTo ? `Assigned to ${item.assignedTo}` : 'Unassigned'}</span><span>Updated {formatDate(item.updatedAt)}</span>{item.statusHistory?.length > 0 && <span>Last status change {formatDate(item.statusHistory.at(-1).changedAt)}{item.statusHistory.at(-1).changedBy?.name ? ` by ${item.statusHistory.at(-1).changedBy.name}` : ''}</span>}</div></div>
              <select className={`status-select status-${item.status}`} value={item.status} onChange={(event) => changeStatus(item, event.target.value)} aria-label={`Status for ${item.title}`}>{statuses.map((value) => <option key={value} value={value}>{pretty(value)}</option>)}</select>
              <button className="row-action" onClick={() => startEdit(item)}>Edit</button>{String(item.createdBy) === String(session.user.id) && <button className="delete-button" onClick={() => removeIncident(item)}>Delete</button>}
            </article>)}</div> : <div className="empty-state"><strong>{error ? 'Unable to load incidents' : 'No incidents found'}</strong><p>{search ? 'Try a different search.' : 'No incidents match these filters.'}</p></div>}
            <div className="pagination"><span>Page {pagination.page} of {Math.max(1, pagination.pages)}</span><div><button className="secondary-button" disabled={loading || pagination.page <= 1} onClick={() => loadIncidents(pagination.page - 1)}>Previous</button><button className="secondary-button" disabled={loading || pagination.page >= pagination.pages} onClick={() => loadIncidents(pagination.page + 1)}>Next</button></div></div>
          </div>
        </section>
        <footer className="footer">Pulsedesk</footer>
      </div>
    </main>
  </div>
}

export default App
