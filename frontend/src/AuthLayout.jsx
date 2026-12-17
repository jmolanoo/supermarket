import { Outlet } from 'react-router-dom';
import AuthNavbar from './components/auth/AuthNavbar';

export default function AuthLayout() {
  return (
    <div>
      <AuthNavbar />
      <Outlet />
    </div>
  );
}
