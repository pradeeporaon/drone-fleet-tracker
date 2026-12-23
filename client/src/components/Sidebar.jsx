import { NavLink } from 'react-router-dom';

function Sidebar({ role }) {
  const isAdmin = role === 'admin';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon" aria-hidden="true">D</div>
        <div>
          <h2>DroneFleet</h2>
          <span>Management System</span>
        </div>
      </div>

      <nav className="sidebar-section" aria-label="Workspace navigation">
        <p className="sidebar-label">WORKSPACE</p>

        <NavLink end to={isAdmin ? '/admin' : '/client'} className="sidebar-link">
          <span className="nav-mark" aria-hidden="true">OV</span> Overview
        </NavLink>

        {isAdmin ? (
          <NavLink to="/drones" className="sidebar-link">
            <span className="nav-mark" aria-hidden="true">DR</span> Drones
          </NavLink>
        ) : null}

        {isAdmin && (
          <NavLink to="/clients" className="sidebar-link">
            <span className="nav-mark" aria-hidden="true">CL</span> Clients
          </NavLink>
        )}

        <NavLink to="/flights" className="sidebar-link">
          <span className="nav-mark" aria-hidden="true">FR</span> Flight Requests
        </NavLink>
      </nav>

      <div className="sidebar-bottom">
        <div className="user-avatar" aria-hidden="true">{isAdmin ? 'A' : 'C'}</div>
        <div>
          <strong>{isAdmin ? 'Administrator' : 'Client'}</strong>
          <span>{isAdmin ? 'Admin Account' : 'Client Account'}</span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
