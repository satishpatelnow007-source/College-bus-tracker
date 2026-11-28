import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import "../styles/AdminDashboard.css";

const initialBusForm = {
  busNumber: "",
  capacity: "",
  routeId: "",
  driverId: "",
};

const initialDriverForm = {
  name: "",
  driverId: "",
  busNumber: "",
  password: "",
  phone: "",
};

const initialRouteForm = {
  routeName: "",
  startPoint: { name: "" },
  endPoint: { name: "" },
  stops: [],
};

const AdminDashboard = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({});

  // Bus states
  const [buses, setBuses] = useState([]);
  const [busForm, setBusForm] = useState(initialBusForm);
  const [editingBus, setEditingBus] = useState(null);

  // Driver states
  const [drivers, setDrivers] = useState([]);
  const [driverForm, setDriverForm] = useState(initialDriverForm);
  const [editingDriver, setEditingDriver] = useState(null);

  // Route states
  const [routes, setRoutes] = useState([]);
  const [routeForm, setRouteForm] = useState(initialRouteForm);
  const [editingRoute, setEditingRoute] = useState(null);

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [notificationForm, setNotificationForm] = useState({
    title: "",
    message: "",
    type: "info",
  });

  // Analytics states
  const [driverSessions, setDriverSessions] = useState([]);
  const [analyticsFilter, setAnalyticsFilter] = useState({
    startDate: "",
    endDate: "",
    driverId: "",
  });

  // Authentication check
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    fetchDashboardData();
  }, [navigate]);

  // Fetch data when switching tabs
  useEffect(() => {
    if (activeTab === "buses") {
      fetchBuses();
      fetchRoutes();
      fetchDrivers();
    } else if (activeTab === "drivers") {
      fetchDrivers();
    } else if (activeTab === "routes") {
      fetchRoutes();
    } else if (activeTab === "notifications") {
      fetchNotifications();
    } else if (activeTab === "analytics") {
      fetchDriverSessions();
    }
  }, [activeTab]);

  // Dashboard data
  const fetchDashboardData = async () => {
    try {
      const response = await api.get("/admin/dashboard");
      setStats(response.data.stats || {});
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    }
  };

  // Fetch buses
  const fetchBuses = async () => {
    try {
      const response = await api.get("/admin/buses");
      const busData = Array.isArray(response.data)
        ? response.data
        : response.data?.buses || [];
      setBuses(busData);
    } catch (error) {
      console.error("Error fetching buses:", error);
      alert(error.response?.data?.message || "Error fetching buses");
    }
  };

  // Fetch drivers
  const fetchDrivers = async () => {
    try {
      const response = await api.get("/admin/drivers");
      const allDrivers = response.data?.drivers || [];
      const activeDrivers = allDrivers.filter(
        (driver) => driver.isActive !== false
      );
      setDrivers(activeDrivers);
    } catch (error) {
      console.error("Error fetching drivers:", error);
    }
  };

  // Fetch routes
  const fetchRoutes = async () => {
    try {
      const response = await api.get("/admin/routes");
      const allRoutes = response.data?.routes || [];
      const activeRoutes = allRoutes.filter(
        (route) => route.isActive !== false
      );
      setRoutes(activeRoutes);
    } catch (error) {
      console.error("Error fetching routes:", error);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const response = await api.get("/admin/notifications");
      setNotifications(response.data?.notifications || []);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  // Fetch driver sessions
  const fetchDriverSessions = async () => {
    try {
      const params = new URLSearchParams();

      if (analyticsFilter.startDate) {
        params.append("startDate", analyticsFilter.startDate);
      }
      if (analyticsFilter.endDate) {
        params.append("endDate", analyticsFilter.endDate);
      }
      if (analyticsFilter.driverId) {
        params.append("driverId", analyticsFilter.driverId);
      }

      const query = params.toString();
      const response = await api.get(
        `/admin/analytics/driver-sessions${query ? `?${query}` : ""}`
      );
      setDriverSessions(response.data?.sessions || []);
    } catch (error) {
      console.error("Error fetching driver sessions:", error);
    }
  };

  // =========================
  // BUS MANAGEMENT
  // =========================

  const handleBusSubmit = async (e) => {
    e.preventDefault();

    if (!busForm.busNumber.trim()) {
      alert("Please enter bus number");
      return;
    }

    if (!busForm.capacity || Number(busForm.capacity) < 1) {
      alert("Please enter a valid bus capacity");
      return;
    }

    if (!busForm.routeId) {
      alert("Please select a route");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        busNumber: busForm.busNumber.trim().toUpperCase(),
        capacity: Number(busForm.capacity),
        routeId: busForm.routeId,
        driverId: busForm.driverId || "",
      };

      if (editingBus) {
        await api.put(`/admin/buses/${editingBus._id}`, payload);
        alert("Bus updated successfully!");
      } else {
        await api.post("/admin/buses", payload);
        alert("Bus added successfully!");
      }

      setBusForm(initialBusForm);
      setEditingBus(null);
      await fetchBuses();
      await fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || "Error saving bus");
    } finally {
      setLoading(false);
    }
  };

  const startEditingBus = (bus) => {
    setEditingBus(bus);
    setBusForm({
      busNumber: bus.busNumber || "",
      capacity: bus.capacity?.toString() || "",
      routeId: bus.route?._id || bus.route || "",
      driverId: bus.driver?._id || bus.driver || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelBusEdit = () => {
    setEditingBus(null);
    setBusForm(initialBusForm);
  };

  const deleteBus = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this bus?"
    );
    if (!confirmed) return;

    try {
      await api.delete(`/admin/buses/${id}`);
      alert("Bus deleted successfully!");
      await fetchBuses();
      await fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || "Error deleting bus");
    }
  };

  // =========================
  // DRIVER MANAGEMENT
  // =========================

  const handleDriverSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = { ...driverForm };
      if (editingDriver && !payload.password) {
        delete payload.password;
      }

      if (editingDriver) {
        await api.put(`/admin/drivers/${editingDriver._id}`, payload);
        alert("Driver updated successfully!");
      } else {
        await api.post("/admin/drivers", payload);
        alert("Driver created successfully!");
      }

      setDriverForm(initialDriverForm);
      setEditingDriver(null);
      await fetchDrivers();
      await fetchBuses();
      await fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || "Error saving driver");
    } finally {
      setLoading(false);
    }
  };

  const startEditingDriver = (driver) => {
    setEditingDriver(driver);
    setDriverForm({
      name: driver.name || "",
      driverId: driver.driverId || "",
      busNumber: driver.busNumber || "",
      password: "",
      phone: driver.phone || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelDriverEdit = () => {
    setEditingDriver(null);
    setDriverForm(initialDriverForm);
  };

  const deleteDriver = async (id) => {
    if (!window.confirm("Are you sure you want to delete this driver?")) {
      return;
    }

    try {
      await api.delete(`/admin/drivers/${id}`);
      alert("Driver deleted successfully!");
      await fetchDrivers();
      await fetchBuses();
      await fetchDashboardData();
    } catch (error) {
      alert(error.response?.data?.message || "Error deleting driver");
    }
  };

  // =========================
  // ROUTE MANAGEMENT
  // =========================

  const handleRouteSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingRoute) {
        await api.put(`/admin/routes/${editingRoute._id}`, routeForm);
        alert("Route updated successfully!");
      } else {
        await api.post("/admin/routes", routeForm);
        alert("Route created successfully!");
      }

      setRouteForm(initialRouteForm);
      setEditingRoute(null);
      await fetchRoutes();
      await fetchBuses();
    } catch (error) {
      alert(error.response?.data?.message || "Error saving route");
    } finally {
      setLoading(false);
    }
  };

  const startEditingRoute = (route) => {
    setEditingRoute(route);
    setRouteForm({
      routeName: route.routeName || "",
      startPoint: route.startPoint || { name: "" },
      endPoint: route.endPoint || { name: "" },
      stops: route.stops || [],
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelRouteEdit = () => {
    setEditingRoute(null);
    setRouteForm(initialRouteForm);
  };

  const deleteRoute = async (id) => {
    if (!window.confirm("Are you sure you want to delete this route?")) {
      return;
    }

    try {
      await api.delete(`/admin/routes/${id}`);
      alert("Route deleted successfully!");
      await fetchRoutes();
      await fetchBuses();
    } catch (error) {
      alert(error.response?.data?.message || "Error deleting route");
    }
  };

  // =========================
  // NOTIFICATION MANAGEMENT
  // =========================

  const handleNotificationSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post("/admin/notifications", notificationForm);
      alert("Notification sent successfully!");
      setNotificationForm({
        title: "",
        message: "",
        type: "info",
      });
      await fetchNotifications();
    } catch (error) {
      alert(error.response?.data?.message || "Error sending notification");
    } finally {
      setLoading(false);
    }
  };

  const deleteNotification = async (id) => {
    if (!window.confirm("Are you sure you want to delete this notification?")) {
      return;
    }

    try {
      await api.delete(`/admin/notifications/${id}`);
      alert("Notification deleted successfully!");
      await fetchNotifications();
    } catch (error) {
      alert(error.response?.data?.message || "Error deleting notification");
    }
  };

  // =========================
  // ANALYTICS
  // =========================

  const resetAnalytics = async () => {
    const confirmed = window.confirm(
      "Reset analytics data? This will permanently delete all driver session records."
    );
    if (!confirmed) return;

    setLoading(true);

    try {
      await api.post("/admin/analytics/reset");
      setDriverSessions([]);
      await fetchDashboardData();
      alert("Analytics data reset successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Error resetting analytics");
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/admin/login", { replace: true });
  };

  // =========================
  // STOP EDITOR
  // =========================

  const StopEditor = ({ stops = [], onChange }) => {
    const [name, setName] = useState("");
    const [estimatedTime, setEstimatedTime] = useState("");
    const [latitude, setLatitude] = useState("");
    const [longitude, setLongitude] = useState("");

    const addStop = () => {
      if (!name.trim()) {
        alert("Please enter stop name");
        return;
      }

      const hasLatitude = latitude.trim() !== "";
      const hasLongitude = longitude.trim() !== "";

      if (hasLatitude !== hasLongitude) {
        alert("Please enter both latitude and longitude");
        return;
      }

      const lat = hasLatitude ? Number(latitude) : null;
      const lng = hasLongitude ? Number(longitude) : null;

      if (
        hasLatitude &&
        (!Number.isFinite(lat) ||
          !Number.isFinite(lng) ||
          lat < -90 ||
          lat > 90 ||
          lng < -180 ||
          lng > 180)
      ) {
        alert("Please enter valid coordinates");
        return;
      }

      const newStop = {
        name: name.trim(),
        estimatedTime: estimatedTime.trim(),
        ...(hasLatitude
          ? { latitude: lat, longitude: lng }
          : {}),
      };

      onChange([...stops, newStop]);
      setName("");
      setEstimatedTime("");
      setLatitude("");
      setLongitude("");
    };

    const removeStop = (index) => {
      onChange(stops.filter((_, i) => i !== index));
    };

    return (
      <div className="stop-editor">
        <div>
          <input
            type="text"
            placeholder="Stop Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <input
            type="text"
            placeholder="Estimated Time (optional)"
            value={estimatedTime}
            onChange={(e) => setEstimatedTime(e.target.value)}
          />

          <input
            type="number"
            step="any"
            placeholder="Latitude (optional)"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
          />

          <input
            type="number"
            step="any"
            placeholder="Longitude (optional)"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
          />

          <button type="button" onClick={addStop}>
            Add Stop
          </button>
        </div>

        <div className="stops-list">
          {stops.length > 0 ? (
            stops.map((stop, index) => (
              <div key={`${stop.name}-${index}`} className="stop-item">
                <div>
                  <strong>{stop.name}</strong>
                  {stop.estimatedTime && <span> — {stop.estimatedTime}</span>}
                  {stop.latitude != null && stop.longitude != null && (
                    <small>
                      {" "}({stop.latitude}, {stop.longitude})
                    </small>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeStop(index)}
                >
                  Remove
                </button>
              </div>
            ))
          ) : (
            <small>No stops added</small>
          )}
        </div>
      </div>
    );
  };

  // =========================
  // MAIN UI
  // =========================

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <h1>Admin Dashboard</h1>
        <button onClick={logout} className="logout-btn">
          Logout
        </button>
      </header>

      <nav className="admin-nav">
        <button
          className={activeTab === "dashboard" ? "active" : ""}
          onClick={() => setActiveTab("dashboard")}
        >
          Dashboard
        </button>

        <button
          className={activeTab === "buses" ? "active" : ""}
          onClick={() => setActiveTab("buses")}
        >
          Buses
        </button>

        <button
          className={activeTab === "drivers" ? "active" : ""}
          onClick={() => setActiveTab("drivers")}
        >
          Drivers
        </button>

        <button
          className={activeTab === "routes" ? "active" : ""}
          onClick={() => setActiveTab("routes")}
        >
          Routes
        </button>

        <button
          className={activeTab === "notifications" ? "active" : ""}
          onClick={() => setActiveTab("notifications")}
        >
          Notifications
        </button>

        <button
          className={activeTab === "analytics" ? "active" : ""}
          onClick={() => setActiveTab("analytics")}
        >
          Analytics
        </button>
      </nav>

      <main className="admin-content">
        {/* Dashboard */}
        {activeTab === "dashboard" && (
          <section className="dashboard-overview">
            <h2>System Overview</h2>

            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Drivers</h3>
                <p>{stats.totalDrivers || 0}</p>
              </div>

              <div className="stat-card">
                <h3>Total Routes</h3>
                <p>{stats.totalRoutes || 0}</p>
              </div>

              <div className="stat-card">
                <h3>Total Buses</h3>
                <p>{stats.totalBuses || buses.length || 0}</p>
              </div>
            </div>
          </section>
        )}

        {/* BUS MANAGEMENT */}
        {activeTab === "buses" && (
          <section className="buses-section">
            <h2>Bus Management</h2>

            <form onSubmit={handleBusSubmit} className="driver-form">
              <h3>{editingBus ? "Edit Bus" : "Add New Bus"}</h3>

              <div className="form-grid">
                <input
                  type="text"
                  placeholder="Bus Number"
                  value={busForm.busNumber}
                  onChange={(e) =>
                    setBusForm({
                      ...busForm,
                      busNumber: e.target.value.toUpperCase(),
                    })
                  }
                  required
                />

                <input
                  type="number"
                  placeholder="Bus Capacity"
                  min="1"
                  value={busForm.capacity}
                  onChange={(e) =>
                    setBusForm({ ...busForm, capacity: e.target.value })
                  }
                  required
                />

                <select
                  value={busForm.routeId}
                  onChange={(e) =>
                    setBusForm({ ...busForm, routeId: e.target.value })
                  }
                  required
                >
                  <option value="">Select Route</option>
                  {routes.map((route) => (
                    <option key={route._id} value={route._id}>
                      {route.routeName}
                    </option>
                  ))}
                </select>

                <select
                  value={busForm.driverId}
                  onChange={(e) =>
                    setBusForm({ ...busForm, driverId: e.target.value })
                  }
                >
                  <option value="">No Driver Assigned</option>
                  {drivers.map((driver) => (
                    <option key={driver._id} value={driver._id}>
                      {driver.name} ({driver.driverId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-actions">
                <button type="submit" disabled={loading}>
                  {loading
                    ? "Saving..."
                    : editingBus
                    ? "Update Bus"
                    : "Add Bus"}
                </button>

                {editingBus && (
                  <button type="button" onClick={cancelBusEdit}>
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="drivers-list">
              <h3>Existing Buses</h3>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Bus Number</th>
                      <th>Capacity</th>
                      <th>Assigned Route</th>
                      <th>Assigned Driver</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {buses.map((bus) => (
                      <tr key={bus._id}>
                        <td>{bus.busNumber}</td>
                        <td>{bus.capacity}</td>
                        <td>{bus.route?.routeName || "Not assigned"}</td>
                        <td>{bus.driver?.name || "Not assigned"}</td>
                        <td>
                          <span
                            className={`status ${
                              bus.status === "active" ? "online" : "offline"
                            }`}
                          >
                            {bus.status || "Unknown"}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => startEditingBus(bus)}
                            className="edit-btn"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBus(bus._id)}
                            className="delete-btn"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {buses.length === 0 && (
                      <tr>
                        <td colSpan="6">No buses found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* DRIVER MANAGEMENT */}
        {activeTab === "drivers" && (
          <section className="drivers-section">
            <h2>Driver Management</h2>

            <form onSubmit={handleDriverSubmit} className="driver-form">
              <h3>{editingDriver ? "Edit Driver" : "Add New Driver"}</h3>

              <div className="form-grid">
                <input
                  type="text"
                  placeholder="Driver Name"
                  value={driverForm.name}
                  onChange={(e) =>
                    setDriverForm({ ...driverForm, name: e.target.value })
                  }
                  required
                />

                <input
                  type="text"
                  placeholder="Driver ID"
                  value={driverForm.driverId}
                  onChange={(e) =>
                    setDriverForm({ ...driverForm, driverId: e.target.value })
                  }
                  required
                />

                <input
                  type="text"
                  placeholder="Bus Number"
                  value={driverForm.busNumber}
                  onChange={(e) =>
                    setDriverForm({ ...driverForm, busNumber: e.target.value })
                  }
                  required
                />

                <input
                  type="password"
                  placeholder={
                    editingDriver
                      ? "New Password (leave blank to keep current)"
                      : "Password"
                  }
                  value={driverForm.password}
                  onChange={(e) =>
                    setDriverForm({ ...driverForm, password: e.target.value })
                  }
                  required={!editingDriver}
                />

                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={driverForm.phone}
                  onChange={(e) =>
                    setDriverForm({ ...driverForm, phone: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-actions">
                <button type="submit" disabled={loading}>
                  {loading
                    ? "Saving..."
                    : editingDriver
                    ? "Update Driver"
                    : "Add Driver"}
                </button>

                {editingDriver && (
                  <button type="button" onClick={cancelDriverEdit}>
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="drivers-list">
              <h3>Existing Drivers</h3>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Driver ID</th>
                      <th>Bus Number</th>
                      <th>Phone</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {drivers.map((driver) => (
                      <tr key={driver._id}>
                        <td>{driver.name}</td>
                        <td>{driver.driverId}</td>
                        <td>{driver.busNumber}</td>
                        <td>{driver.phone}</td>
                        <td>
                          <span
                            className={`status ${
                              driver.isOnline ? "online" : "offline"
                            }`}
                          >
                            {driver.isOnline ? "Online" : "Offline"}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => startEditingDriver(driver)}
                            className="edit-btn"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteDriver(driver._id)}
                            className="delete-btn"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {drivers.length === 0 && (
                      <tr>
                        <td colSpan="6">No drivers found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ROUTE MANAGEMENT */}
        {activeTab === "routes" && (
          <section className="routes-section">
            <h2>Route Management</h2>

            <form onSubmit={handleRouteSubmit} className="route-form">
              <h3>{editingRoute ? "Edit Route" : "Add New Route"}</h3>

              <input
                type="text"
                placeholder="Route Name"
                value={routeForm.routeName}
                onChange={(e) =>
                  setRouteForm({ ...routeForm, routeName: e.target.value })
                }
                required
              />

              <div className="location-inputs">
                <h4>Start Point</h4>
                <input
                  type="text"
                  placeholder="Start Point Name"
                  value={routeForm.startPoint.name}
                  onChange={(e) =>
                    setRouteForm({
                      ...routeForm,
                      startPoint: {
                        ...routeForm.startPoint,
                        name: e.target.value,
                      },
                    })
                  }
                  required
                />
              </div>

              <div className="location-inputs">
                <h4>End Point</h4>
                <input
                  type="text"
                  placeholder="End Point Name"
                  value={routeForm.endPoint.name}
                  onChange={(e) =>
                    setRouteForm({
                      ...routeForm,
                      endPoint: {
                        ...routeForm.endPoint,
                        name: e.target.value,
                      },
                    })
                  }
                  required
                />
              </div>

              <div className="stops-input">
                <h4>Stops (between start and end)</h4>
                <StopEditor
                  stops={routeForm.stops}
                  onChange={(stops) =>
                    setRouteForm({ ...routeForm, stops })
                  }
                />
              </div>

              <div className="form-actions">
                <button type="submit" disabled={loading}>
                  {loading
                    ? "Saving..."
                    : editingRoute
                    ? "Update Route"
                    : "Add Route"}
                </button>

                {editingRoute && (
                  <button type="button" onClick={cancelRouteEdit}>
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="routes-list">
              <h3>Existing Routes</h3>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Route Name</th>
                      <th>Route Path</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {routes.map((route) => (
                      <tr key={route._id}>
                        <td>{route.routeName}</td>
                        <td>
                          {route.startPoint?.name}
                          {route.stops?.length > 0 && (
                            <span>
                              {" → "}
                              {route.stops
                                .map((stop) => stop.name)
                                .join(" → ")}
                            </span>
                          )}
                          <span> → {route.endPoint?.name}</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => startEditingRoute(route)}
                            className="edit-btn"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRoute(route._id)}
                            className="delete-btn"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {routes.length === 0 && (
                      <tr>
                        <td colSpan="3">No routes found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <section className="notifications-section">
            <h2>Notification Management</h2>

            <form
              onSubmit={handleNotificationSubmit}
              className="notification-form"
            >
              <h3>Send New Notification</h3>

              <input
                type="text"
                placeholder="Notification Title"
                value={notificationForm.title}
                onChange={(e) =>
                  setNotificationForm({
                    ...notificationForm,
                    title: e.target.value,
                  })
                }
                required
              />

              <textarea
                placeholder="Notification Message"
                value={notificationForm.message}
                onChange={(e) =>
                  setNotificationForm({
                    ...notificationForm,
                    message: e.target.value,
                  })
                }
                rows="4"
                required
              />

              <select
                value={notificationForm.type}
                onChange={(e) =>
                  setNotificationForm({
                    ...notificationForm,
                    type: e.target.value,
                  })
                }
              >
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="alert">Alert</option>
                <option value="announcement">Announcement</option>
              </select>

              <button
                className="my-btn"
                type="submit"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Notification"}
              </button>
            </form>

            <div className="notifications-list">
              <h3>Recent Notifications</h3>

              <div className="notifications-container">
                {notifications.map((notification) => (
                  <div
                    key={notification._id}
                    className={`notification-card ${notification.type}`}
                  >
                    <div className="notification-header">
                      <h4>{notification.title}</h4>
                      <span className="notification-type">
                        {notification.type}
                      </span>
                    </div>

                    <p>{notification.message}</p>

                    <div className="notification-footer">
                      <small>
                        {new Date(notification.createdAt).toLocaleString()}
                      </small>

                      <button
                        type="button"
                        onClick={() =>
                          deleteNotification(notification._id)
                        }
                        className="delete-btn small"
                        aria-label="Delete notification"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}

                {notifications.length === 0 && (
                  <p>No notifications found.</p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ANALYTICS */}
        {activeTab === "analytics" && (
          <section className="analytics-section">
            <div className="sessions-list">
              <div>
                <h3>Driver Sessions</h3>
                <button
                  type="button"
                  className="danger-btn my-btn"
                  onClick={resetAnalytics}
                  disabled={loading}
                >
                  {loading ? "Please wait..." : "Reset Analytics"}
                </button>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Driver</th>
                      <th>Bus Number</th>
                      <th>Login Time</th>
                      <th>Logout Time</th>
                      <th>Duration (min)</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {driverSessions.map((session) => (
                      <tr key={session._id}>
                        <td>{session.driverName}</td>
                        <td>{session.busNumber}</td>
                        <td>
                          {new Date(session.loginTime).toLocaleString()}
                        </td>
                        <td>
                          {session.logoutTime
                            ? new Date(session.logoutTime).toLocaleString()
                            : "Still Active"}
                        </td>
                        <td>{session.sessionDuration ?? "N/A"}</td>
                        <td>
                          <span
                            className={`status ${
                              session.isActive ? "active" : "completed"
                            }`}
                          >
                            {session.isActive ? "Active" : "Completed"}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {driverSessions.length === 0 && (
                      <tr>
                        <td colSpan="6">No driver sessions found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
