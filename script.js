let db;
const libraryList = document.getElementById('library-list');

// Open IndexedDB
const request = indexedDB.open("RedstoneModDB", 1);

request.onupgradeneeded = function(e) {
    db = e.target.result;
    const store = db.createObjectStore("mods", { keyPath: "id", autoIncrement: true });
    store.createIndex("name", "name", { unique: false });
};

request.onsuccess = function(e) {
    db = e.target.result;
    loadModsFromDB();
};

request.onerror = function(e) {
    console.error("IndexedDB error:", e.target.errorCode);
};

// Switch pages
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    document.getElementById(pageId).style.display = 'block';
}

// Load all mods from IndexedDB
function loadModsFromDB() {
    const transaction = db.transaction(["mods"], "readonly");
    const store = transaction.objectStore("mods");
    const request = store.openCursor();

    libraryList.innerHTML = '';

    request.onsuccess = function(e) {
        const cursor = e.target.result;
        if (cursor) {
            addModToLibrary(cursor.value);
            cursor.continue();
        }
    };
}

// Filter mods
function filterMods() {
    const input = document.getElementById('searchMods').value.toLowerCase();
    const items = libraryList.children;
    for (let i = 0; i < items.length; i++) {
        const modName = items[i].dataset.name.toLowerCase();
        items[i].style.display = modName.includes(input) ? '' : 'none';
    }
}

// Handle creating a mod
document.getElementById('createModBtn').addEventListener('click', function() {
    const fileInput = document.getElementById('modFile');
    const modType = document.getElementById('modType').value;
    const name = document.getElementById('modName').value.trim();
    const version = document.getElementById('mcVersion').value;
    const edition = document.getElementById('edition').value;

    if (!modType) return alert("Please select a pack type!");
    if (!fileInput.files[0]) return alert("Select a mod file!");
    if (!name) return alert("Enter a mod name!");

    const file = fileInput.files[0];
    if (file.type !== "application/zip" && !file.name.endsWith(".zip")) {
        return alert("File must be a .zip pack!");
    }

    const reader = new FileReader();
    reader.onload = function(event) {
        const fileData = event.target.result; // ArrayBuffer
        const mod = { name, type: modType, version, edition, fileName: file.name, fileData };

        const transaction = db.transaction(["mods"], "readwrite");
        const store = transaction.objectStore("mods");
        store.add(mod);

        transaction.oncomplete = function() {
            addModToLibrary(mod);
            alert(`Mod added to library: ${mod.name}`);
        };
    };
    reader.readAsArrayBuffer(file);

    // Clear inputs
    document.getElementById('modName').value = '';
    fileInput.value = '';
    document.getElementById('modType').value = '';
});

// Add mod to library visually
function addModToLibrary(mod) {
    const item = document.createElement('div');
    item.classList.add('mod-item');
    item.dataset.name = mod.name.toLowerCase();

    const url = URL.createObjectURL(new Blob([mod.fileData], { type: "application/zip" }));

    item.innerHTML = `
        <span>${mod.name} (${mod.type} - ${mod.version} - ${mod.edition})</span>
        <a href="${url}" download="${mod.fileName}">Install</a>
    `;
    libraryList.appendChild(item);
}
