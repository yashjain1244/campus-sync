import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../api';
import BookingModal from '../components/BookingModal';
import CreateResourceModal from '../components/CreateResourceModal';

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const isAdmin = user?.email === 'admin@campus.edu';

  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showInactive, setShowInactive] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');

  const [selectedResource, setSelectedResource] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const fetchResources = async () => {
    try {
      const response = await api.get('/resources/');
      setResources(response.data);
    } catch (err) {
      setError('Failed to load resources. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const showBanner = (message) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleToggleStatus = async (resourceId) => {
    try {
      await api.patch(`/resources/${resourceId}/toggle`);
      fetchResources();
      showBanner('Resource status updated.');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update resource status.');
    }
  };

  // Build unique list of resource types dynamically from the database
  const resourceTypes = ['All', ...new Set(resources.map((r) => r.type).filter(Boolean))];

  // Combine role-based visibility, search query, and type filter
  const visibleResources = resources.filter((resource) => {
    const matchesStatus = isAdmin ? (showInactive ? true : resource.is_active) : resource.is_active;
    const matchesType = selectedType === 'All' || resource.type === selectedType;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      resource.name.toLowerCase().includes(query) ||
      resource.type.toLowerCase().includes(query);

    return matchesStatus && matchesType && matchesSearch;
  });

  const hasActiveFilters = searchQuery.trim() !== '' || selectedType !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedType('All');
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-8">
      <div className="mb-6 flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Campus Resources</h2>
          <p className="text-gray-500 mt-1">Browse and book available facilities.</p>
        </div>

        {isAdmin && (
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Show Inactive</span>
            </label>

            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-gray-800 text-white font-semibold py-2 px-4 rounded hover:bg-gray-700 transition"
            >
              + Add Resource
            </button>
          </div>
        )}
      </div>

      {/* Search & Type Filter Bar */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Search by room or equipment name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 sm:w-48"
        >
          {resourceTypes.map((type) => (
            <option key={type} value={type}>
              {type === 'All' ? 'All Types' : type}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="rounded-md border border-gray-300 bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 transition"
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-500 font-medium animate-pulse">
          Loading resources...
        </div>
      ) : error ? (
        <div className="bg-red-50 text-red-600 p-4 rounded-md border border-red-200">
          {error}
        </div>
      ) : visibleResources.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-white rounded-lg shadow-sm border border-gray-200">
          {hasActiveFilters
            ? 'No resources match your search or filter.'
            : 'No available resources found.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleResources.map((resource) => (
            <div key={resource.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-semibold text-gray-800">{resource.name}</h3>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  resource.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {resource.is_active ? 'Available' : 'Inactive'}
                </span>
              </div>

              <div className="text-sm text-gray-600 space-y-2 mb-6 flex-grow">
                <p><span className="font-semibold text-gray-700">Type:</span> {resource.type}</p>
                <p><span className="font-semibold text-gray-700">Capacity:</span> {resource.capacity} people</p>
              </div>

              <div className="flex flex-col space-y-2">
                <button
                  disabled={!resource.is_active}
                  onClick={() => setSelectedResource(resource)}
                  className="w-full bg-blue-50 text-blue-700 font-bold py-2.5 rounded border border-blue-200 hover:bg-blue-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Book Now
                </button>

                {isAdmin && (
                  <button
                    onClick={() => handleToggleStatus(resource.id)}
                    className="w-full bg-gray-100 text-gray-700 font-semibold py-2 rounded border border-gray-300 hover:bg-gray-200 transition"
                  >
                    {resource.is_active ? 'Deactivate' : 'Reactivate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {successMessage && (
        <div className="fixed bottom-6 right-6 bg-green-600 text-white px-6 py-3 rounded shadow-lg font-semibold animate-bounce z-50">
          {successMessage}
        </div>
      )}

      {selectedResource && (
        <BookingModal
          resource={selectedResource}
          onClose={() => setSelectedResource(null)}
          onSuccess={() => {
            setSelectedResource(null);
            showBanner('Booking confirmed successfully!');
          }}
        />
      )}

      {showCreateModal && (
        <CreateResourceModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            showBanner('Resource created successfully!');
            fetchResources();
          }}
        />
      )}
    </main>
  );
}