import { db } from "./firebase-config.js";
import {
  doc, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { statusPillClass, formatDate } from "./utils.js";

const trackForm = document.getElementById("trackForm");
const trackInput = document.getElementById("trackInput");
const emptyState = document.getElementById("emptyState");
const notFound = document.getElementById("notFound");
const result = document.getElementById("result");

let map, marker, unsubscribe, unsubscribeLive;
let lastShipmentData = null;
let liveLocation = null;

function initMap() {
  map = L.map("map", { scrollWheelZoom: false }).setView([20, 0], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 18
  }).addTo(map);

  const pulseIcon = L.divIcon({
    className: "",
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#F5A623;border:3px solid #12181F;box-shadow:0 0 0 6px rgba(245,166,35,0.25);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
  marker = L.marker([20, 0], { icon: pulseIcon }).addTo(map);
}

function renderTimeline(history = []) {
  const ul = document.getElementById("timeline");
  ul.innerHTML = "";
  const sorted = [...history].sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
  sorted.forEach((h, i) => {
    const li = document.createElement("li");
    if (i === 0) li.classList.add("active");
    li.innerHTML = `
      <div class="t-status">${h.status}</div>
      <div class="t-meta">${h.location || ""}${h.location ? " · " : ""}${formatDate(h.timestamp)}</div>
      ${h.note ? `<div class="muted" style="font-size:0.85rem; margin-top:4px;">${h.note}</div>` : ""}
    `;
    ul.appendChild(li);
  });
}

function renderShipment(data) {
  lastShipmentData = data;
  emptyState.classList.add("hidden");
  notFound.classList.add("hidden");
  result.classList.remove("hidden");

  document.getElementById("resTrackNo").textContent = data.trackingNumber;
  document.getElementById("resStatus").textContent = data.status;
  document.getElementById("resOrigin").textContent = data.origin || "—";
  document.getElementById("resDestination").textContent = data.destination || "—";
  document.getElementById("resEta").textContent = data.eta || "—";

  const pill = document.getElementById("resPill");
  pill.className = statusPillClass(data.status);
  pill.innerHTML = `<span class="blip"></span> ${data.status}`;

  renderTimeline(data.history);

  if (!map) initMap();
  updateMapMarker();
}

// Prefers a driver's genuine live GPS ping (liveLocation collection) over
// the admin-entered currentLocation, whichever is present.
function updateMapMarker() {
  if (!map || !lastShipmentData) return;

  const loc = liveLocation || lastShipmentData.currentLocation;
  const isLive = !!liveLocation;

  if (loc && typeof loc.lat === "number") {
    const { lat, lng, label } = loc;
    marker.setLatLng([lat, lng]);
    marker.bindPopup(`<strong>${label || "Current location"}</strong><br>${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    map.setView([lat, lng], isLive ? 12 : 6);
    const updatedAt = liveLocation ? liveLocation.updatedAt : lastShipmentData.locationUpdatedAt;
    document.getElementById("mapCaption").textContent = isLive
      ? `Live from driver's phone — last ping ${formatDate(updatedAt)}.`
      : `Last updated ${formatDate(updatedAt)} — updates live, no refresh needed.`;
    setTimeout(() => map.invalidateSize(), 150);
  } else {
    document.getElementById("mapCaption").textContent = "Live location not shared yet for this shipment.";
  }
}

function trackShipment(id) {
  id = id.trim().toUpperCase();
  if (!id) return;

  if (unsubscribe) unsubscribe();
  if (unsubscribeLive) unsubscribeLive();
  liveLocation = null;
  emptyState.classList.add("hidden");
  notFound.classList.add("hidden");
  result.classList.add("hidden");

  const ref = doc(db, "shipments", id);
  unsubscribe = onSnapshot(ref, (snap) => {
    if (snap.exists()) {
      renderShipment(snap.data());
    } else {
      result.classList.add("hidden");
      notFound.classList.remove("hidden");
    }
  }, (err) => {
    console.error(err);
    notFound.classList.remove("hidden");
  });

  // Genuine real-time GPS pings from a driver's phone, if any are streaming
  const liveRef = doc(db, "liveLocation", id);
  unsubscribeLive = onSnapshot(liveRef, (snap) => {
    liveLocation = snap.exists() ? snap.data() : null;
    updateMapMarker();
  });

  history.replaceState(null, "", `track.html?id=${encodeURIComponent(id)}`);
}

trackForm.addEventListener("submit", (e) => {
  e.preventDefault();
  trackShipment(trackInput.value);
});

// Auto-track if ?id= present in URL
const params = new URLSearchParams(window.location.search);
if (params.get("id")) {
  trackInput.value = params.get("id");
  trackShipment(params.get("id"));
}
