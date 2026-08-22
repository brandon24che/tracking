import { db } from "./firebase-config.js";
import {
  doc, getDoc, setDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const setupCard = document.getElementById("setupCard");
const activeCard = document.getElementById("activeCard");
const setupError = document.getElementById("setupError");

let watchId = null;
let trackingNumber = null;
let driverCode = null;

document.getElementById("setupForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  setupError.classList.add("hidden");

  trackingNumber = document.getElementById("trkId").value.trim().toUpperCase();
  driverCode = document.getElementById("code").value.trim().toUpperCase();

  if (!navigator.geolocation) {
    return showError("This browser doesn't support location sharing.");
  }

  try {
    const snap = await getDoc(doc(db, "shipments", trackingNumber));
    if (!snap.exists()) return showError("No shipment found with that tracking number.");
    if (snap.data().driverCode !== driverCode) return showError("Driver code doesn't match this shipment.");
  } catch (err) {
    return showError("Couldn't verify shipment: " + err.message);
  }

  navigator.geolocation.getCurrentPosition(
    () => startSharing(),
    () => showError("Location permission denied. Please allow location access and try again."),
    { enableHighAccuracy: true }
  );
});

function showError(msg) {
  setupError.textContent = msg;
  setupError.classList.remove("hidden");
}

function startSharing() {
  setupCard.classList.add("hidden");
  activeCard.classList.remove("hidden");
  document.getElementById("activeTrkId").textContent = trackingNumber;

  watchId = navigator.geolocation.watchPosition(
    async (pos) => {
      const { latitude, longitude, accuracy } = pos.coords;
      document.getElementById("lastPing").textContent = new Date().toLocaleTimeString();
      document.getElementById("accuracy").textContent = `± ${Math.round(accuracy)} m`;

      try {
        await setDoc(doc(db, "liveLocation", trackingNumber), {
          lat: latitude,
          lng: longitude,
          driverCode,
          label: "Live driver location",
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.error("Failed to push location:", err);
      }
    },
    (err) => console.error("Geolocation error:", err),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
  );
}

document.getElementById("stopBtn").addEventListener("click", () => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  activeCard.classList.add("hidden");
  setupCard.classList.remove("hidden");
  document.getElementById("setupForm").reset();
});
