import { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const isAdmin = user?.email === 'admin@campus.edu';

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200 px-6 py-4 flex justify-between items-center">
        <div className="flex space-x-6 items-center">
          <h1 className="text-xl font-bold text-gray-800">CampusSync</h1>
          
          <Link 
            to="/dashboard" 
            className={`font-medium ${location.pathname === '/dashboard' ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
          >
            Dashboard
          </Link>
          
          <Link 
            to="/bookings" 
            className={`font-medium ${location.pathname === '/bookings' ? 'text-blue-600' : 'text-gray-600 hover:text-blue-600'}`}
          >
            My Bookings
          </Link>
          {isAdmin && (
            <Link
              to="/admin/bookings"
              className={`font-medium ${
                location.pathname === '/admin/bookings'
                  ? 'text-blue-600'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              All Bookings
            </Link>
          )}
        </div>
        
        <button 
          onClick={logout} 
          className="text-sm font-semibold text-gray-600 hover:text-red-600 transition"
        >
          Sign Out
        </button>
      </nav>

      {/* The specific page content (Dashboard or MyBookings) will be injected here */}
      {children}
    </div>
  );
}