import { useState, useEffect, useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api';

export default function AdminBookings() {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.email === 'admin@campus.edu';

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchAllBookings = async () => {
    try {
      const response = await api.get('/bookings/all');
      setBookings(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load all bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchAllBookings();
    }
  }, [isAdmin]);

  // Redirect non-admins back to the dashboard
  if (user && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleCancel = async (bookingId, expectedVersion) => {
    setError('');
    try {
      await api.patch(`/bookings/${bookingId}/status`, {
        new_status: 'cancelled',
        expected_version: expectedVersion
      });
      fetchAllBookings();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to cancel booking.');
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      b.resource?.name?.toLowerCase().includes(query) ||
      b.user?.name?.toLowerCase().includes(query) ||
      b.user?.email?.toLowerCase().includes(query);

    return matchesStatus && matchesSearch;
  });

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">All Campus Bookings</h2>
        <p className="text-gray-500 mt-1">Monitor and manage reservations across all users.</p>
      </div>

      {/* Search & Status Filter */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Search by student name, email, or resource..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:w-44"
        >
          <option value="all">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-md border border-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-gray-500 animate-pulse">Loading bookings...</div>
      ) : filteredBookings.length === 0 ? (
        <div className="text-gray-500 bg-white p-8 rounded-lg shadow-sm border border-gray-200">
          No bookings match the current filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <div
              key={booking.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4"
            >
              <div>
                <h3 className="font-bold text-lg text-gray-800">
                  {booking.resource ? booking.resource.name : `Resource ID: ${booking.resource_id}`}
                </h3>

                <p className="text-sm text-gray-600 mt-0.5">
                  Booked by:{' '}
                  <span className="font-semibold text-gray-800">
                    {booking.user ? `${booking.user.name} (${booking.user.email})` : `User ID: ${booking.user_id}`}
                  </span>
                </p>

                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-medium text-gray-800">{formatDateTime(booking.start_time)}</span>
                  {' '}to{' '}
                  <span className="font-medium text-gray-800">{formatDateTime(booking.end_time)}</span>
                </p>

                <div className="mt-3 flex space-x-3 text-xs font-semibold">
                  <span
                    className={`px-2 py-1 rounded-full ${
                      booking.status === 'confirmed'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {booking.status.toUpperCase()}
                  </span>
                  <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700">
                    v{booking.version}
                  </span>
                </div>
              </div>

              {booking.status === 'confirmed' && (
                <button
                  onClick={() => handleCancel(booking.id, booking.version)}
                  className="bg-red-50 text-red-600 font-semibold py-2 px-4 rounded border border-red-200 hover:bg-red-100 transition self-start sm:self-center"
                >
                  Cancel Booking
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}