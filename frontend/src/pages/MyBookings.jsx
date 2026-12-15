import { useState, useEffect } from 'react';
import api from '../api';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBookings = async () => {
    try {
      const response = await api.get('/bookings/me');
      setBookings(response.data);
    } catch (err) {
      setError('Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId, expectedVersion) => {
    setError('');
    try {
      await api.patch(`/bookings/${bookingId}/status`, {
        new_status: 'cancelled',
        expected_version: expectedVersion
      });
      fetchBookings(); 
    } catch (err) {
      setError(err.response?.data?.detail || 'Action failed.');
    }
  };

  const formatDateTime = (dateString) => {
    const options = { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric', 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    };
    return new Date(dateString).toLocaleString('en-US', options);
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">My Bookings</h2>

      {error && (
        <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-md border border-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-gray-500">Loading...</div>
      ) : bookings.length === 0 ? (
        <div className="text-gray-500 bg-white p-8 rounded-lg shadow-sm border border-gray-200">
          You have no active bookings.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div key={booking.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex justify-between items-center">
              <div>
                {/* Dynamically render the real resource name from the backend */}
                <h3 className="font-bold text-lg text-gray-800">
                  {booking.resource ? booking.resource.name : `Resource ID: ${booking.resource_id}`}
                </h3>
                
                {/* Show the resource type (e.g. ROOM, LAB) if it exists */}
                {booking.resource && (
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2 mt-0.5">
                    {booking.resource.type}
                  </p>
                )}
                
                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-medium text-gray-800">{formatDateTime(booking.start_time)}</span> 
                  {' '}to{' '} 
                  <span className="font-medium text-gray-800">{formatDateTime(booking.end_time)}</span>
                </p>
                
                <div className="mt-3 flex space-x-3 text-xs font-semibold">
                  <span className={`px-2 py-1 rounded-full ${booking.status === 'confirmed' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                    {booking.status.toUpperCase()}
                  </span>
                  <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-700">
                    v{booking.version}
                  </span>
                </div>
              </div>

              {booking.status === 'confirmed' && (
                <div className="flex flex-col space-y-2">
                  <button 
                    onClick={() => handleCancel(booking.id, booking.version)}
                    className="bg-gray-100 text-gray-700 font-semibold py-2 px-4 rounded border border-gray-300 hover:bg-gray-200 transition"
                  >
                    Cancel normally
                  </button>
                  <button 
                    onClick={() => handleCancel(booking.id, booking.version - 1)}
                    className="bg-red-50 text-red-600 font-semibold py-2 px-4 rounded border border-red-200 hover:bg-red-100 transition"
                    title="Sends an outdated version number to trigger the backend StaleDataError"
                  >
                    Test 409 Conflict
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}