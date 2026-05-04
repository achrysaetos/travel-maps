/**
 * Shanghai Meaning Map - Main Application
 * Loads GeoJSON data and renders an interactive Leaflet map with filtering.
 */

(function() {
  'use strict';

  // ─── Configuration ───
  const CONFIG = {
    dataUrl: 'data/shanghai_v2.geojson',
    center: [31.2304, 121.4737],
    zoom: 11,
    minZoom: 9,
    maxZoom: 18,
    clusterDisableZoom: 15,
    tiers: {
      S: { color: '#d7191c', label: 'Must do' },
      A: { color: '#fdae61', label: 'High value' },
      B: { color: '#2b83ba', label: 'Optional' },
      C: { color: '#777777', label: 'Niche' }
    }
  };

  // ─── State ───
  let map;
  let allFeatures = [];
  let categoryLayers = {};
  let categoryClusters = {};
  let activeTiers = new Set(['S', 'A', 'B', 'C']);
  let activeCategories = new Set();
  let activeCities = new Set();
  let searchQuery = '';
  let searchDebounceTimer = null;

  // ─── DOM refs ───
  const els = {
    map: document.getElementById('map'),
    sidebar: document.getElementById('sidebar'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    sidebarOpen: document.getElementById('sidebar-open'),
    categoryFilters: document.getElementById('category-filters'),
    cityFilters: document.getElementById('city-filters'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    resetBtn: document.getElementById('reset-filters'),
    visibleCount: document.getElementById('visible-count'),
    totalCount: document.getElementById('total-count')
  };

  // ─── Icons (SVG data URLs for reliability) ───
  function createIcon(tier) {
    const color = CONFIG.tiers[tier]?.color || CONFIG.tiers.C.color;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="28" height="28">
      <path fill="${color}" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
      <circle cx="12" cy="9" r="2.5" fill="white"/>
    </svg>`;
    return L.divIcon({
      className: 'custom-marker',
      html: `<div class="marker-pin" style="background:${color}"></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      popupAnchor: [0, -28]
    });
  }

  // ─── Popup content builder ───
  function buildPopup(props) {
    const tierColor = CONFIG.tiers[props.tier]?.color || '#777';
    const mapsQuery = encodeURIComponent(props.name);
    return `
      <div class="popup-content">
        <h3>${escapeHtml(props.name)}</h3>
        ${props.zh ? `<div class="popup-zh">${escapeHtml(props.zh)}</div>` : ''}
        <div class="popup-meta">
          <span class="tier-badge" style="background:${tierColor}">${props.tier}</span>
          <span class="category-badge">${escapeHtml(props.category)}</span>
        </div>
        ${props.suggested_day ? `<div class="popup-days"><strong>Suggested days:</strong> ${escapeHtml(props.suggested_day)}</div>` : ''}
        ${props.best_use ? `<div class="popup-best"><strong>Best for:</strong> ${escapeHtml(props.best_use)}</strong></div>` : ''}
        ${props.why_meaningful ? `<p class="popup-why">${escapeHtml(props.why_meaningful)}</p>` : ''}
        <div class="popup-links">
          <a href="https://www.google.com/maps/search/?api=1&query=${props.lat},${props.lon}" target="_blank" rel="noopener">
            <i class="fas fa-map-marker-alt"></i> Google Maps
          </a>
          <a href="http://maps.apple.com/?ll=${props.lat},${props.lon}&q=${mapsQuery}" target="_blank" rel="noopener">
            <i class="fas fa-map"></i> Apple Maps
          </a>
        </div>
        ${props.zh ? `<div class="popup-search">Search Amap: <strong>${escapeHtml(props.zh)}</strong></div>` : ''}
      </div>
    `;
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ─── Map initialization ───
  function initMap() {
    map = L.map(els.map, {
      center: CONFIG.center,
      zoom: CONFIG.zoom,
      minZoom: CONFIG.minZoom,
      maxZoom: CONFIG.maxZoom,
      zoomControl: true,
      attributionControl: true
    });

    // Tile layers
    const tiles = {
      light: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
      }),
      dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
      }),
      osm: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> contributors',
        maxZoom: 19
      }),
      satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
        maxZoom: 18
      })
    };

    tiles.light.addTo(map);

    L.control.layers({
      'Light': tiles.light,
      'Dark': tiles.dark,
      'OpenStreetMap': tiles.osm,
      'Satellite': tiles.satellite
    }, null, { position: 'topright', collapsed: true }).addTo(map);

    L.control.scale({ position: 'bottomright' }).addTo(map);
  }

  // ─── Data loading ───
  async function loadData() {
    try {
      const response = await fetch(CONFIG.dataUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const geojson = await response.json();
      allFeatures = geojson.features || [];

      // Normalize features: extract lat/lon from geometry
      allFeatures.forEach(f => {
        const coords = f.geometry?.coordinates;
        if (coords && coords.length >= 2) {
          f.properties.lon = coords[0];
          f.properties.lat = coords[1];
        }
      });

      els.totalCount.textContent = allFeatures.length;
      buildCityFilters();
      buildCategoryFilters();
      renderMarkers();
      updateStats();
    } catch (err) {
      console.error('Failed to load data:', err);
      els.map.innerHTML = `<div class="error-banner">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Failed to load map data. Please check your connection and try again.</p>
        <button onclick="location.reload()">Retry</button>
      </div>`;
    }
  }

  // ─── City filter builder ───
  function buildCityFilters() {
    const cities = new Map();
    allFeatures.forEach(f => {
      const city = f.properties.city || 'Other';
      const count = cities.get(city) || 0;
      cities.set(city, count + 1);
    });

    const sortedCities = Array.from(cities.entries()).sort((a, b) => b[1] - a[1]);

    els.cityFilters.innerHTML = sortedCities.map(([city, count]) => {
      activeCities.add(city);
      return `
        <label class="city-filter">
          <input type="checkbox" checked data-city="${escapeHtml(city)}">
          <span class="checkmark"></span>
          <span class="city-name" title="${escapeHtml(city)}">${escapeHtml(city)}</span>
          <span class="city-count">${count}</span>
        </label>
      `;
    }).join('');

    // Attach listeners
    els.cityFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        const city = cb.dataset.city;
        if (cb.checked) activeCities.add(city);
        else activeCities.delete(city);
        updateVisibility();
      });
    });

    // Select / unselect all cities
    const selectAllBtn = document.getElementById('select-all-cities');
    const unselectAllBtn = document.getElementById('unselect-all-cities');

    if (selectAllBtn) {
      selectAllBtn.addEventListener('click', () => {
        cities.forEach((_, city) => activeCities.add(city));
        els.cityFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = true);
        updateVisibility();
      });
    }

    if (unselectAllBtn) {
      unselectAllBtn.addEventListener('click', () => {
        activeCities.clear();
        els.cityFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
        updateVisibility();
      });
    }
  }

  // ─── Category filter builder ───
  function buildCategoryFilters() {
    // Gather per-category stats: total and per-tier counts
    const catStats = new Map();
    allFeatures.forEach(f => {
      const cat = f.properties.category || 'Other';
      const tier = f.properties.tier || 'C';
      if (!catStats.has(cat)) {
        catStats.set(cat, { total: 0, tiers: { S: 0, A: 0, B: 0, C: 0 } });
      }
      const stats = catStats.get(cat);
      stats.total++;
      if (stats.tiers[tier] !== undefined) stats.tiers[tier]++;
    });

    const sortedCats = Array.from(catStats.entries()).sort((a, b) => b[1].total - a[1].total);

    els.categoryFilters.innerHTML = sortedCats.map(([cat, stats]) => {
      activeCategories.add(cat);
      const tierBadges = ['S', 'A', 'B', 'C']
        .filter(t => stats.tiers[t] > 0)
        .map(t => `<span class="tier-count tier-${t.toLowerCase()}">${stats.tiers[t]}</span>`)
        .join('');
      return `
        <label class="category-filter">
          <input type="checkbox" checked data-category="${escapeHtml(cat)}">
          <span class="checkmark"></span>
          <span class="category-name" title="${escapeHtml(cat)}">${escapeHtml(cat)}</span>
          <span class="category-tier-badges">${tierBadges}</span>
        </label>
      `;
    }).join('');

    // Attach listeners
    els.categoryFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        const cat = cb.dataset.category;
        if (cb.checked) activeCategories.add(cat);
        else activeCategories.delete(cat);
        updateVisibility();
      });
    });

    // Select / unselect all
    const selectAllBtn = document.getElementById('select-all-categories');
    const unselectAllBtn = document.getElementById('unselect-all-categories');

    selectAllBtn.addEventListener('click', () => {
      catStats.forEach((_, cat) => activeCategories.add(cat));
      els.categoryFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = true);
      updateVisibility();
    });

    unselectAllBtn.addEventListener('click', () => {
      activeCategories.clear();
      els.categoryFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
      updateVisibility();
    });
  }

  // ─── Tier filter listeners ───
  function initTierFilters() {
    document.querySelectorAll('.tier-filters input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        const tier = cb.dataset.tier;
        if (cb.checked) activeTiers.add(tier);
        else activeTiers.delete(tier);
        updateVisibility();
      });
    });
  }

  // ─── Marker cache ───
  let allMarkers = [];

  // ─── Marker rendering ───
  function renderMarkers() {
    // Clear existing
    Object.values(categoryClusters).forEach(cluster => map.removeLayer(cluster));
    categoryLayers = {};
    categoryClusters = {};
    allMarkers = [];

    // Group by category
    const byCategory = {};
    allFeatures.forEach(f => {
      const cat = f.properties.category || 'Other';
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(f);
    });

    // Create cluster group per category
    Object.entries(byCategory).forEach(([cat, features]) => {
      const cluster = L.markerClusterGroup({
        disableClusteringAtZoom: CONFIG.clusterDisableZoom,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        maxClusterRadius: 50,
        iconCreateFunction: function(cluster) {
          return L.divIcon({
            className: 'marker-cluster',
            html: `<div class="cluster-inner">${cluster.getChildCount()}</div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
          });
        }
      });

      features.forEach(f => {
        const p = f.properties;
        const marker = L.marker([p.lat, p.lon], {
          icon: createIcon(p.tier)
        });
        marker.bindPopup(buildPopup(p), { maxWidth: 320, minWidth: 260 });
        marker.bindTooltip(`${p.tier} · ${p.name}${p.zh ? ` (${p.zh})` : ''}`, {
          direction: 'top',
          offset: [0, -28]
        });
        marker.featureProps = p;
        allMarkers.push(marker);
        cluster.addLayer(marker);
      });

      categoryClusters[cat] = cluster;
      cluster.addTo(map);
    });
  }

  // ─── Visibility update ───
  function updateVisibility() {
    const q = searchQuery.toLowerCase().trim();

    // Rebuild clusters from scratch based on filters
    Object.entries(categoryClusters).forEach(([cat, cluster]) => {
      const categoryActive = activeCategories.has(cat);

      // Clear cluster
      cluster.clearLayers();

      // Add back matching markers
      allMarkers.forEach(marker => {
        const p = marker.featureProps;
        if (p.category !== cat) return;

        const tierMatch = activeTiers.has(p.tier);
        const cityMatch = activeCities.has(p.city || 'Other');
        const searchMatch = !q ||
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.zh && p.zh.toLowerCase().includes(q)) ||
          (p.category && p.category.toLowerCase().includes(q)) ||
          (p.why_meaningful && p.why_meaningful.toLowerCase().includes(q));

        if (categoryActive && tierMatch && cityMatch && searchMatch) {
          cluster.addLayer(marker);
        }
      });
    });

    updateStats();
  }

  function updateStats() {
    let visible = 0;
    Object.values(categoryClusters).forEach(cluster => {
      cluster.eachLayer(() => visible++);
    });
    els.visibleCount.textContent = visible;
  }

  // ─── Search ───
  function initSearch() {
    els.searchInput.addEventListener('input', (e) => {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        searchQuery = e.target.value;
        els.searchClear.classList.toggle('hidden', !searchQuery);
        updateVisibility();
      }, 150);
    });

    els.searchClear.addEventListener('click', () => {
      els.searchInput.value = '';
      searchQuery = '';
      els.searchClear.classList.add('hidden');
      updateVisibility();
      els.searchInput.focus();
    });
  }

  // ─── Reset ───
  function initReset() {
    els.resetBtn.addEventListener('click', () => {
      // Reset tiers
      activeTiers = new Set(['S', 'A', 'B', 'C']);
      document.querySelectorAll('.tier-filters input').forEach(cb => cb.checked = true);

      // Reset cities
      activeCities = new Set();
      allFeatures.forEach(f => activeCities.add(f.properties.city || 'Other'));
      if (els.cityFilters) {
        els.cityFilters.querySelectorAll('input').forEach(cb => cb.checked = true);
      }

      // Reset categories
      activeCategories = new Set();
      allFeatures.forEach(f => activeCategories.add(f.properties.category || 'Other'));
      els.categoryFilters.querySelectorAll('input').forEach(cb => cb.checked = true);

      // Reset search
      clearTimeout(searchDebounceTimer);
      els.searchInput.value = '';
      searchQuery = '';
      els.searchClear.classList.add('hidden');

      updateVisibility();
    });
  }

  // ─── Sidebar toggle ───
  function initSidebar() {
    function closeSidebar() {
      els.sidebar.classList.remove('open');
      els.sidebarOpen.classList.remove('hidden');
      map.invalidateSize();
    }
    function openSidebar() {
      els.sidebar.classList.add('open');
      els.sidebarOpen.classList.add('hidden');
      map.invalidateSize();
    }

    els.sidebarToggle.addEventListener('click', closeSidebar);
    els.sidebarOpen.addEventListener('click', openSidebar);

    // Auto-close on mobile when clicking map
    map.on('click', () => {
      if (window.innerWidth <= 768) closeSidebar();
    });
  }

  // ─── Init ───
  function init() {
    initMap();
    initTierFilters();
    initSearch();
    initReset();
    loadData().then(() => {
      initSidebar();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
