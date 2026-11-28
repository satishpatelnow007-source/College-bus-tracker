import React, { useEffect, useRef } from 'react';

const BusMap = ({ buses = [], selectedBus, height = '400px' }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});
  const latestDataRef = useRef({ buses, selectedBus });

  // Keep the newest props available to Leaflet callbacks, including script onload.
  latestDataRef.current = { buses, selectedBus };

  const updateBusMarkers = () => {
    const map = mapInstanceRef.current;
    const L = window.L;

    if (!map || !L) return;

    Object.values(markersRef.current).forEach((marker) => {
      if (map.hasLayer(marker)) map.removeLayer(marker);
    });
    markersRef.current = {};

    const { buses: currentBuses, selectedBus: currentSelectedBus } =
      latestDataRef.current;
    const safeBuses = Array.isArray(currentBuses) ? currentBuses : [];
    let selectedMarker = null;
    const markerList = [];

    safeBuses.forEach((bus, index) => {
      if (!bus?.location) return;

      const lat = Number(bus.location.latitude);
      const lng = Number(bus.location.longitude);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return;
      }

      const isSelected =
        currentSelectedBus &&
        String(currentSelectedBus.number) === String(bus.number);

      const isOnline = bus.status === 'Online';
      const iconColor = isSelected ? '#2563eb' : isOnline ? '#16a34a' : '#dc2626';
      const markerSize = isSelected ? 38 : 28;

      const iconHtml = `
        <div style="
          width: ${markerSize}px;
          height: ${markerSize}px;
          box-sizing: border-box;
          background: ${iconColor};
          border: ${isSelected ? '4px solid #dbeafe' : '3px solid #ffffff'};
          border-radius: 50%;
          box-shadow: ${isSelected
            ? '0 0 0 5px rgba(37, 99, 235, 0.25), 0 3px 8px rgba(0,0,0,0.35)'
            : '0 2px 5px rgba(0,0,0,0.3)'};
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: ${isSelected ? '16px' : '12px'};
          font-weight: bold;
        ">${isSelected ? '★' : 'B'}</div>
      `;

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-bus-icon',
        iconSize: [markerSize, markerSize],
        iconAnchor: [markerSize / 2, markerSize / 2]
      });

      const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);

      const popupContent = document.createElement('div');
      popupContent.style.textAlign = 'center';

      const title = document.createElement('strong');
      title.textContent = `Bus ${bus.number || 'Unknown'}`;
      popupContent.appendChild(title);
      popupContent.appendChild(document.createElement('br'));
      popupContent.append(`Route: ${bus.route || 'Unknown'}`);
      popupContent.appendChild(document.createElement('br'));
      popupContent.append(`Status: ${bus.status || 'Unknown'}`);

      if (bus.eta) {
        popupContent.appendChild(document.createElement('br'));
        popupContent.append(`ETA: ${bus.eta}`);
      }

      marker.bindPopup(popupContent);
      markersRef.current[bus.number || `bus-${index}-${lat}-${lng}`] = marker;
      markerList.push(marker);

      if (isSelected) selectedMarker = marker;
    });

    if (selectedMarker) {
      const selectedLatLng = selectedMarker.getLatLng();
      map.setView(selectedLatLng, 16, { animate: true });
      selectedMarker.openPopup();
    } else if (markerList.length > 0) {
      const group = L.featureGroup(markerList);
      const bounds = group.getBounds();

      if (bounds.isValid()) {
        map.fitBounds(bounds.pad(0.1), { maxZoom: 15 });
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    let scriptElement = null;
    let createdScript = false;

    const initializeMap = () => {
      if (
        cancelled ||
        !mapRef.current ||
        !window.L ||
        mapInstanceRef.current
      ) {
        return;
      }

      const L = window.L;
      mapInstanceRef.current = L.map(mapRef.current).setView(
        [23.2599, 77.4126],
        12
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapInstanceRef.current);

      updateBusMarkers();
    };

    const loadLeaflet = () => {
      if (window.L) {
        initializeMap();
        return;
      }

      if (
        !document.querySelector(
          'link[href*="leaflet@1.9.4/dist/leaflet.css"]'
        )
      ) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href =
          'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      const existingScript = document.querySelector(
        'script[src*="leaflet@1.9.4/dist/leaflet.js"]'
      );

      if (existingScript) {
        scriptElement = existingScript;
        existingScript.addEventListener('load', initializeMap);

        // Covers the case where the script finished loading just before listener setup.
        if (window.L) initializeMap();
        return;
      }

      scriptElement = document.createElement('script');
      scriptElement.src =
        'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      scriptElement.onload = initializeMap;
      document.body.appendChild(scriptElement);
      createdScript = true;
    };

    loadLeaflet();

    return () => {
      cancelled = true;

      if (scriptElement) {
        scriptElement.removeEventListener('load', initializeMap);
        if (createdScript && !window.L) {
          scriptElement.remove();
        }
      }

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      markersRef.current = {};
    };
  }, []);

  useEffect(() => {
    updateBusMarkers();
  }, [buses, selectedBus]);

  return (
    <div
      ref={mapRef}
      style={{
        height,
        width: '100%',
        borderRadius: '10px',
        border: '2px solid #3b82f6'
      }}
    />
  );
};

export default BusMap;
