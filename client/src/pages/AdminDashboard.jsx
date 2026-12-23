
import { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import { apiRequest } from '../lib/api';

function AdminDashboard({ user, onLogout, token }) {
  const [drones, setDrones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchDrones() {
      try {
        const data = await apiRequest('/api/drones', { token });
        setDrones(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchDrones();
  }, [token]);

  const activeDrones = drones.filter(
    drone => drone.status === 'active'
  ).length;

  const maintenanceDrones = drones.filter(
    drone => drone.status === 'under_maintenance'
  ).length;

  return (
    <div className="dashboard-layout">
      <Sidebar role="admin" />

      <main className="main-content">
        <Topbar
          title="Admin Dashboard"
          user={user}
          onLogout={onLogout}
        />

        <section className="dashboard-content">
          <div className="page-heading">
            <div>
              <h2>Fleet Overview</h2>
              <p>Monitor and manage your drone fleet.</p>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <span>Total Drones</span>
              <h2>{drones.length}</h2>
              <p>Registered in your workspace</p>
            </div>

            <div className="stat-card">
              <span>Active Drones</span>
              <h2>{activeDrones}</h2>
              <p>Currently operational</p>
            </div>

            <div className="stat-card">
              <span>Under Maintenance</span>
              <h2>{maintenanceDrones}</h2>
              <p>Currently unavailable</p>
            </div>

            <div className="stat-card">
              <span>Retired Drones</span>
              <h2>
                {drones.filter(drone => drone.status === 'retired').length}
              </h2>
              <p>Out of service</p>
            </div>
          </div>

          <div className="table-section">
            <div className="table-heading">
              <div>
                <h2>Drone Fleet</h2>
                <p>Overview of registered drones</p>
              </div>
            </div>

            {loading ? (
              <p>Loading drones...</p>
            ) : error ? (
              <p className="error-message">{error}</p>
            ) : drones.length === 0 ? (
              <p>No drones registered yet.</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Serial Number</th>
                      <th>Model</th>
                      <th>Status</th>
                      <th>Flight Hours</th>
                      <th>Assigned Clients</th>
                    </tr>
                  </thead>

                  <tbody>
                    {drones.map(drone => (
                      <tr key={drone._id}>
                        <td>{drone.serialNumber || drone.droneId}</td>
                        <td>{drone.model || drone.name}</td>
                        <td>
                          <span className={`status-badge ${drone.status}`}>
                            {drone.status.replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td>{drone.flightHours ?? 0} hrs</td>
                        <td>{drone.assignedClientIds?.length ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
