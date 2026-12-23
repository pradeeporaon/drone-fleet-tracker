import { useCallback, useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { apiRequest } from '../lib/api';

const emptyForm = { droneId: '', requestedStart: '', requestedEnd: '', location: '', purpose: '', notes: '' };

function toLocalDateTimeValue(date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function FlightRequests({ user, token, onLogout }) {
  const isAdmin = user.role === 'admin';
  const [requests, setRequests] = useState([]);
  const [drones, setDrones] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    try {
      const requestResult = await apiRequest('/api/flight-requests', { token });
      setRequests(requestResult.requests || []);
      if (!isAdmin) {
        const droneResult = await apiRequest('/api/drones', { token });
        setDrones(droneResult.filter((drone) => drone.status === 'active'));
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, token]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form,
        requestedStart: new Date(form.requestedStart).toISOString(),
        requestedEnd: new Date(form.requestedEnd).toISOString()
      };
      await apiRequest('/api/flight-requests', {
        token,
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setForm(emptyForm);
      setNotice('Your flight request was submitted for review.');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(request, status) {
    setBusyRequestId(request._id);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/flight-requests/${request._id}/status`, {
        token,
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      const messages = { approved: 'Request approved.', rejected: 'Request rejected.', completed: 'Flight marked complete.' };
      setNotice(messages[status]);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyRequestId('');
    }
  }

  return (
    <div className="dashboard-layout">
      <Sidebar role={user.role} />
      <main className="main-content">
        <Topbar title="Flight Requests" user={user} onLogout={onLogout} />
        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">FLIGHT OPERATIONS</p>
              <h2>{isAdmin ? 'Review flight requests' : 'Request a flight'}</h2>
              <p>{isAdmin ? 'Approve or reject upcoming client flights in your workspace.' : 'Submit a flight plan for an active drone assigned to you.'}</p>
            </div>
          </div>

          {error && <p className="feedback-message error-message" role="alert">{error}</p>}
          {notice && <p className="feedback-message success-message" role="status">{notice}</p>}

          {!isAdmin && (
            <section className="table-section form-panel" aria-labelledby="flight-form-title">
              <div className="table-heading">
                <div>
                  <h2 id="flight-form-title">Flight details</h2>
                  <p>Requests are checked for overlapping pending or approved flights.</p>
                </div>
              </div>
              {drones.length === 0 && !loading ? (
                <p className="empty-state">You need an active assigned drone to request a flight.</p>
              ) : (
                <form className="management-form flight-form" onSubmit={handleSubmit}>
                  <label>
                    Assigned drone
                    <select value={form.droneId} onChange={(event) => setForm({ ...form, droneId: event.target.value })} required>
                      <option value="">Select a drone</option>
                      {drones.map((drone) => <option key={drone._id} value={drone._id}>{drone.serialNumber} · {drone.model}</option>)}
                    </select>
                  </label>
                  <label>
                    Start time
                    <input type="datetime-local" min={toLocalDateTimeValue(new Date())} value={form.requestedStart} onChange={(event) => setForm({ ...form, requestedStart: event.target.value })} required />
                  </label>
                  <label>
                    End time
                    <input type="datetime-local" min={form.requestedStart || toLocalDateTimeValue(new Date())} value={form.requestedEnd} onChange={(event) => setForm({ ...form, requestedEnd: event.target.value })} required />
                  </label>
                  <label>
                    Flight location
                    <input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} maxLength="200" placeholder="Site, area or coordinates" required />
                  </label>
                  <label className="form-span-all">
                    Purpose
                    <input value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })} maxLength="500" placeholder="What is this flight for?" required />
                  </label>
                  <label className="form-span-all">
                    Notes <span className="optional-label">Optional</span>
                    <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} maxLength="1000" rows="3" />
                  </label>
                  <div className="form-actions form-span-all">
                    <button className="primary-button" type="submit" disabled={saving || loading || drones.length === 0}>
                      {saving ? 'Submitting…' : 'Submit request'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          <section className="table-section">
            <div className="table-heading">
              <h2>{isAdmin ? 'Workspace requests' : 'My requests'}</h2>
              <p>{requests.length} {requests.length === 1 ? 'request' : 'requests'}</p>
            </div>
            {loading ? (
              <p className="empty-state" role="status">Loading flight requests…</p>
            ) : requests.length === 0 ? (
              <p className="empty-state">{isAdmin ? 'There are no flight requests to review.' : 'You have not submitted a flight request yet.'}</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      {isAdmin && <th>Client</th>}
                      <th>Drone</th><th>Schedule</th><th>Location</th><th>Purpose</th><th>Status</th>
                      {isAdmin && <th>Review</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={request._id}>
                        {isAdmin && <td>{request.clientId?.name || 'Client account unavailable'}</td>}
                        <td>{request.droneId ? `${request.droneId.serialNumber} · ${request.droneId.model}` : 'Drone unavailable'}</td>
                        <td className="schedule-cell">
                          <span>{new Date(request.requestedStart).toLocaleString()}</span>
                          <small>to {new Date(request.requestedEnd).toLocaleString()}</small>
                        </td>
                        <td>{request.location}</td>
                        <td><span className="purpose-cell">{request.purpose}</span>{request.notes && <small className="request-note">{request.notes}</small>}</td>
                        <td><span className={`status-badge ${request.status}`}>{request.status}</span></td>
                        {isAdmin && (
                          <td className="row-actions">
                            {request.status === 'pending' && (
                              <>
                                <button className="text-button" type="button" disabled={Boolean(busyRequestId)} onClick={() => updateStatus(request, 'approved')}>{busyRequestId === request._id ? 'Saving…' : 'Approve'}</button>
                                <button className="text-button danger-text" type="button" disabled={Boolean(busyRequestId)} onClick={() => updateStatus(request, 'rejected')}>Reject</button>
                              </>
                            )}
                            {request.status === 'approved' && (
                              <button className="text-button" type="button" disabled={Boolean(busyRequestId)} onClick={() => updateStatus(request, 'completed')}>Mark complete</button>
                            )}
                            {['rejected', 'completed'].includes(request.status) && <span className="muted-text">Reviewed</span>}
                          </td>
                        )}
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

export default FlightRequests;
