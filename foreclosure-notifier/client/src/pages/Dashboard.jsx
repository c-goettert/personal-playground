import { useState, useEffect, useRef } from 'react';

export default function Dashboard({ user }) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [municipalities, setMunicipalities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [municipalityInput, setMunicipalityInput] = useState('');
  const [filteredMunicipalities, setFilteredMunicipalities] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    // Filter municipalities based on input and exclude already subscribed ones
    if (municipalityInput.trim()) {
      // Get list of already subscribed municipality names
      const subscribedNames = subscriptions.map(sub => sub.area_name?.toLowerCase()).filter(Boolean);
      
      const filtered = municipalities.filter(mun => {
        // Filter by input text
        const matchesInput = mun.toLowerCase().includes(municipalityInput.toLowerCase());
        // Exclude already subscribed municipalities
        const notSubscribed = !subscribedNames.includes(mun.toLowerCase());
        return matchesInput && notSubscribed;
      });
      setFilteredMunicipalities(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setFilteredMunicipalities([]);
      setShowSuggestions(false);
    }
  }, [municipalityInput, municipalities, subscriptions]);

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
        // Only show municipality subscriptions (filter out postal code subscriptions)
        const municipalitySubs = (subsData.subscriptions || []).filter(sub => sub.area_name && !sub.postal_code);
        setSubscriptions(municipalitySubs);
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
      alert('Bitte wählen Sie einen Ort aus');
      return;
    }

    // Check if municipality exists in list
    if (!municipalities.includes(municipalityInput.trim())) {
      alert('Bitte wählen Sie einen gültigen Ort aus der Liste');
      return;
    }

    // Check if municipality is already subscribed
    const subscribedNames = subscriptions.map(sub => sub.area_name?.toLowerCase()).filter(Boolean);
    if (subscribedNames.includes(municipalityInput.trim().toLowerCase())) {
      alert('Dieser Ort wurde bereits hinzugefügt');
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
      alert('Fehler beim Hinzufügen des Suchgebiets');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (municipality) => {
    if (!confirm(`Möchten Sie das Suchgebiet ${municipality} wirklich entfernen?`)) {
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
      alert('Fehler beim Entfernen des Suchgebiets');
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
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">
          Verwalten Sie Ihre Suchgebiete für Zwangsversteigerungen
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 mb-8">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Suchgebiete</dt>
                  <dd className="text-lg font-medium text-gray-900">{subscriptions.length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">E-Mail</dt>
                  <dd className="text-lg font-medium text-gray-900 truncate">{user?.email}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Areas List - Top */}
      <div className="bg-white shadow rounded-lg mb-8">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Ihre Suchgebiete</h2>

          {subscriptions.length === 0 ? (
            <div className="text-center py-8">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <p className="mt-2 text-sm text-gray-500">
                Noch keine Suchgebiete ausgewählt. Fügen Sie unten einen Ort hinzu.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 flex items-center">
                    <svg className="h-5 w-5 mr-3 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <h3 className="text-lg font-medium text-gray-900">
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

      {/* Add Search Area Form - Bottom */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Neues Suchgebiet hinzufügen</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="relative">
              <label htmlFor="municipality" className="block text-sm font-medium text-gray-700 mb-2">
                Ort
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
                placeholder="Ort suchen..."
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
                <p className="mt-1 text-sm text-gray-500">Kein Ort gefunden</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !municipalityInput.trim()}
              className="w-full bg-primary-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Wird hinzugefügt...' : 'Ort hinzufügen'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

