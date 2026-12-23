
function Topbar({ title, user, onLogout }) {
  return (
    <header className="topbar">
      <div className="topbar-heading">
        <h1>{title}</h1>
        <p>Welcome back, {user?.name || 'User'}!</p>
      </div>

      <div className="topbar-actions">
        <div className="topbar-status">
          <span className="status-dot"></span>
          System Online
        </div>

        <div className="topbar-user">
          <div className="user-avatar">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>

          <div className="topbar-user-info">
            <strong>{user?.name || 'User'}</strong>
            <span>{user?.role || 'Account'}</span>
          </div>
        </div>

        <button className="logout-button" onClick={onLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}

export default Topbar;
