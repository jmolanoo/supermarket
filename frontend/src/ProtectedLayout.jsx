import { Outlet } from 'react-router-dom';
import AdminSidebar from './components/admin/AdminSidebar';

export default function ProtectedLayout() {
  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="content-area">
        <div className="content-wrapper">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
