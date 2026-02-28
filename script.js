const map = L.map('map', {
  zoomControl: false
}).setView([13.7563, 100.5018], 10);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

const listDiv = document.getElementById('shop-list');

// หมุด TrueMoney แบบหยดน้ำ + ป้าย + เรืองแสง
const tmIcon = L.divIcon({
  className: 'custom-pin',
  html: `
        <div class="tm-pin-container">
            <div class="tm-pin-aura"></div>
            <div class="tm-pin-label">TrueMoney</div>
            <div class="tm-pin-drop"><span>W</span></div>
        </div>
    `,
  iconSize: [60, 60],
  iconAnchor: [30, 60]
});

let currentMarkers = L.layerGroup().addTo(map);
let radiusCircle = null;
let userLoc = null;
let routingControl = null;

function goToMyLocation() {
  map.locate({
    setView: true,
    maxZoom: 12
  });
}

function startNav(lat, lng) {
  if (!userLoc) return alert("กรุณาเปิด GPS");
  if (routingControl) map.removeControl(routingControl);
  
  routingControl = L.Routing.control({
    waypoints: [L.latLng(userLoc.lat, userLoc.lng), L.latLng(lat, lng)],
    lineOptions: {
      styles: [{
        color: '#4caf50',
        weight: 6
      }]
    },
    createMarker: () => null
  }).addTo(map);
  
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}

async function fetchShops() {
  const bounds = map.getBounds();
  const ref = userLoc || map.getCenter();
  const query = `[out:json][timeout:25];node["brand"~"7-Eleven|Lotus|Big C|CJ"](${bounds.getSouth()},${bounds.getWest()},${bounds.getNorth()},${bounds.getEast()});out;`;
  
  try {
    const res = await fetch('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query));
    const data = await res.json();
    
    listDiv.innerHTML = '';
    currentMarkers.clearLayers();
    
    data.elements.forEach(el => {
      const dist = (map.distance([ref.lat, ref.lng], [el.lat, el.lon]) / 1000);
      const name = el.tags.name || "TrueMoney Partner";
      
      L.marker([el.lat, el.lon], { icon: tmIcon })
        .addTo(currentMarkers)
        .bindPopup(`<b>${name}</b><br>ห่างจากคุณ: ${dist.toFixed(1)} กม.`);
        
      if (dist <= 30) {
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
            <div>
                <div class="shop-name">${name}</div>
                <div class="shop-dist">📍 ห่างจากคุณ ${dist.toFixed(1)} กม.</div>
            </div>
            <button class="nav-btn" onclick="startNav(${el.lat}, ${el.lon})">นำทาง</button>
        `;
        listDiv.appendChild(card);
      }
    });
  } catch (e) {
    console.error("Error fetching shops:", e);
  }
}

map.on('moveend', fetchShops);

map.on('locationfound', (e) => {
  userLoc = e.latlng;
  // --- 🟠 ส่วนที่ยืนยันว่า "รัศมี 30 กม." จะไม่หายไปไหน ---
  if (radiusCircle) map.removeLayer(radiusCircle);
  
  radiusCircle = L.circle(e.latlng, {
    radius: 30000,
    color: '#ff5722',
    fillColor: '#ff5722',
    fillOpacity: 0.1,
    weight: 2
  }).addTo(map);
  
  L.circleMarker(e.latlng, {
    radius: 8,
    color: '#2196f3',
    fillColor: 'white',
    fillOpacity: 1,
    weight: 3
  }).addTo(map);
  
  fetchShops();
});

goToMyLocation();