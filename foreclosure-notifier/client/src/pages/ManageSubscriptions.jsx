import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ManageSubscriptions({ user }) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [municipalities, setMunicipalities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [municipalityInput, setMunicipalityInput] = useState('');
  const [filteredMunicipalities, setFilteredMunicipalities] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    // Filter municipalities based on input
    if (municipalityInput.trim()) {
      const filtered = municipalities.filter(mun =>
        mun.toLowerCase().includes(municipalityInput.toLowerCase())
      );
      setFilteredMunicipalities(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setFilteredMunicipalities([]);
      setShowSuggestions(false);
    }
  }, [municipalityInput, municipalities]);

  useEffect(() => {
    // Close suggestions when clicking outside
    const handleClickOutside = (event) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target) &&
        inputRef.current &&
        !inputRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchData = async () => {
    try {
      const [subsRes, municipalitiesRes] = await Promise.all([
        fetch('/api/subscriptions', { credentials: 'include' }),
        fetch('/api/subscriptions/municipalities', { credentials: 'include' }),
      ]);

      if (subsRes.ok) {
        const subsData = await subsRes.json();
        setSubscriptions(subsData.subscriptions || []);
      }

      if (municipalitiesRes.ok) {
        const municipalitiesData = await municipalitiesRes.json();
        setMunicipalities(municipalitiesData.municipalities || []);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMunicipality = (municipality) => {
    setMunicipalityInput(municipality);
    setShowSuggestions(false);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    
    if (!municipalityInput.trim()) {
      alert('Bitte wählen Sie eine Gemeinde aus');
      return;
    }

    // Check if municipality exists in list
    if (!municipalities.includes(municipalityInput.trim())) {
      alert('Bitte wählen Sie eine gültige Gemeinde aus der Liste');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          municipality: municipalityInput.trim(),
        }),
      });

      const data = await response.json();
      if (response.ok) {
        // Reset form
        setMunicipalityInput('');
        // Refresh subscriptions
        fetchData();
      } else {
        alert('Fehler: ' + (data.error || 'Unbekannter Fehler'));
      }
    } catch (error) {
      alert('Fehler beim Hinzufügen des Abonnements');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (municipality) => {
    if (!confirm(`Möchten Sie das Abonnement für ${municipality} wirklich entfernen?`)) {
      return;
    }

    try {
      const response = await fetch('/api/subscriptions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          municipality,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        fetchData();
      } else {
        alert('Fehler: ' + (data.error || 'Unbekannter Fehler'));
      }
    } catch (error) {
      alert('Fehler beim Entfernen des Abonnements');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/dashboard')}
          className="mb-4 text-primary-600 hover:text-primary-700 flex items-center"
        >
          <svg className="h-5 w-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Zurück zum Dashboard
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Gemeinden verwalten</h1>
        <p className="mt-2 text-sm text-gray-600">
          Wählen Sie Gemeinden aus, für die Sie Benachrichtigungen erhalten möchten
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Subscription Form */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Neues Abonnement hinzufügen</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="relative">
                <label htmlFor="municipality" className="block text-sm font-medium text-gray-700 mb-2">
                  Gemeinde
                </label>
                <input
                  ref={inputRef}
                  id="municipality"
                  type="text"
                  value={municipalityInput}
                  onChange={(e) => setMunicipalityInput(e.target.value)}
                  onFocus={() => {
                    if (filteredMunicipalities.length > 0) {
                      setShowSuggestions(true);
                    }
                  }}
                  placeholder="Gemeinde suchen..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  autoComplete="off"
                />
                
                {/* Autocomplete Suggestions */}
                {showSuggestions && filteredMunicipalities.length > 0 && (
                  <div
                    ref={suggestionsRef}
                    className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto"
                  >
                    {filteredMunicipalities.map((municipality) => (
                      <button
                        key={municipality}
                        type="button"
                        onClick={() => handleSelectMunicipality(municipality)}
                        className="w-full text-left px-4 py-2 hover:bg-primary-50 focus:bg-primary-50 focus:outline-none transition-colors"
                      >
                        {municipality}
                      </button>
                    ))}
                  </div>
                )}
                
                {municipalityInput && filteredMunicipalities.length === 0 && (
                  <p className="mt-1 text-sm text-gray-500">Keine Gemeinde gefunden</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || !municipalityInput.trim()}
                className="w-full bg-primary-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? 'Wird hinzugefügt...' : 'Abonnement hinzufügen'}
              </button>
            </form>
          </div>
        </div>

        {/* Subscriptions List */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Ihre Abonnements</h2>
            {subscriptions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Keine Abonnements vorhanden.</p>
            ) : (
              <div className="space-y-3">
                {subscriptions
                  .filter(sub => sub.area_name) // Only show municipality subscriptions
                  .map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900 flex items-center">
                          <svg className="h-5 w-5 mr-2 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          {sub.area_name}
                        </h3>
                      </div>
                      <button
                        onClick={() => handleRemove(sub.area_name)}
                        className="ml-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        Entfernen
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

