import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Auctions({ user }) {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscriptions, setSubscriptions] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [auctionsRes, subscriptionsRes] = await Promise.all([
        fetch('/api/auctions', { credentials: 'include' }),
        fetch('/api/subscriptions', { credentials: 'include' }),
      ]);

      if (auctionsRes.ok) {
        const auctionsData = await auctionsRes.json();
        setAuctions(auctionsData.auctions || []);
      }

      if (subscriptionsRes.ok) {
        const subsData = await subscriptionsRes.json();
        const municipalitySubs = (subsData.subscriptions || []).filter(sub => sub.area_name && !sub.postal_code);
        setSubscriptions(municipalitySubs);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString, normalizedDate) => {
    // Use normalizedDate if available (ISO format)
    if (normalizedDate) {
      try {
        const date = new Date(normalizedDate);
        if (!isNaN(date.getTime())) {
          return date.toLocaleDateString('de-DE', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          });
        }
      } catch (e) {
        // Fall through to try dateString
      }
    }
    
    // Try to parse German date format (DD.MM.YYYY)
    if (dateString) {
      const germanDateMatch = dateString.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
      if (germanDateMatch) {
        const [, day, month, year] = germanDateMatch;
        try {
          const date = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`);
          if (!isNaN(date.getTime())) {
            return date.toLocaleDateString('de-DE', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            });
          }
        } catch (e) {
          // Fall through
        }
      }
      
      // Try standard Date parsing as fallback
      try {
        const date = new Date(dateString);
        if (!isNaN(date.getTime())) {
          return date.toLocaleDateString('de-DE', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          });
        }
      } catch (e) {
        // Fall through
      }
      
      // Return original string if all parsing fails
      return dateString;
    }
    
    return 'Nicht angegeben';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // Show empty state if no subscriptions or no auctions
  if (subscriptions.length === 0) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Versteigerungen</h1>
          <p className="mt-2 text-sm text-gray-600">
            Aktuelle Angebote aus Ihren Suchgebieten
          </p>
        </div>

        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-12 sm:p-6 text-center">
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
            <h3 className="mt-2 text-sm font-medium text-gray-900">Keine Suchgebiete</h3>
            <p className="mt-1 text-sm text-gray-500">
              Sie haben noch keine Suchgebiete ausgewählt. Fügen Sie welche hinzu, um Versteigerungen zu sehen.
            </p>
            <div className="mt-6">
              <Link
                to="/dashboard"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
              >
                Zu den Suchgebieten
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (auctions.length === 0) {
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Versteigerungen</h1>
          <p className="mt-2 text-sm text-gray-600">
            Aktuelle Angebote aus Ihren Suchgebieten
          </p>
        </div>

        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-12 sm:p-6 text-center">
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
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Keine Versteigerungen verfügbar</h3>
            <p className="mt-1 text-sm text-gray-500">
              Aktuell gibt es keine Versteigerungen in Ihren ausgewählten Suchgebieten.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Fügen Sie weitere Suchgebiete hinzu, um mehr Angebote zu sehen.
            </p>
            <div className="mt-6">
              <Link
                to="/dashboard"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
              >
                Suchgebiete verwalten
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Versteigerungen</h1>
        <p className="mt-2 text-sm text-gray-600">
          {auctions.length} {auctions.length === 1 ? 'Angebot' : 'Angebote'} in Ihren Suchgebieten
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {auctions.map((auction) => {
          const isActive = auction.active !== undefined ? auction.active : 1;
          const isDeactivated = !isActive;
          
          return (
          <div
            key={auction.id}
            className={`bg-white shadow rounded-lg overflow-hidden transition-shadow flex flex-col ${
              isDeactivated 
                ? 'opacity-60 border-2 border-gray-300' 
                : 'hover:shadow-lg'
            }`}
          >
            <div className="p-6 flex-1 flex flex-col">
              {/* Deactivated Badge */}
              {isDeactivated && (
                <div className="mb-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-200 text-gray-700">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Deaktiviert
                  </span>
                </div>
              )}
              
              <div className="flex items-start gap-4 mb-4">
                {/* Image */}
                <div className="flex-shrink-0">
                  {auction.image ? (
                    <img
                      src={auction.image}
                      alt={auction.title || 'Immobilie'}
                      className={`w-32 h-32 object-cover rounded-lg ${
                        isDeactivated ? 'grayscale' : ''
                      }`}
                      onError={(e) => {
                        e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23f3f4f6" width="200" height="200"/%3E%3Ctext x="50%25" y="50%25" font-family="Arial" font-size="14" fill="%239ca3af" text-anchor="middle" dy=".3em"%3EKein Bild%3C/text%3E%3C/svg%3E';
                      }}
                    />
                  ) : (
                    <div className={`w-32 h-32 rounded-lg flex items-center justify-center ${
                      isDeactivated ? 'bg-gray-200' : 'bg-gray-100'
                    }`}>
                      <svg className={`w-16 h-16 ${isDeactivated ? 'text-gray-500' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>
                
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h3 className={`text-lg font-semibold mb-2 line-clamp-2 ${
                    isDeactivated ? 'text-gray-500' : 'text-gray-900'
                  }`}>
                    {auction.title || 'Zwangsversteigerung'}
                  </h3>
                  
                  <div className="space-y-2">
                        {auction.address && (
                          <div className={`flex items-center text-sm ${
                            isDeactivated ? 'text-gray-500' : 'text-gray-600'
                          }`}>
                            <svg className={`h-5 w-5 mr-2 flex-shrink-0 ${
                              isDeactivated ? 'text-gray-400' : 'text-gray-400'
                            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span>{auction.address}{auction.postalCode && `, ${auction.postalCode}`}</span>
                          </div>
                        )}

                        {auction.date && (
                          <div className={`flex items-center text-sm ${
                            isDeactivated ? 'text-gray-500' : 'text-gray-600'
                          }`}>
                            <svg className={`h-5 w-5 mr-2 flex-shrink-0 ${
                              isDeactivated ? 'text-gray-400' : 'text-gray-400'
                            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Versteigerungstermin: {formatDate(auction.date, auction.normalizedDate)}</span>
                          </div>
                        )}

                        {auction.price && (
                          <div className={`flex items-center text-sm font-semibold px-3 py-2 rounded-md mt-3 ${
                            isDeactivated 
                              ? 'text-gray-600 bg-gray-100' 
                              : 'text-primary-700 bg-primary-50'
                          }`}>
                            <svg className={`h-5 w-5 mr-2 ${
                              isDeactivated ? 'text-gray-500' : 'text-primary-600'
                            }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Verkehrswert: {auction.price}
                          </div>
                        )}

                        {auction.aktenzeichen && (
                          <div className={`flex items-center text-xs mt-2 ${
                            isDeactivated ? 'text-gray-400' : 'text-gray-500'
                          }`}>
                            <span className="font-medium">Aktenzeichen:</span>
                            <span className="ml-1">{auction.aktenzeichen}</span>
                          </div>
                        )}
                      </div>
                </div>
              </div>

              {auction.description && (
                <div className={`mt-4 pt-4 border-t ${
                  isDeactivated ? 'border-gray-200' : 'border-gray-200'
                }`}>
                  <p className={`text-sm line-clamp-3 ${
                    isDeactivated ? 'text-gray-500' : 'text-gray-600'
                  }`}>{auction.description}</p>
                </div>
              )}

              {auction.link && (
                <div className={`mt-4 pt-4 border-t ${
                  isDeactivated ? 'border-gray-200' : 'border-gray-200'
                }`}>
                  <a
                    href={auction.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-center w-full px-4 py-2 border text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                      isDeactivated
                        ? 'border-gray-300 text-gray-600 bg-gray-100 hover:bg-gray-200 focus:ring-gray-500 cursor-not-allowed opacity-75'
                        : 'border-transparent text-white bg-primary-600 hover:bg-primary-700 focus:ring-primary-500'
                    }`}
                    onClick={(e) => {
                      if (isDeactivated) {
                        e.preventDefault();
                      }
                    }}
                  >
                    Zum Angebot
                    <svg className="ml-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              )}
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}

