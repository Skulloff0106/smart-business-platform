import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import { config } from '../../config/env.js';

export default function AppShell() {
  return (
    <div className="shell">
      <Sidebar />
      <div className="main">
        <Topbar />
        {config.useMocks && (
          <div className="demo-banner" role="note">Demo data. Not connected to the backend.</div>
        )}
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
