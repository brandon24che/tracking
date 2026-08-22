import { db, auth } from "./firebase-config.js";
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  collection, doc, setDoc, updateDoc, onSnapshot, arrayUnion,
  serverTimestamp, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { generateTrackingNumber, generateDriverCode, formatDate, showToast, copyToClipboard } from "./utils.js";

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const logoutWrap = document.getElementById("logoutWrap");

let allShipments = [];
let unsubShipments = null;

// ---------- AUTH ----------
onAuthStateChanged(auth, (user) => {
  if (user) {
    loginView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    logoutWrap.classList.remove("hidden");
    listenToShipments();
  } else {
    loginView.classList.remove("hidden");
    dashboardView.classList.add("hidden");
    logoutWrap.classList.add("hidden");
    if (unsubShipments) unsubShipments();
  }
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    showToast("Sign-in failed: " + err.message.replace("Firebase: ", ""), "err");
  }
});

document.getElementById("logoutBtn").addEventListener("click", async (e) => {
  e.preventDefault();
  await signOut(auth);
});

// ---------- CREATE SHIPMENT ----------
document.getElementById("createForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const trackingNumber = generateTrackingNumber();
  const driverCode = generateDriverCode();
  const sender = document.getElementById("sender").value.trim();
  const receiver = document.getElementById("receiver").value.trim();
  const origin = document.getElementById("origin").value.trim();
  const destination = document.getElementById("destination").value.trim();
  const eta = document.getElementById("eta").value.trim();

  try {
    await setDoc(doc(db, "shipments", trackingNumber), {
      trackingNumber,
      driverCode,
      sender, receiver, origin, destination, eta,
      status: "Pending Pickup",
      currentLocation: null,
      locationUpdatedAt: null,
      history: [{
        status: "Pending Pickup",
        location: origin,
        note: "Shipment created",
        timestamp: new Date()
      }],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    document.getElementById("newTrackNo").textContent = trackingNumber;
    document.getElementById("newDriverCode").textContent = driverCode;
    document.getElementById("viewTrackLink").href = `track.html?id=${trackingNumber}`;
    document.getElementById("newTrackResult").classList.remove("hidden");
    document.getElementById("createForm").reset();
    showToast("Tracking number generated", "ok");
  } catch (err) {
    console.error(err);
    showToast("Could not create shipment: " + err.message, "err");
  }
});

document.getElementById("copyBtn").addEventListener("click", () => {
  copyToClipboard(document.getElementById("newTrackNo").textContent);
  showToast("Copied to clipboard", "ok");
});
document.getElementById("copyCodeBtn").addEventListener("click", () => {
  copyToClipboard(document.getElementById("newDriverCode").textContent);
  showToast("Copied to clipboard", "ok");
});

// ---------- LIST SHIPMENTS ----------
function listenToShipments() {
  const q = query(collection(db, "shipments"), orderBy("createdAt", "desc"));
  unsubShipments = onSnapshot(q, (snap) => {
    allShipments = snap.docs.map(d => d.data());
    renderTable(allShipments);
  });
}

function renderTable(list) {
  const body = document.getElementById("shipmentTableBody");
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="5" class="muted">No shipments yet — create one on the left.</td></tr>`;
    return;
  }
  body.innerHTML = "";
  list.forEach((s) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="mono">${s.trackingNumber}</td>
      <td>${s.origin || "—"} → ${s.destination || "—"}</td>
      <td>${s.status}</td>
      <td class="mono muted" style="font-size:0.78rem;">${formatDate(s.updatedAt)}</td>
      <td><button class="copy-btn edit-btn" data-id="${s.trackingNumber}">Update</button></td>
    `;
    body.appendChild(tr);
  });

  document.querySelectorAll(".edit-btn").forEach(btn => {
    btn.addEventListener("click", () => openModal(btn.dataset.id));
  });
}

document.getElementById("searchBox").addEventListener("input", (e) => {
  const term = e.target.value.trim().toLowerCase();
  const filtered = allShipments.filter(s =>
    s.trackingNumber.toLowerCase().includes(term) ||
    (s.receiver || "").toLowerCase().includes(term)
  );
  renderTable(filtered);
});

// ---------- UPDATE MODAL ----------
const modal = document.getElementById("updateModal");
let activeId = null;

function openModal(id) {
  activeId = id;
  const s = allShipments.find(x => x.trackingNumber === id);
  document.getElementById("modalTrackNo").textContent = id;
  document.getElementById("statusSelect").value = s?.status || "Pending Pickup";
  document.getElementById("locLat").value = s?.currentLocation?.lat ?? "";
  document.getElementById("locLng").value = s?.currentLocation?.lng ?? "";
  document.getElementById("locLabel").value = s?.currentLocation?.label ?? "";
  document.getElementById("note").value = "";
  modal.classList.remove("hidden");
}
document.getElementById("closeModal").addEventListener("click", () => modal.classList.add("hidden"));
modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("hidden"); });

document.getElementById("updateForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!activeId) return;

  const status = document.getElementById("statusSelect").value;
  const lat = parseFloat(document.getElementById("locLat").value);
  const lng = parseFloat(document.getElementById("locLng").value);
  const label = document.getElementById("locLabel").value.trim();
  const note = document.getElementById("note").value.trim();

  const update = {
    status,
    updatedAt: serverTimestamp(),
    history: arrayUnion({
      status,
      location: label || "",
      note,
      timestamp: new Date()
    })
  };

  if (!isNaN(lat) && !isNaN(lng)) {
    update.currentLocation = { lat, lng, label };
    update.locationUpdatedAt = serverTimestamp();
  }

  try {
    await updateDoc(doc(db, "shipments", activeId), update);
    showToast("Shipment updated", "ok");
    modal.classList.add("hidden");
  } catch (err) {
    console.error(err);
    showToast("Update failed: " + err.message, "err");
  }
});
