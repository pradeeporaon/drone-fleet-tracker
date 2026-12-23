import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { apiRequest } from '../lib/api';

const emptyForm = { name: '', email: '', password: '' };

function Clients({ user, token, onLogout }) {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadClients = useCallback(async () => {
    try {
      const data = await apiRequest('/api/users/clients', { token });
      setClients(data.clients || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void Promise.resolve().then(loadClients);
  }, [loadClients]);

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clients.filter((client) => `${client.name} ${client.email}`.toLowerCase().includes(query));
  }, [clients, search]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(editingId ? `/api/users/clients/${editingId}` : '/api/users/clients', {
        token,
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(editingId ? { name: form.name, email: form.email } : form)
      });
      setForm(emptyForm);
      setEditingId(null);
      setNotice(editingId ? 'Client account updated.' : 'Client account created in your workspace.');
      await loadClients();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function editClient(client) {
    setEditingId(client.id);
    setForm({ name: client.name, email: client.email, password: '' });
    setError('');
    setNotice('');
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  return (
    <div className="dashboard-layout">
      <Sidebar role="admin" />
      <main className="main-content">
        <Topbar title="Client Accounts" user={user} onLogout={onLogout} />
        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">WORKSPACE ACCESS</p>
              <h2>Clients</h2>
              <p>Create client logins and review their assigned fleet access.</p>
            </div>
            <Link className="secondary-button button-link" to="/drones">Manage drone assignments</Link>
          </div>

          {error && <p className="feedback-message error-message" role="alert">{error}</p>}
          {notice && <p className="feedback-message success-message" role="status">{notice}</p>}

          <section className="table-section form-panel" aria-labelledby="client-form-title">
            <div className="table-heading">
              <div>
                <h2 id="client-form-title">{editingId ? 'Edit client account' : 'Create client account'}</h2>
                <p>{editingId ? 'Update profile details for this workspace client.' : 'New clients are automatically kept inside your workspace.'}</p>
              </div>
            </div>
            <form className="management-form client-form" onSubmit={handleSubmit}>
              <label>
                Full name
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength="100" autoComplete="name" required />
              </label>
              <label>
                Email address
                <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} maxLength="254" autoComplete="email" required />
              </label>
              {!editingId && <label>
                Temporary password
                <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength="8" maxLength="72" autoComplete="new-password" required />
                <small>Use 8–72 characters and share the password securely with the client.</small>
              </label>}
              <div className="form-actions">
                <button className="primary-button" type="submit" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create client'}
                </button>
                <button className="secondary-button" type="button" onClick={cancelEdit}>{editingId ? 'Cancel' : 'Clear'}</button>
              </div>
            </form>
          </section>

          <section className="table-section">
            <div className="table-heading table-heading-row">
              <div>
                <h2>Workspace clients</h2>
                <p>{clients.length} {clients.length === 1 ? 'account' : 'accounts'} in this workspace</p>
              </div>
              <label className="search-field">
                <span className="sr-only">Search clients</span>
                <input type="search" placeholder="Search name or email" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
            </div>

            {loading ? (
              <p className="empty-state" role="status">Loading clients…</p>
            ) : filteredClients.length === 0 ? (
              <p className="empty-state">{search ? 'No clients match your search.' : 'No client accounts have been created yet.'}</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Client</th><th>Email</th><th>Assigned drones</th><th>Created</th><th>Workspace</th><th>Actions</th></tr></thead>
                  <tbody>
                    {filteredClients.map((client) => (
                      <tr key={client.id}>
                        <td>{client.name}</td>
                        <td>{client.email}</td>
                        <td>{client.assignedDroneCount}</td>
                        <td>{new Date(client.createdAt).toLocaleDateString()}</td>
                        <td><span className="status-badge active">Current workspace</span></td>
                        <td><button className="text-button" type="button" onClick={() => editClient(client)}>Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>
      </main>
    </div>
  );
}

export default Clients;
