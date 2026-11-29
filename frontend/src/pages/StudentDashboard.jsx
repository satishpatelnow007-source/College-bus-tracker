import React, { useState, useEffect } from 'react';
import BusMap from '../components/BusMap';
import { socketEvents } from '../utils/socket';
import { api } from '../utils/api';
import '../styles/StudentDashboard.css';

const StudentDashboard = () => {
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [activeTab, setActiveTab] = useState('tracking');
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [lastLiveUpdate, setLastLiveUpdate] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      window.location.href = '/student/login';
      return;
    }

    socketEvents.connect();
    let isMounted = true;

    const loadDashboardData = async () => {
      await Promise.all([
        fetchNotifications(),
        fetchRoutes(),
        fetchBuses()
      ]);

      if (isMounted) setLoading(false);
    };

    const timer = setTimeout(loadDashboardData, 100);

    socketEvents.onBusLocationUpdate((data) => {
      setBuses((prevBuses) => {
        const updatedBuses = [...prevBuses];
        const busIndex = updatedBuses.findIndex(
          (bus) => bus.number === data.busNumber
        );

        if (busIndex >= 0) {
          updatedBuses[busIndex] = {
            ...updatedBuses[busIndex],
            location: data.location,
            lastLocationUpdate: new Date().toISOString(),
            status: 'Online'
          };
        } else {
          updatedBuses.push({
            number: data.busNumber,
            location: data.location,
            lastLocationUpdate: new Date().toISOString(),
            status: 'Online',
            route: data.route || 'Unknown'
          });
        }

        return updatedBuses;
      });
      setLastLiveUpdate(new Date());
    });

    socketEvents.onDriverStatusChange((data) => {
      setBuses((prevBuses) =>
        prevBuses.map((bus) =>
          bus.number === data.busNumber
            ? { ...bus, status: data.status }
            : bus
        )
      );
    });

    return () => {
      isMounted = false;
      clearTimeout(timer);
      socketEvents.removeAllListeners();
      socketEvents.disconnect();
    };
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/student/notifications');
      setNotifications(response.data.notifications || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setNotifications([]);
    }
  };

  const fetchRoutes = async () => {
    try {
      const response = await api.get('/student/routes');
      setRoutes(response.data.routes || []);
    } catch (error) {
      console.error('Error fetching routes:', error);
      setRoutes([]);
    }
  };

  const fetchBuses = async () => {
    try {
      const response = await api.get('/student/buses');
      setBuses(
        (response.data.buses || []).map((bus) => ({
          number: bus.busNumber,
          location: bus.currentLocation,
          status: bus.driver?.isOnline ? 'Online' : 'Offline',
          route: bus.route?.routeName || 'Unknown',
          driverName: bus.driver?.name || 'Not assigned',
          driverPhone: bus.driver?.phone || 'Not available',
          capacity: bus.capacity ?? 'Not available',
          startPoint: bus.route?.startPoint?.name || 'Not available',
          endPoint: bus.route?.endPoint?.name || 'Not available'
        }))
      );
    } catch (error) {
      console.error('Error fetching buses:', error);
      setBuses([]);
    }
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredBuses = buses.filter((bus) => {
    if (!normalizedSearch) return true;

    return (
      String(bus.number || '').toLowerCase().includes(normalizedSearch) ||
      String(bus.route || '').toLowerCase().includes(normalizedSearch)
    );
  });

  const busSuggestions = normalizedSearch
    ? buses
        .filter((bus) =>
          `${bus.number || ''} ${bus.route || ''}`
            .toLowerCase()
            .includes(normalizedSearch)
        )
        .slice(0, 5)
        .map((bus) => ({
          type: 'bus',
          key: `bus-${bus.number}`,
          title: `Bus ${bus.number}`,
          description: `Route: ${bus.route || 'Unknown'}`,
          bus
        }))
    : [];

  const routeSuggestions = normalizedSearch
    ? routes
        .filter((route) =>
          String(route.routeName || '').toLowerCase().includes(normalizedSearch)
        )
        .slice(0, 5)
        .map((route) => ({
          type: 'route',
          key: `route-${route._id}`,
          title: route.routeName,
          description: `${route.startPoint?.name || 'Start'} → ${route.endPoint?.name || 'End'}`,
          route
        }))
    : [];

  const searchSuggestions = [...busSuggestions, ...routeSuggestions].slice(0, 7);

  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setSelectedBus(null);
    setShowSearchSuggestions(true);
  };

  const handleSuggestionSelect = (suggestion) => {
    if (suggestion.type === 'bus') {
      setSearchQuery(String(suggestion.bus.number || ''));
      setSelectedBus(suggestion.bus);
    } else {
      setSearchQuery(suggestion.route.routeName || '');
      setSelectedBus(null);
    }

    setShowSearchSuggestions(false);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSelectedBus(null);
    setShowSearchSuggestions(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  if (loading) {
    return (
      <div className="student-loading">
        <div>
          <h2>Loading Student Portal...</h2>
          <p>Please wait while we prepare your dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="student-dashboard">
      <header className="student-header">
        <div>
          <h1>Student Portal</h1>
          <p>College Campus Bus Tracking System</p>
        </div>

        <button className="student-logout" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main className="student-container">
        <nav className="student-tabs">
          <button
            className={`student-tab ${activeTab === 'tracking' ? 'active' : ''}`}
            onClick={() => setActiveTab('tracking')}
          >
            Live Tracking
          </button>

          <button
            className={`student-tab ${activeTab === 'routes' ? 'active' : ''}`}
            onClick={() => setActiveTab('routes')}
          >
            Routes
          </button>

          <button
            className={`student-tab ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            Notifications
            {notifications.length > 0 && (
              <span className="student-tab-count">{notifications.length}</span>
            )}
          </button>

          <button
            className={`student-tab ${activeTab === 'gallery' ? 'active' : ''}`}
            onClick={() => setActiveTab('gallery')}
          >
            Gallery
          </button>
        </nav>

        {activeTab === 'tracking' && (
          <div className="tracking-layout">
            <section className="bus-list-panel">
              <h3>Available Buses</h3>

              <div className="student-bus-search">
                <div className="student-bus-search-input-wrap">
                  <input
                    type="search"
                    className="student-bus-search-input"
                    placeholder="Search by bus number or route..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => setShowSearchSuggestions(true)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setShowSearchSuggestions(false);
                      if (event.key === 'Enter' && searchSuggestions.length > 0) {
                        event.preventDefault();
                        handleSuggestionSelect(searchSuggestions[0]);
                      }
                    }}
                    aria-label="Search buses by bus number or route"
                    aria-autocomplete="list"
                    aria-expanded={showSearchSuggestions && searchSuggestions.length > 0}
                  />

                  {searchQuery && (
                    <button
                      type="button"
                      className="student-bus-search-clear"
                      onClick={clearSearch}
                      aria-label="Clear bus search"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {showSearchSuggestions && searchQuery.trim() && (
                  <div className="student-search-suggestions">
                    {searchSuggestions.length > 0 ? (
                      searchSuggestions.map((suggestion) => (
                        <button
                          type="button"
                          key={suggestion.key}
                          className="student-search-suggestion"
                          onClick={() => handleSuggestionSelect(suggestion)}
                        >
                          <span className="student-search-suggestion-details">
                            <span className="student-search-suggestion-title">
                              {suggestion.title}
                            </span>
                            <span className="student-search-suggestion-description">
                              {suggestion.description}
                            </span>
                          </span>
                          <span className="student-search-suggestion-type">
                            {suggestion.type === 'bus' ? 'BUS' : 'ROUTE'}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="student-search-no-suggestions">
                        No matching buses or routes found.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {buses.length === 0 ? (
                <p className="student-empty">No buses available</p>
              ) : filteredBuses.length === 0 ? (
                <p className="student-empty">No buses match your search.</p>
              ) : (
                <div className="bus-list">
                  {filteredBuses.map((bus) => (
                    <button
                      key={bus.number}
                      className={`bus-item ${selectedBus?.number === bus.number ? 'selected' : ''}`}
                      onClick={() => {
                        setSelectedBus(bus);
                        setShowSearchSuggestions(false);
                      }}
                    >
                      <span className="bus-item-name">Bus {bus.number}</span>
                      <span
                        className={`bus-item-status ${
                          bus.status === 'Online' ? 'status-online' : 'status-offline'
                        }`}
                      >
                        {bus.status}
                      </span>
                      <span className="bus-item-route">Route: {bus.route}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="student-map-legend">
                <span><i className="student-map-dot student-map-dot-online" /> Online bus</span>
                <span><i className="student-map-dot student-map-dot-offline" /> Offline bus</span>
                <span><i className="student-map-dot student-map-dot-selected" /> Selected bus</span>
              </div>
              <div className={`student-live-update ${lastLiveUpdate ? 'has-live-update' : ''}`} aria-live="polite">
                <span className="student-live-update-indicator" />
                <span>
                  {lastLiveUpdate
                    ? `Live location received at ${lastLiveUpdate.toLocaleTimeString()}`
                    : 'Waiting for the next live bus location update'}
                </span>
              </div>
              <BusMap
                buses={filteredBuses}
                selectedBus={selectedBus}
                height="500px"
              />

              {selectedBus && (() => {
                const selectedRoute = routes.find(
                  (route) => route.routeName === selectedBus.route
                );

                const routeStops = selectedRoute
                  ? [
                      {
                        key: 'start',
                        type: 'start',
                        name: selectedRoute.startPoint?.name || selectedBus.startPoint || 'Start point'
                      },
                      ...(Array.isArray(selectedRoute.stops)
                        ? selectedRoute.stops.map((stop, index) => ({
                            key: `stop-${index}`,
                            type: 'stop',
                            name: typeof stop === 'string' ? stop : stop?.name || 'Unnamed stop'
                          }))
                        : []),
                      {
                        key: 'end',
                        type: 'end',
                        name: selectedRoute.endPoint?.name || selectedBus.endPoint || 'End point'
                      }
                    ]
                  : [];

                return (
                  <section className="bus-route-stops-panel" aria-live="polite">
                    <div className="bus-route-stops-heading">
                      <div>
                        <p className="bus-route-stops-eyebrow">ROUTE INFORMATION</p>
                        <h3>Bus Route Stops</h3>
                        <p>{selectedBus.route || 'Route not assigned'}</p>
                      </div>
                      <span className="bus-route-stops-count">
                        {routeStops.length > 0 ? `${routeStops.length} points` : 'No route data'}
                      </span>
                    </div>

                    {routeStops.length > 0 ? (
                      <ol className="bus-route-timeline">
                        {routeStops.map((point, index) => (
                          <li className={`bus-route-timeline-item ${point.type}`} key={point.key}>
                            <span className="bus-route-timeline-marker" aria-hidden="true">
                              {point.type === 'start' ? 'S' : point.type === 'end' ? 'E' : index}
                            </span>
                            <div className="bus-route-timeline-content">
                              <span className="bus-route-point-type">
                                {point.type === 'start'
                                  ? 'Starting point'
                                  : point.type === 'end'
                                    ? 'Destination'
                                    : `Stop ${index}`}
                              </span>
                              <strong>{point.name}</strong>
                            </div>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="bus-route-stops-empty">
                        Route stops are not available for this bus yet. Please check the Routes tab or contact the administrator.
                      </p>
                    )}
                  </section>
                );
              })()}

              {selectedBus && (
                <div className="selected-bus-details" aria-live="polite">
                  <div className="selected-bus-details-header">
                    <div>
                      <p className="selected-bus-eyebrow">SELECTED BUS</p>
                      <h3>Bus {selectedBus.number}</h3>
                    </div>
                    <span className={`selected-bus-status ${selectedBus.status === 'Online' ? 'is-online' : 'is-offline'}`}>
                      {selectedBus.status || 'Unknown'}
                    </span>
                  </div>

                  <div className="selected-bus-details-grid">
                    <div className="selected-bus-detail">
                      <span>Route</span>
                      <strong>{selectedBus.route || 'Unknown'}</strong>
                    </div>
                    <div className="selected-bus-detail">
                      <span>Driver</span>
                      <strong>{selectedBus.driverName || 'Not assigned'}</strong>
                    </div>
                    <div className="selected-bus-detail">
                      <span>Driver contact</span>
                      <strong>{selectedBus.driverPhone || 'Not available'}</strong>
                    </div>
                    <div className="selected-bus-detail">
                      <span>Bus capacity</span>
                      <strong>{selectedBus.capacity ?? 'Not available'}</strong>
                    </div>
                    <div className="selected-bus-detail">
                      <span>Starting point</span>
                      <strong>{selectedBus.startPoint || 'Not available'}</strong>
                    </div>
                    <div className="selected-bus-detail">
                      <span>Ending point</span>
                      <strong>{selectedBus.endPoint || 'Not available'}</strong>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'routes' && (
          <section className="student-panel">
            <h2 className="student-panel-title">Bus Routes</h2>

            {routes.length === 0 ? (
              <p className="student-empty">No routes available</p>
            ) : (
              <div className="student-route-list">
                {routes.map((route) => (
                  <div key={route._id} className="student-route-card">
                    <h3>{route.routeName}</h3>

                    <div className="route-points">
                      <div className="route-point">
                        <strong>Start Point</strong>
                        <p>{route.startPoint?.name}</p>
                      </div>

                      <div className="route-point">
                        <strong>End Point</strong>
                        <p>{route.endPoint?.name}</p>
                      </div>
                    </div>

                    {route.stops && route.stops.length > 0 && (
                      <div className="route-stops">
                        <strong>Route Stops</strong>
                        <div className="route-stop-list">
                          {route.stops.map((stop, index) => (
                            <span key={index} className="route-stop">
                              {stop.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'notifications' && (
          <section className="student-panel">
            <h2 className="student-panel-title">Notifications & Alerts</h2>

            {notifications.length === 0 ? (
              <p className="student-empty">No notifications available</p>
            ) : (
              <div className="student-notification-list">
                {notifications.map((notification) => (
                  <div
                    key={notification._id}
                    className={`student-notification ${
                      ['alert', 'warning', 'announcement'].includes(notification.type)
                        ? notification.type
                        : ''
                    }`}
                  >
                    <div className="notification-heading">
                      <h3>{notification.title}</h3>
                      <span className="notification-type">{notification.type}</span>
                    </div>
                    <p>{notification.message}</p>
                    <small>
                      {new Date(notification.createdAt).toLocaleString()}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'gallery' && (
          <section className="student-panel">
            <h2 className="student-panel-title">Campus Bus Gallery</h2>
            <div className="student-gallery">
              <img src="/bus_img1.jpg" alt="Campus bus 1" />
              <img src="/bus_img2.jpg" alt="Campus bus 2" />
              <img src="/bus_img3.jpg" alt="Campus bus 3" />
              <img src="/bus_img4.jpg" alt="Campus bus 4" />
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;
