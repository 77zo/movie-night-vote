import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AppContext';
export default function RequireAuth() {
  const { user } = useAuth(),
    where = useLocation();
  return user ? <Outlet /> : <Navigate replace to="/login" state={{ from: where.pathname }} />;
}
