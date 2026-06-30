import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../features/authSlice';
import { Utensils, LogOut, User, LayoutDashboard, CalendarDays } from 'lucide-react';

const Navbar = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/auth');
  };

  return (
    <nav className="glass sticky top-0 z-50 px-6 py-4 shadow-xl">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2 text-xl font-bold tracking-wider gold-gradient-text">
          <Utensils className="h-6 w-6 text-brand-400" />
          <span>DINEBOOK</span>
        </Link>

        <div className="flex items-center space-x-6">
          <Link to="/" className="text-slate-300 hover:text-brand-300 transition-colors text-sm font-medium">
            Home
          </Link>

          {isAuthenticated ? (
            <>
              {user?.role !== 'Customer' && (
                <Link to="/dashboard" className="text-slate-300 hover:text-brand-300 transition-colors text-sm font-medium flex items-center space-x-1">
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
              )}
              
              <Link to="/bookings" className="text-slate-300 hover:text-brand-300 transition-colors text-sm font-medium flex items-center space-x-1">
                <CalendarDays className="h-4 w-4" />
                <span>My Bookings</span>
              </Link>

              <div className="flex items-center space-x-4 border-l border-slate-800 pl-6">
                <div className="flex items-center space-x-2">
                  <div className="bg-brand-950 p-1.5 rounded-full border border-brand-800/40">
                    <User className="h-4 w-4 text-brand-400" />
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-xs font-semibold text-slate-100">{user?.name}</p>
                    <p className="text-[10px] text-slate-400 tracking-wider uppercase">{user?.role}</p>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="bg-brand-950/40 hover:bg-brand-900 border border-brand-800/50 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1 transition-all"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            </>
          ) : (
            <Link
              to="/auth"
              className="bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-lg shadow-brand-950/50"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
// (Clickable link: c:/Users/yakav/Desktop/Dine Booking System/frontend/src/components/Navbar.jsx)
