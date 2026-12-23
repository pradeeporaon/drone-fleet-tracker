import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { apiRequest } from '../lib/api';

const emptyForm = { serialNumber: '', model: '', status: 'active', flightHours: '0' };

function Drones({ user, token, onLogout }) {
  const [drones, setDrones] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [assignmentChoices, setAssignmentChoices] = useState({});
  const [busyAction, setBusyAction] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [droneData, clientData] = await Promise.all([
        apiRequest('/api/drones', { token }),
        apiRequest('/api/users/clients', { token })
      ]);
      setDrones(droneData);
      setClients(clientData.clients || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  const clientById = useMemo(
    () => new Map(clients.map((client) => [String(client.id), client])),
    [clients]
  );

  const filteredDrones = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return drones;
    return drones.filter((drone) => `${drone.serialNumber} ${drone.model}`.toLowerCase().includes(query));
  }, [drones, search]);

  function openAddForm() {
    setError('');
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(drone) {
    setError('');
    setEditingId(drone._id);
    setForm({
      serialNumber: drone.serialNumber || '',
      model: drone.model || '',
      status: drone.status || 'active',
      flightHours: String(drone.flightHours ?? 0)
    });
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusyAction('save');

    try {
      await apiRequest(editingId ? `/api/drones/${editingId}` : '/api/drones', {
        token,
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({ ...form, flightHours: Number(form.flightHours) })
      });
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      setNotice(editingId ? 'Drone details updated.' : 'Drone added to your workspace.');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  }

  async function handleDelete(drone) {
    if (!window.confirm(`Delete drone ${drone.serialNumber}?`)) return;
    setError('');
    setNotice('');
    setBusyAction(`delete-${drone._id}`);
    try {
      await apiRequest(`/api/drones/${drone._id}`, { token, method: 'DELETE' });
      setNotice('Drone deleted.');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  }

  async function changeAssignment(drone, clientId, action) {
    if (!clientId) return;
    setError('');
    setNotice('');
    setBusyAction(`${action}-${drone._id}`);
    try {
      await apiRequest(`/api/drones/${drone._id}/${action}`, {
        token,
        method: 'PUT',
        body: JSON.stringify({ clientId })
      });
      setNotice(action === 'assign' ? 'Drone assigned to client.' : 'Client unassigned from drone.');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction('');
    }
  }

  return (
    <div className="dashboard-layout">
      <Sidebar role="admin" />
      <main className="main-content">
        <Topbar title="Drone Management" user={user} onLogout={onLogout} />

        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">FLEET OPERATIONS</p>
              <h2>Manage drones</h2>
              <p>Register aircraft, maintain fleet details and control client access.</p>
            </div>
            <div className="heading-actions">
              <button className="secondary-button" type="button" onClick={loadData} disabled={loading}>
                Refresh
              </button>
              <button className="primary-button" type="button" onClick={openAddForm}>
                Add drone
              </button>
            </div>
          </div>

          {error && <p className="feedback-message error-message" role="alert">{error}</p>}
          {notice && <p className="feedback-message success-message" role="status">{notice}</p>}

          {showForm && (
            <section className="table-section form-panel" aria-labelledby="drone-form-title">
              <div className="table-heading">
                <div>
                  <h2 id="drone-form-title">{editingId ? 'Edit drone' : 'Add a drone'}</h2>
                  <p>Drone records are stored in your workspace.</p>
                </div>
              </div>
              <form onSubmit={handleSubmit} className="management-form">
                <label>
                  Serial number
                  <input name="serialNumber" value={form.serialNumber} onChange={(event) => setForm({ ...form, serialNumber: event.target.value })} maxLength="80" required />
                </label>
                <label>
                  Model
                  <input name="model" value={form.model} onChange={(event) => setForm({ ...form, model: event.target.value })} maxLength="100" required />
                </label>
                <label>
                  Status
                  <select name="status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                    <option value="active">Active</option>
                    <option value="under_maintenance">Under maintenance</option>
                    <option value="retired">Retired</option>
                  </select>
                </label>
                <label>
                  Flight hours
                  <input type="number" name="flightHours" min="0" step="0.1" value={form.flightHours} onChange={(event) => setForm({ ...form, flightHours: event.target.value })} required />
                </label>
                <div className="form-actions">
                  <button className="primary-button" type="submit" disabled={busyAction === 'save'}>
                    {busyAction === 'save' ? 'Saving…' : editingId ? 'Save changes' : 'Add drone'}
                  </button>
                  <button className="secondary-button" type="button" onClick={() => { setShowForm(false); setForm(emptyForm); setEditingId(null); }}>
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          <section className="table-section">
            <div className="table-heading table-heading-row">
              <div>
                <h2>Registered drones</h2>
                <p>{drones.length} {drones.length === 1 ? 'drone' : 'drones'} in this workspace</p>
              </div>
              <label className="search-field">
                <span className="sr-only">Search drones</span>
                <input type="search" placeholder="Search by serial or model" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
            </div>

            {loading ? (
              <p className="empty-state" role="status">Loading workspace drones…</p>
            ) : filteredDrones.length === 0 ? (
              <p className="empty-state">{search ? 'No drones match your search.' : 'No drones have been registered yet.'}</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Serial number</th><th>Model</th><th>Status</th><th>Flight hours</th><th>Client access</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredDrones.map((drone) => {
                      const assignedIds = (drone.assignedClientIds || []).map(String);
                      const availableClients = clients.filter((client) => !assignedIds.includes(String(client.id)));
                      return (
                        <tr key={drone._id}>
                          <td>{drone.serialNumber}</td>
                          <td>{drone.model}</td>
                          <td><span className={`status-badge ${drone.status}`}>{drone.status?.replaceAll('_', ' ')}</span></td>
                          <td>{Number(drone.flightHours || 0).toLocaleString()} hrs</td>
                          <td className="assignment-cell">
                            {assignedIds.length ? (
                              <div className="assignment-list">
                                {assignedIds.map((clientId) => {
                                  const client = clientById.get(clientId);
                                  return (
                                    <span className="assignment-chip" key={clientId}>
                                      {client?.name || 'Workspace client'}
                                      <button type="button" aria-label={`Unassign ${client?.name || 'client'} from ${drone.serialNumber}`} disabled={Boolean(busyAction)} onClick={() => changeAssignment(drone, clientId, 'unassign')}>×</button>
                                    </span>
                                  );
                                })}
                              </div>
                            ) : <span className="muted-text">No clients assigned</span>}
                            {availableClients.length > 0 && (
                              <div className="assign-controls">
                                <select aria-label={`Choose a client for ${drone.serialNumber}`} value={assignmentChoices[drone._id] || ''} onChange={(event) => setAssignmentChoices({ ...assignmentChoices, [drone._id]: event.target.value })}>
                                  <option value="">Assign client…</option>
                                  {availableClients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                                </select>
                                <button className="text-button" type="button" disabled={!assignmentChoices[drone._id] || Boolean(busyAction)} onClick={() => changeAssignment(drone, assignmentChoices[drone._id], 'assign')}>
                                  {busyAction === `assign-${drone._id}` ? 'Assigning…' : 'Assign'}
                                </button>
                              </div>
                            )}
                            {clients.length === 0 && <Link className="text-link" to="/clients">Create a client account</Link>}
                          </td>
                          <td className="row-actions">
                            <button className="text-button" type="button" onClick={() => openEditForm(drone)}>Edit</button>
                            <button className="text-button danger-text" type="button" disabled={Boolean(busyAction)} onClick={() => handleDelete(drone)}>
                              {busyAction === `delete-${drone._id}` ? 'Deleting…' : 'Delete'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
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

export default Drones;
