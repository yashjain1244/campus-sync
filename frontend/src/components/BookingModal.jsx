import { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../api';

export default function BookingModal({ resource, onClose, onSuccess }) {
  const { user } = useContext(AuthContext); 
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [existingBookings, setExistingBookings] = useState([]);
  const [fetchingSchedule, setFetchingSchedule] = useState(true);

  // Format current local time as "YYYY-MM-DDTHH:mm" for the datetime-local min attribute
  const getLocalNowString = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
  };

  const minDateTime = getLocalNowString();

  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        const response = await api.get(`/resources/${resource.id}/bookings`);
        setExistingBookings(response.data);
      } catch (err) {
        console.error("Failed to fetch schedule.");
      } finally {
        setFetchingSchedule(false);
      }
    };

    if (resource) {
      fetchSchedule();
    }
  }, [resource]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!user) {
      setError("User profile is still loading. Please try again in a second.");
      return;
    }

    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start < now) {
      setError('Start time cannot be in the past.');
      return;
    }

    if (end <= start) {
      setError('End time must be after the start time.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        status: 'confirmed',
        resource_id: resource.id,
        user_id: user.id 
      };
      
      await api.post('/bookings/', payload);
      onSuccess(); 
    } catch (err) {
      setError(err.response?.data?.detail || 'Booking failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
    });
  };

  if (!resource) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 className="mb-1 text-xl font-bold text-gray-900">Book {resource.name}</h2>
        <p className="mb-4 text-sm text-gray-500">Capacity: {resource.capacity} people</p>

        {/* Schedule Viewer */}
        <div className="mb-6 rounded-md border border-gray-200 bg-gray-50 p-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
            Currently Booked Times
          </h3>
          
          {fetchingSchedule ? (
            <div className="text-sm text-gray-500 animate-pulse">Loading schedule...</div>
          ) : existingBookings.length === 0 ? (
            <div className="text-sm text-green-600 font-semibold">
              No active bookings. Fully available!
            </div>
          ) : (
            <ul className="max-h-24 overflow-y-auto space-y-1 pr-2 text-sm text-gray-700">
              {existingBookings.map(b => (
                <li key={b.id} className="flex items-center space-x-2 border-b border-gray-200 last:border-0 pb-1 last:pb-0">
                  <span className="w-2 h-2 rounded-full bg-red-400"></span>
                  <span>
                    {formatDateTime(b.start_time)} - {formatDateTime(b.end_time)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-600 border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="mb-1 block text-sm font-semibold text-gray-700">Start Time</label>
            <input
              type="datetime-local"
              min={minDateTime}
              className="w-full rounded border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>
          
          <div className="mb-6">
            <label className="mb-1 block text-sm font-semibold text-gray-700">End Time</label>
            <input
              type="datetime-local"
              min={startTime || minDateTime}
              className="w-full rounded border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded bg-gray-100 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-200 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}