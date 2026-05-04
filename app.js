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
      A: { color: '#e67e22', label: 'High value' },
      B: { color: '#f1c40f', label: 'Optional' },
      C: { color: '#777777', label: 'Niche' }
    }
  };

  // ─── State ───
  let map;
  let allFeatures = [];
  let categoryLayers = {};
  let categoryClusters = {};
  let activeTiers = new Set(['S', 'A', 'B']);
  let activeCityCategories = new Map(); // city -> Set(categories)
  let searchQuery = '';
  let searchDebounceTimer = null;

  // ─── DOM refs ───
  const els = {
    map: document.getElementById('map'),
    sidebar: document.getElementById('sidebar'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    sidebarOpen: document.getElementById('sidebar-open'),
    placesFilters: document.getElementById('places-filters'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    resetBtn: document.getElementById('reset-filters'),
    visibleCount: document.getElementById('visible-count'),
    totalCount: document.getElementById('total-count')
  };

  const DEFAULT_CITIES = new Set(['Shanghai', 'Hangzhou', 'Suzhou']);

  // ─── Helpers ───
  function getFirstLevelCategory(cat) {
    if (!cat) return 'Other';
    const parts = cat.split(' / ');
    return parts[0].trim();
  }

  // ─── Icons ───
  function createIcon(tier) {
    const color = CONFIG.tiers[tier]?.color || CONFIG.tiers.C.color;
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

      allFeatures.forEach(f => {
        const coords = f.geometry?.coordinates;
        if (coords && coords.length >= 2) {
          f.properties.lon = coords[0];
          f.properties.lat = coords[1];
        }
      });

      els.totalCount.textContent = allFeatures.length;
      buildPlacesFilters();
      renderMarkers();
      updateVisibility();
    } catch (err) {
      console.error('Failed to load data:', err);
      els.map.innerHTML = `<div class="error-banner">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Failed to load map data. Please check your connection and try again.</p>
        <button onclick="location.reload()">Retry</button>
      </div>`;
    }
  }

  // ─── Build hierarchical city → category filters ───
  function buildPlacesFilters() {
    // Structure: city -> category -> {total, tiers}
    const hierarchy = new Map();

    allFeatures.forEach(f => {
      const city = f.properties.city || 'Other';
      const cat = getFirstLevelCategory(f.properties.category);
      const tier = f.properties.tier || 'C';

      if (!hierarchy.has(city)) {
        hierarchy.set(city, { total: 0, categories: new Map() });
      }
      const cityData = hierarchy.get(city);
      cityData.total++;

      if (!cityData.categories.has(cat)) {
        cityData.categories.set(cat, { total: 0, tiers: { S: 0, A: 0, B: 0, C: 0 } });
      }
      const catData = cityData.categories.get(cat);
      catData.total++;
      if (catData.tiers[tier] !== undefined) catData.tiers[tier]++;
    });

    // Sort cities by total count
    const sortedCities = Array.from(hierarchy.entries()).sort((a, b) => b[1].total - a[1].total);

    // Initialize state: only default cities active
    activeCityCategories = new Map();
    sortedCities.forEach(([city, cityData]) => {
      if (DEFAULT_CITIES.has(city)) {
        activeCityCategories.set(city, new Set(cityData.categories.keys()));
      } else {
        activeCityCategories.set(city, new Set());
      }
    });

    // Build HTML
    els.placesFilters.innerHTML = sortedCities.map(([city, cityData]) => {
      const cityId = `city-${escapeHtml(city).replace(/[^a-zA-Z0-9]/g, '-')}`;
      const isDefaultCity = DEFAULT_CITIES.has(city);
      const cityChecked = isDefaultCity ? 'checked' : '';
      const sortedCats = Array.from(cityData.categories.entries()).sort((a, b) => b[1].total - a[1].total);

      const categoriesHtml = sortedCats.map(([cat, catData]) => {
        const tierBadges = ['S', 'A', 'B', 'C']
          .filter(t => catData.tiers[t] > 0)
          .map(t => `<span class="tier-count tier-${t.toLowerCase()}">${catData.tiers[t]}</span>`)
          .join('');
        const catChecked = isDefaultCity ? 'checked' : '';

        return `
          <label class="places-category">
            <input type="checkbox" ${catChecked} data-city="${escapeHtml(city)}" data-category="${escapeHtml(cat)}">
            <span class="checkmark"></span>
            <span class="places-category-name" title="${escapeHtml(cat)}">${escapeHtml(cat)}</span>
            <span class="places-category-badges">${tierBadges}</span>
          </label>
        `;
      }).join('');

      return `
        <div class="places-city-group">
          <label class="places-city">
            <input type="checkbox" ${cityChecked} data-city="${escapeHtml(city)}" id="${cityId}">
            <span class="checkmark"></span>
            <span class="places-city-name">${escapeHtml(city)}</span>
            <span class="places-city-count">${cityData.total}</span>
          </label>
          <div class="places-city-categories">
            ${categoriesHtml}
          </div>
        </div>
      `;
    }).join('');

    // Attach city checkbox listeners (bulk toggle)
    els.placesFilters.querySelectorAll('.places-city input').forEach(cb => {
      cb.addEventListener('change', () => {
        const city = cb.dataset.city;
        const cityGroup = cb.closest('.places-city-group');
        const catCbs = cityGroup.querySelectorAll('.places-category input');

        if (cb.checked) {
          const cats = new Set();
          catCbs.forEach(ccb => {
            ccb.checked = true;
            cats.add(ccb.dataset.category);
          });
          activeCityCategories.set(city, cats);
        } else {
          catCbs.forEach(ccb => { ccb.checked = false; });
          activeCityCategories.set(city, new Set());
        }
        updateVisibility();
      });
    });

    // Attach category checkbox listeners
    els.placesFilters.querySelectorAll('.places-category input').forEach(cb => {
      cb.addEventListener('change', () => {
        const city = cb.dataset.city;
        const cat = cb.dataset.category;
        const cityCats = activeCityCategories.get(city) || new Set();

        if (cb.checked) {
          cityCats.add(cat);
        } else {
          cityCats.delete(cat);
        }
        activeCityCategories.set(city, cityCats);

        // Update parent city checkbox state
        const cityGroup = cb.closest('.places-city-group');
        const cityCb = cityGroup.querySelector('.places-city input');
        const allCatCbs = cityGroup.querySelectorAll('.places-category input');
        const checkedCount = Array.from(allCatCbs).filter(ccb => ccb.checked).length;
        cityCb.checked = checkedCount > 0;
        cityCb.indeterminate = checkedCount > 0 && checkedCount < allCatCbs.length;

        updateVisibility();
      });
    });

    // Select / unselect all
    const selectAllBtn = document.getElementById('select-all-places');
    const unselectAllBtn = document.getElementById('unselect-all-places');

    if (selectAllBtn) {
      selectAllBtn.addEventListener('click', () => {
        els.placesFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => {
          cb.checked = true;
          cb.indeterminate = false;
        });
        hierarchy.forEach((data, city) => {
          activeCityCategories.set(city, new Set(data.categories.keys()));
        });
        updateVisibility();
      });
    }

    if (unselectAllBtn) {
      unselectAllBtn.addEventListener('click', () => {
        els.placesFilters.querySelectorAll('input[type="checkbox"]').forEach(cb => {
          cb.checked = false;
          cb.indeterminate = false;
        });
        activeCityCategories.forEach((_, city) => {
          activeCityCategories.set(city, new Set());
        });
        updateVisibility();
      });
    }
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
    Object.values(categoryClusters).forEach(cluster => map.removeLayer(cluster));
    categoryLayers = {};
    categoryClusters = {};
    allMarkers = [];

    const byCategory = {};
    allFeatures.forEach(f => {
      const cat = getFirstLevelCategory(f.properties.category);
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(f);
    });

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

    Object.entries(categoryClusters).forEach(([cat, cluster]) => {
      cluster.clearLayers();

      allMarkers.forEach(marker => {
        const p = marker.featureProps;
        if (getFirstLevelCategory(p.category) !== cat) return;

        const city = p.city || 'Other';
        const cityCats = activeCityCategories.get(city);
        const cityCatActive = cityCats && cityCats.has(cat);
        const tierMatch = activeTiers.has(p.tier);
        const searchMatch = !q ||
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.zh && p.zh.toLowerCase().includes(q)) ||
          (p.category && p.category.toLowerCase().includes(q)) ||
          (p.why_meaningful && p.why_meaningful.toLowerCase().includes(q));

        if (cityCatActive && tierMatch && searchMatch) {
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
      activeTiers = new Set(['S', 'A', 'B']);
      document.querySelectorAll('.tier-filters input').forEach(cb => {
        cb.checked = ['S', 'A', 'B'].includes(cb.dataset.tier);
      });

      // Reset places: rebuild filters from scratch
      buildPlacesFilters();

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
