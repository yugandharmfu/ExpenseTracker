import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';

const API = '/api';
const tokenStore = {
  get: () => sessionStorage.getItem('expenseTrackerToken'),
  set: (token) => sessionStorage.setItem('expenseTrackerToken', token),
  clear: () => sessionStorage.removeItem('expenseTrackerToken'),
};

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${path}`, { ...options, headers });
  if (response.status === 401) {
    tokenStore.clear();
    window.dispatchEvent(new Event('auth-expired'));
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || body?.message || `Request failed (${response.status})`);
  return body;
}

function ExportActions() {
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');
  const download = async (format) => {
    setDownloading(format);
    setError('');
    try {
      const response = await fetch(`${API}/expenses/export/${format}`, {
        headers: { Authorization: `Bearer ${tokenStore.get()}` },
      });
      if (response.status === 401) {
        tokenStore.clear();
        window.dispatchEvent(new Event('auth-expired'));
        throw new Error('Your session expired. Please sign in again.');
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || `Export failed (${response.status}).`);
      }
      const blob = await response.blob();
      const filename = response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/i)?.[1]
        || `expenses.${format}`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (e) {
      setError(e.message || `Could not download the ${format.toUpperCase()} export.`);
    } finally {
      setDownloading('');
    }
  };
  return <div className="export-actions">
    <button type="button" className="button button-secondary export-button" onClick={() => download('pdf')} disabled={!!downloading} title="Download all expenses as PDF">
      <Icon name="pdf" size={16}/>{downloading === 'pdf' ? 'Preparing PDF…' : 'Export PDF'}
    </button>
    <button type="button" className="button button-secondary export-button" onClick={() => download('excel')} disabled={!!downloading} title="Download all expenses as Excel">
      <Icon name="sheet" size={16}/>{downloading === 'excel' ? 'Preparing Excel…' : 'Export Excel'}
    </button>
    {error && <span className="export-error" role="alert">{error}</span>}
  </div>;
}

function Icon({ name, size = 19 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    list: <><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
    edit: <><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></>,
    arrow: <><path d="M5 12h14m-7-7 7 7-7 7"/></>,
    pdf: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h2a1.5 1.5 0 0 1 0 3H8v-3Zm6 3v-3h1.2a1.5 1.5 0 0 1 0 3H14Zm-6 0v2m6-2v2"/></>,
    sheet: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 12h8M8 16h8M11 12v7m4-7v7"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    wallet: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 8h18M16 14h2"/></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function App() {
  const [token, setToken] = useState(tokenStore.get());
  const [user, setUser] = useState(sessionStorage.getItem('expenseTrackerUser') || '');
  useEffect(() => {
    const expire = () => { setToken(null); setUser(''); };
    window.addEventListener('auth-expired', expire);
    return () => window.removeEventListener('auth-expired', expire);
  }, []);
  const signIn = (newToken, username) => {
    tokenStore.set(newToken);
    sessionStorage.setItem('expenseTrackerUser', username);
    setToken(newToken);
    setUser(username);
  };
  const signOut = () => {
    tokenStore.clear();
    sessionStorage.removeItem('expenseTrackerUser');
    setToken(null);
    setUser('');
  };
  return <Routes>
    <Route path="/login" element={token ? <Navigate to="/" replace /> : <LoginPage onLogin={signIn} />} />
    <Route path="/*" element={token ? <Workspace user={user} onLogout={signOut} /> : <Navigate to="/login" replace />} />
  </Routes>;
}

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const result = await api('/auth/token', { method: 'POST', body: JSON.stringify({ username, password }) });
      onLogin(result.accessToken, username);
    } catch (e) { setError(e.message || 'Could not connect to the server.'); }
    finally { setLoading(false); }
  };
  return <main className="login-shell">
    <div className="login-brand"><BrandMark /><span>Expense<span className="brand-accent">Tracker</span></span></div>
    <section className="login-card">
      <div className="login-symbol"><Icon name="wallet" size={25}/></div>
      <p className="eyebrow">YOUR FINANCES, IN FOCUS</p>
      <h1>Welcome back</h1>
      <p className="login-subtitle">Sign in to keep your spending organized.</p>
      <form onSubmit={submit} className="login-form">
        <label>Username<input autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required /></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button button-primary button-wide" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}<Icon name="arrow" size={17}/></button>
      </form>
      <p className="login-note"><span className="status-dot"/> Secure connection to your ExpenseTracker API</p>
    </section>
    <p className="login-footer">Simple habits. Clearer spending.</p>
  </main>;
}

function Workspace({ user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const active = location.pathname.startsWith('/expenses') ? 'expenses' : 'overview';
  return <div className="app-shell">
    <aside className="sidebar">
      <Link to="/" className="sidebar-brand"><BrandMark/><span>Expense<span className="brand-accent">Tracker</span></span></Link>
      <div className="side-caption">WORKSPACE</div>
      <nav className="side-nav">
        <Link to="/" className={`nav-link ${active === 'overview' ? 'active' : ''}`}><Icon name="grid"/>Overview</Link>
        <Link to="/expenses" className={`nav-link ${active === 'expenses' ? 'active' : ''}`}><Icon name="list"/>All expenses</Link>
      </nav>
      <div className="sidebar-bottom">
        <div className="side-tip"><div className="tip-icon"><Icon name="spark" size={17}/></div><strong>Small steps add up</strong><span>Keep logging expenses to understand your habits.</span></div>
        <div className="profile-row"><div className="avatar">{(user || 'U').slice(0,1).toUpperCase()}</div><div className="profile-meta"><strong>{user || 'User'}</strong><span>Personal account</span></div><button className="icon-button logout-button" aria-label="Sign out" title="Sign out" onClick={onLogout}><Icon name="logout" size={18}/></button></div>
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={15}/><strong>{active === 'overview' ? 'Overview' : 'Expenses'}</strong></div><div className="topbar-right"><span className="api-status"><span className="status-dot"/> API connected</span><div className="avatar avatar-small">{(user || 'U').slice(0,1).toUpperCase()}</div></div></header>
      <div className="content-area">
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/expenses/new" element={<ExpenseFormPage mode="create" />} />
          <Route path="/expenses/:id/edit" element={<ExpenseFormPage mode="edit" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </main>
    <button className="mobile-add" aria-label="Add expense" onClick={() => navigate('/expenses/new')}><Icon name="plus"/></button>
  </div>;
}

function BrandMark() { return <span className="brand-mark"><Icon name="wallet" size={19}/></span>; }

function useExpenses() {
  const [pageData, setPageData] = useState({ content: [], page: 0, size: 5, totalElements: 0, totalPages: 0, first: true, last: true });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (filters = {}) => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
      const data = await api(`/expenses${params.size ? `?${params}` : ''}`);
      setPageData(data);
    } catch (e) { setError(e.message || 'Could not load expenses.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  return { expenses: pageData.content, pageData, loading, error, load };
}

function OverviewPage() {
  const { expenses, loading, error, load } = useExpenses();
  const navigate = useNavigate();
  const [summary, setSummary] = useState({ totalExpenses: 0, totalAmount: 0, thisMonthCount: 0, thisMonthAmount: 0, uniquePlaces: 0 });
  const [summaryError, setSummaryError] = useState('');
  const reloadSummary = useCallback(async () => {
    try { setSummary(await api('/expenses/summary')); setSummaryError(''); }
    catch (e) { setSummaryError(e.message || 'Could not load the expense summary.'); }
  }, []);
  useEffect(() => { reloadSummary(); }, [reloadSummary]);
  const reloadOverview = async () => { await load(); await reloadSummary(); };
  const latest = expenses.slice(0,5);
  return <>
    <div className="page-heading"><div><p className="eyebrow">YOUR MONEY AT A GLANCE</p><h1>Good to see you</h1><p className="page-subtitle">Here’s a clear view of your spending.</p></div><div className="heading-actions"><ExportActions/><Link className="button button-primary" to="/expenses/new"><Icon name="plus" size={18}/>Add expense</Link></div></div>
    {error && <ErrorBanner message={error} onRetry={() => load()} />}
    {summaryError && <ErrorBanner message={summaryError} onRetry={() => api('/expenses/summary').then(setSummary).catch(e => setSummaryError(e.message))} />}
    <section className="stats-grid">
      <StatCard icon="wallet" label="Total recorded" value={money(summary.totalAmount)} note={`${summary.totalExpenses} expense${summary.totalExpenses === 1 ? '' : 's'} recorded`} tone="blue" />
      <StatCard icon="calendar" label="This month" value={money(summary.thisMonthAmount)} note={`${summary.thisMonthCount} transaction${summary.thisMonthCount === 1 ? '' : 's'} this month`} tone="green" />
      <StatCard icon="location" label="Unique places" value={summary.uniquePlaces} note="Across all recorded expenses" tone="amber" />
    </section>
    <section className="panel recent-panel">
      <div className="panel-heading"><div><h2>Recent expenses</h2><p>Your latest recorded activity</p></div><Link className="text-link" to="/expenses">See all expenses <Icon name="arrow" size={15}/></Link></div>
      {loading ? <LoadingState/> : latest.length ? <ExpenseTable expenses={latest} onDeleted={reloadOverview} compact /> : <EmptyState onAdd={() => navigate('/expenses/new')} />}
    </section>
  </>;
}

function StatCard({ icon, label, value, note, tone }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon name={icon} size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></article>;
}

function ExpensesPage() {
  const { expenses, pageData, loading, error, load } = useExpenses();
  const [filters, setFilters] = useState({ name: '', doneBy: '', place: '', paymentMethod: '', from: '', to: '', minAmount: '', maxAmount: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ sortBy: 'date', direction: 'desc' });
  const navigate = useNavigate();
  const loadPage = (page = 0, selectedFilters = filters, searchText = query, selectedSort = sort) => {
    load({ ...selectedFilters, name: selectedFilters.name || searchText, page, ...selectedSort });
  };
  const apply = (event) => { event.preventDefault(); loadPage(0); };
  const reset = () => {
    const emptyFilters = { name: '', doneBy: '', place: '', paymentMethod: '', from: '', to: '', minAmount: '', maxAmount: '' };
    setFilters(emptyFilters); setQuery(''); loadPage(0, emptyFilters, '');
  };
  const searchQuick = (event) => { const value = event.target.value; setQuery(value); if (!value) loadPage(0, filters, ''); };
  const changeSort = (sortBy) => {
    const next = { sortBy, direction: sort.sortBy === sortBy && sort.direction === 'asc' ? 'desc' : 'asc' };
    setSort(next);
    loadPage(0, filters, query, next);
  };
  const deleteExpense = () => {
    const nextPage = expenses.length === 1 && pageData.page > 0 ? pageData.page - 1 : pageData.page;
    loadPage(nextPage);
  };
  const filtered = query && !filters.name ? expenses.filter(e => `${e.expenseName} ${e.expenseDoneBy} ${e.place} ${e.paymentMethod || ''}`.toLowerCase().includes(query.toLowerCase())) : expenses;
  return <>
    <div className="page-heading"><div><p className="eyebrow">YOUR SPENDING HISTORY</p><h1>All expenses</h1><p className="page-subtitle">Search, review, and manage every expense.</p></div><div className="heading-actions"><ExportActions/><Link className="button button-primary" to="/expenses/new"><Icon name="plus" size={18}/>Add expense</Link></div></div>
    <section className="panel expenses-panel">
      <form className="search-toolbar" onSubmit={apply}>
        <div className="search-input-wrap"><Icon name="search" size={18}/><input value={query} onChange={searchQuick} placeholder="Search expenses, people, places, methods…" aria-label="Search expenses"/><button className="button button-primary search-button" type="submit">Search</button></div>
        <button className={`button button-secondary filter-toggle ${showFilters ? 'selected' : ''}`} type="button" onClick={() => setShowFilters(v => !v)}><Icon name="calendar" size={17}/>Filters</button>
      </form>
      {showFilters && <form className="filter-grid" onSubmit={apply}>
        <label>Expense name<input value={filters.name} onChange={e => setFilters({...filters,name:e.target.value})} placeholder="e.g. Groceries"/></label>
        <label>Paid by<input value={filters.doneBy} onChange={e => setFilters({...filters,doneBy:e.target.value})} placeholder="Name"/></label>
        <label>Place<input value={filters.place} onChange={e => setFilters({...filters,place:e.target.value})} placeholder="City or store"/></label>
        <label>Payment method<select value={filters.paymentMethod} onChange={e => setFilters({...filters,paymentMethod:e.target.value})}><option value="">All methods</option>{PAYMENT_METHODS.map(method => <option key={method} value={method}>{method}</option>)}</select></label>
        <label>From date<input type="date" value={filters.from} onChange={e => setFilters({...filters,from:e.target.value})}/></label>
        <label>To date<input type="date" value={filters.to} onChange={e => setFilters({...filters,to:e.target.value})}/></label>
        <label>Min amount<input type="number" min="0" step="0.01" value={filters.minAmount} onChange={e => setFilters({...filters,minAmount:e.target.value})}/></label>
        <label>Max amount<input type="number" min="0" step="0.01" value={filters.maxAmount} onChange={e => setFilters({...filters,maxAmount:e.target.value})}/></label>
        <div className="filter-actions"><button className="button button-secondary" type="button" onClick={reset}>Clear</button><button className="button button-primary" type="submit">Apply filters</button></div>
      </form>}
      {error && <ErrorBanner message={error} onRetry={() => loadPage(pageData.page)} />}
      <div className="table-summary"><span>{loading ? 'Loading expenses…' : `${pageData.totalElements} expense${pageData.totalElements === 1 ? '' : 's'} total`}</span><span>Sorted by {sort.sortBy === 'paidBy' ? 'paid by' : sort.sortBy} · {sort.direction === 'asc' ? 'ascending' : 'descending'}</span></div>
      {loading ? <LoadingState/> : filtered.length ? <>
        <ExpenseTable expenses={filtered} onDeleted={deleteExpense} sortable sort={sort} onSort={changeSort} />
        <div className="pagination-bar">
          <span>Showing {pageData.page * pageData.size + 1}–{pageData.page * pageData.size + filtered.length} of {pageData.totalElements} · 5 per page</span>
          <div className="page-controls">
            <button type="button" className="button button-secondary" onClick={() => loadPage(pageData.page - 1)} disabled={pageData.first}>← Previous</button>
            <span>Page <strong>{pageData.page + 1}</strong> of <strong>{pageData.totalPages}</strong></span>
            <button type="button" className="button button-secondary" onClick={() => loadPage(pageData.page + 1)} disabled={pageData.last}>Next →</button>
          </div>
        </div>
      </> : <EmptyState onAdd={() => navigate('/expenses/new')} searched={!!query} />}
    </section>
  </>;
}

function ExpenseTable({ expenses, onDeleted, compact = false, sortable = false, sort, onSort }) {
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const remove = async (expense) => {
    if (!window.confirm(`Delete “${expense.expenseName}”? This cannot be undone.`)) return;
    setDeleting(expense.id); setError('');
    try { await api(`/expenses/${expense.id}`, { method: 'DELETE' }); onDeleted?.(); }
    catch (e) { setError(e.message || 'Could not delete expense.'); }
    finally { setDeleting(null); }
  };
  const sortableHeader = (label, key, className = '') => {
    if (!sortable) return <th className={className}>{label}</th>;
    const active = sort?.sortBy === key;
    const arrow = active ? (sort.direction === 'asc' ? '↑' : '↓') : '↕';
    return <th className={className} aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className={`sortable-header ${active ? 'active' : ''}`} onClick={() => onSort(key)} aria-label={`Sort by ${label}${active ? `, currently ${sort.direction}ending` : ''}`}>
        <span>{label}</span><span className="sort-arrow" aria-hidden="true">{arrow}</span>
      </button>
    </th>;
  };
  return <div className="table-wrap">{error && <div className="inline-error">{error}</div>}<table className="expense-table"><thead><tr><th>Expense</th>{sortableHeader('Date', 'date')}{sortableHeader('Paid by', 'paidBy')}<th>Place</th><th>Payment method</th>{sortableHeader('Amount', 'amount', 'amount-head')}<th><span className="sr-only">Actions</span></th></tr></thead><tbody>
    {expenses.map(expense => <tr key={expense.id}>
      <td><div className="expense-name-cell"><span className="expense-avatar">{(expense.expenseName || 'E').slice(0,1).toUpperCase()}</span><div><strong>{expense.expenseName}</strong><span>#{expense.id}</span></div></div></td>
      <td className="muted-cell">{formatDate(expense.date)}</td><td className="muted-cell">{expense.expenseDoneBy}</td><td className="muted-cell place-cell"><span className="place-dot"/>{expense.place}</td><td className="muted-cell">{expense.paymentMethod || 'Not recorded'}</td>
      <td className="amount-cell">{money(expense.amount)}</td><td><div className="row-actions"><button className="icon-button" title="Edit expense" aria-label={`Edit ${expense.expenseName}`} onClick={() => navigate(`/expenses/${expense.id}/edit`)}><Icon name="edit" size={17}/></button><button className="icon-button danger-hover" title="Delete expense" aria-label={`Delete ${expense.expenseName}`} disabled={deleting === expense.id} onClick={() => remove(expense)}><Icon name="trash" size={17}/></button></div></td>
    </tr>)}
  </tbody></table></div>;
}

function ExpenseFormPage({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ expenseName: '', date: new Date().toISOString().slice(0,10), amount: '', expenseDoneBy: '', updatedBy: '', place: '', paymentMethod: '' });
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (mode !== 'edit') return;
    api(`/expenses/${id}`).then(data => setForm({ expenseName: data.expenseName || '', date: data.date || '', amount: data.amount || '', expenseDoneBy: data.expenseDoneBy || '', updatedBy: data.updatedBy || '', place: data.place || '', paymentMethod: data.paymentMethod || '' }))
      .catch(e => setError(e.message || 'Could not load this expense.')).finally(() => setLoading(false));
  }, [id, mode]);
  const change = (key) => (event) => setForm(current => ({ ...current, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setError(''); setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount) };
      await api(mode === 'edit' ? `/expenses/${id}` : '/expenses', { method: mode === 'edit' ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      navigate('/expenses', { state: { notice: mode === 'edit' ? 'Expense updated.' : 'Expense added.' } });
    } catch (e) { setError(e.message || 'Could not save expense.'); }
    finally { setSaving(false); }
  };
  return <>
    <div className="form-back"><Link to="/expenses"><span className="back-arrow">←</span> Back to expenses</Link></div>
    <div className="page-heading form-heading"><div><p className="eyebrow">{mode === 'edit' ? 'MAKE A CHANGE' : 'ADD A TRANSACTION'}</p><h1>{mode === 'edit' ? 'Edit expense' : 'New expense'}</h1><p className="page-subtitle">{mode === 'edit' ? 'Update the details for this expense.' : 'Capture the details so everything stays in one place.'}</p></div></div>
    <section className="panel form-panel">
      {loading ? <LoadingState/> : <form onSubmit={submit}>
        {error && <ErrorBanner message={error} />}
        <div className="form-section-title"><span className="form-section-icon"><Icon name="wallet" size={18}/></span><div><h2>Expense details</h2><p>All fields marked with * are required.</p></div></div>
        <div className="expense-form-grid">
          <label className="span-2">Expense name <em>*</em><input autoFocus maxLength="120" value={form.expenseName} onChange={change('expenseName')} placeholder="e.g. Weekly groceries" required/></label>
          <label>Date <em>*</em><input type="date" value={form.date} onChange={change('date')} required/></label>
          <label>Amount <em>*</em><div className="amount-input"><span>₹</span><input type="number" min="0.01" step="0.01" value={form.amount} onChange={change('amount')} placeholder="0.00" required/></div></label>
          <label>Paid by <em>*</em><input maxLength="120" value={form.expenseDoneBy} onChange={change('expenseDoneBy')} placeholder="Who made this expense?" required/></label>
          <label>Place <em>*</em><input maxLength="200" value={form.place} onChange={change('place')} placeholder="City, shop, or location" required/></label>
          <label>Payment method <em>*</em><select value={form.paymentMethod} onChange={change('paymentMethod')} required><option value="" disabled>Select a payment method</option>{PAYMENT_METHODS.map(method => <option key={method} value={method}>{method}</option>)}</select></label>
          <label className="span-2">Updated by<input maxLength="120" value={form.updatedBy} onChange={change('updatedBy')} placeholder="Optional"/></label>
        </div>
        <div className="form-footer"><span><span className="status-dot"/>Saved to your expense database</span><div><button type="button" className="button button-secondary" onClick={() => navigate('/expenses')}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Add expense'}<Icon name="arrow" size={16}/></button></div></div>
      </form>}
    </section>
  </>;
}

function EmptyState({ onAdd, searched }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name={searched ? 'search' : 'wallet'} size={24}/></div><h3>{searched ? 'No matching expenses' : 'No expenses yet'}</h3><p>{searched ? 'Try a different name, person, or place.' : 'Add your first expense and it will show up here.'}</p>{!searched && <button className="button button-secondary" onClick={onAdd}><Icon name="plus" size={17}/>Add an expense</button>}</div>;
}
const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'UPI', 'Bank Transfer', 'Other'];
function LoadingState() { return <div className="loading-state"><span className="spinner"/>Loading your expenses…</div>; }
function ErrorBanner({ message, onRetry }) { return <div className="error-banner" role="alert"><span>{message}</span>{onRetry && <button onClick={onRetry}>Try again</button>}</div>; }
function money(value) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value) || 0); }
function formatDate(value) { if (!value) return '—'; return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`)); }

export default App;
