'use strict';
const icons = {
    "layout-dashboard": "<rect x='3' y='3' width='7' height='9' rx='1'/><rect x='14' y='3' width='7' height='5' rx='1'/><rect x='14' y='12' width='7' height='9' rx='1'/><rect x='3' y='16' width='7' height='5' rx='1'/>",
    "car-front": "<path d='M5 17h14l-1-7-2-3H8l-2 3-1 7Z'/><path d='M5 17v3m14-3v3M5 13h14M8 17h1m6 0h1'/>",
    "bike": "<circle cx='5.5' cy='17.5' r='3.5'/><circle cx='18.5' cy='17.5' r='3.5'/><path d='m5.5 17.5 5-9 4 9h4m-8-9h4m-4 0-3-3m8 12 3-9h3'/>",
    "wrench": "<path d='M21 7a6 6 0 0 1-8 5L5 20a2 2 0 0 1-3-3l8-8a6 6 0 0 1 7-8l-4 4 3 3 5-4Z'/>",
    "triangle-alert": "<path d='m12 3 10 18H2L12 3Z'/><path d='M12 9v5m0 3h.01'/>",
    "file-text": "<path d='M6 2h8l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z'/><path d='M14 2v6h5M8 13h8M8 17h8'/>",
    "wallet": "<rect x='2' y='5' width='20' height='16' rx='2'/><path d='M2 9h20m-5 5h2'/>",
    "cloud-upload": "<path d='M6 18a5 5 0 0 1-1-10 7 7 0 0 1 14 1 4.5 4.5 0 0 1-1 9'/><path d='M12 21V11m-4 4 4-4 4 4'/>",
    "download": "<path d='M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4'/>",
    "settings": "<circle cx='12' cy='12' r='3'/><path d='M10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1 2-1Z'/>",
    "menu": "<path d='M4 6h16M4 12h16M4 18h16'/>",
    "x": "<path d='M5 5l14 14M19 5 5 19'/>",
    "plus": "<path d='M12 5v14M5 12h14'/>",
    "gauge": "<path d='M4 18a9 9 0 1 1 16 0H4Z'/><path d='m12 15 4-6'/><circle cx='12' cy='15' r='1'/>",
    "calendar": "<rect x='3' y='5' width='18' height='16' rx='2'/><path d='M7 3v4m10-4v4M3 10h18'/>",
    "check": "<path d='m4 12 5 5L20 6'/>",
    "trash": "<path d='M3 6h18M8 6V4h8v2m3 0-1 15H6L5 6m5 4v7m4-7v7'/>",
    "edit": "<path d='m4 20 5-1 11-11-4-4L5 15l-1 5Zm10-14 4 4'/>",
    "arrow-right": "<path d='M5 12h14m-6-6 6 6-6 6'/>",
    "upload": "<path d='M12 17V3m-5 5 5-5 5 5M4 17v4h16v-4'/>",
    "shield": "<path d='m12 2 9 4v6c0 6-4 9-9 10-5-1-9-4-9-10V6l9-4Z'/><path d='m8 12 3 3 5-5'/>",
    "image": "<rect x='3' y='3' width='18' height='18' rx='2'/><circle cx='8' cy='8' r='2'/><path d='m3 17 5-5 4 4 3-3 6 6'/>",
    "info": "<circle cx='12' cy='12' r='10'/><path d='M12 11v6m0-10h.01'/>"
};
const I = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.info}</svg>`;
const $ = s => document.querySelector(s);
const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));
const fmt = n => new Intl.NumberFormat('fr-FR', {maximumFractionDigits: 2}).format(Number(n) || 0);
const euro = n => fmt(n) + ' €';
const dateFmt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR') : 'Sans date';
const uid = () => crypto.randomUUID?.() || String(Date.now() + Math.random());
const DB = 'motory-v1';
let db, vehicles = [], records = [], page = 'dashboard', selectedVehicle = null;

async function openDB() {
    return new Promise((resolve, reject) => {
        let req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => {
            let d = req.result;
            d.createObjectStore('vehicles', {keyPath: 'id'});
            d.createObjectStore('records', {keyPath: 'id'});
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

function transact(store, mode, fn) {
    return new Promise((resolve, reject) => {
        let t = db.transaction(store, mode), r = fn(t.objectStore(store));
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
    });
}

const all = s => transact(s, 'readonly', o => o.getAll());
const put = (s, x) => transact(s, 'readwrite', o => o.put(x));
const del = (s, id) => transact(s, 'readwrite', o => o.delete(id));

async function reload() {
    vehicles = await all('vehicles');
    records = await all('records');
    render();
}

const vehicleName = v => v ? `${v.make} ${v.model}` : 'Véhicule supprimé';
const findVehicle = id => vehicles.find(v => v.id === id);
const total = () => records.filter(r => r.type === 'expense' || (r.type === 'maintenance' && r.amount)).reduce((n, r) => n + (Number(r.amount) || 0), 0);
const tasks = () => records.filter(r => r.type === 'repair' && !r.done);
const activeRecords = () => records.filter(r => r.type === 'maintenance');
const docs = () => records.filter(r => r.type === 'document');

function vehicleVisual(v) {
    return `<div class="vehicle-visual"><span class="vehicle-type">${v.kind === 'moto' ? 'MOTO' : 'AUTO'}</span>${v.image ? `<img src="${v.image}" alt="Photo de ${escapeHtml(vehicleName(v))}">` : I(v.kind === 'moto' ? 'bike' : 'car-front')}</div>`;
}

function vehicleCard(v) {
    return `<article class="vehicle-card">${vehicleVisual(v)}<div class="vehicle-info"><h3>${escapeHtml(vehicleName(v))}</h3><div class="vehicle-meta">${escapeHtml([v.trim, v.year].filter(Boolean).join(' · ')) || 'Fiche véhicule'}</div><div class="vehicle-km">${I('gauge')} ${fmt(v.mileage)} km</div><div class="meter"><span></span></div><div class="vehicle-footer"><span>${I('check')} Carnet d'entretien</span><button class="tiny-btn" data-action="detail" data-id="${v.id}" aria-label="Ouvrir la fiche">${I('arrow-right')}</button></div></div></article>`;
}

function emptyGarage() {
    return `<div class="empty-card"><div class="empty-icon">${I('car-front')}</div><h3>Ton garage attend son premier véhicule.</h3><p>Une voiture, une moto, ou les deux : commence par créer une fiche. Rien n'est publié sur GitHub.</p><button class="btn" data-action="add-vehicle">${I('plus')} Ajouter mon premier véhicule</button></div>`;
}

function stats() {
    return `<section class="stats"><div class="stat-card"><div class="stat-icon">${I('car-front')}</div><div><div class="stat-number">${vehicles.length}</div><div class="stat-label">Véhicules</div></div></div><div class="stat-card"><div class="stat-icon">${I('wrench')}</div><div><div class="stat-number">${activeRecords().length}</div><div class="stat-label">Entretiens</div></div></div><div class="stat-card warn"><div class="stat-icon">${I('triangle-alert')}</div><div><div class="stat-number">${tasks().length}</div><div class="stat-label">À prévoir</div></div></div><div class="stat-card"><div class="stat-icon">${I('wallet')}</div><div><div class="stat-number">${euro(total())}</div><div class="stat-label">Dépenses enregistrées</div></div></div></section>`;
}

function expensePanel() {
    let amounts = Array.from({length: 8}, (_, i) => {
        let d = new Date();
        d.setMonth(d.getMonth() - (7 - i));
        return records.filter(r => r.date && r.date.slice(0, 7) === d.toISOString().slice(0, 7) && (r.type === 'expense' || r.type === 'maintenance')).reduce((n, r) => n + Number(r.amount || 0), 0)
    });
    let max = Math.max(1, ...amounts);
    return `<section class="panel"><div class="panel-title">${I('wallet')}<h2>Mes dépenses</h2></div><div class="big-money">${euro(total())}</div><div class="subtle">Total des dépenses enregistrées</div><div class="chart-bars">${amounts.map(a => `<span title="${euro(a)}" style="height:${Math.max(3, a / max * 100)}%"></span>`).join('')}</div></section>`;
}

function categoryPanel() {
    let categories = {Entretien: 0, Réparations: 0, Autres: 0};
    records.forEach(r => {
        if (r.type === 'maintenance') categories.Entretien += Number(r.amount || 0);
        if (r.type === 'expense') categories[r.category === 'Réparation' ? 'Réparations' : 'Autres'] += Number(r.amount || 0)
    });
    let t = Object.values(categories).reduce((a, b) => a + b, 0);
    let p1 = t ? categories.Entretien / t * 100 : 0, p2 = t ? categories.Réparations / t * 100 : 0;
    return `<section class="panel"><div class="panel-title">${I('gauge')}<h2>Répartition des dépenses</h2></div><div class="donut-wrap"><div class="donut" style="background:conic-gradient(#168ef2 0 ${p1}%,#32bbef ${p1}% ${p1 + p2}%,#344d65 ${p1 + p2}% 100%)"><strong>${t ? Math.round(p1) + ' %' : '0 €'}</strong></div><div class="legend"><span>Entretien : ${euro(categories.Entretien)}</span><span>Réparations : ${euro(categories.Réparations)}</span><span>Autres : ${euro(categories.Autres)}</span></div></div></section>`;
}

function upcomingPanel() {
    let list = tasks().slice(0, 4);
    return `<section class="panel"><div class="panel-title">${I('calendar')}<h2>À ne pas oublier</h2></div>${list.length ? `<div class="deadline-list">${list.map(r => `<div class="deadline"><div class="left">${I('wrench')}<div><strong>${escapeHtml(r.title)}</strong><small>${escapeHtml(vehicleName(findVehicle(r.vehicleId)))}</small></div></div><span class="tag ${r.date && r.date < new Date().toISOString().slice(0, 10) ? 'danger' : 'warn'}">${r.date ? dateFmt(r.date) : 'À prévoir'}</span></div>`).join('')}</div>` : `<div class="muted-center">Aucune réparation en attente.<br>Le calme avant le prochain contrôle technique ?</div>`}</section>`;
}

function dashboard() {
    return `${stats()}<section class="panel"><div class="section-head"><div><h2>Mon garage</h2><p>${vehicles.length ? 'Tous tes véhicules au même endroit.' : 'Ton espace privé, prêt à prendre la route.'}</p></div><button class="btn" data-action="add-vehicle">${I('plus')} Ajouter un véhicule</button></div>${vehicles.length ? `<div class="garage-grid">${vehicles.slice(0, 6).map(vehicleCard).join('')}</div>` : emptyGarage()}</section><div class="dashboard-lower">${expensePanel()}${categoryPanel()}${upcomingPanel()}</div>`;
}

function garage() {
    return `<div class="page-heading"><div><h2>Mon garage</h2><p>Voitures et motos, chacune avec son historique.</p></div><button class="btn" data-action="add-vehicle">${I('plus')} Ajouter</button></div>${vehicles.length ? `<div class="garage-grid">${vehicles.map(vehicleCard).join('')}</div>` : emptyGarage()}`;
}

function detail() {
    let v = findVehicle(selectedVehicle);
    if (!v) {
        page = 'garage';
        return garage()
    }
    let related = records.filter(r => r.vehicleId === v.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return `<div class="page-heading"><div><h2>Fiche véhicule</h2><p>Historique et informations.</p></div><button class="btn secondary" data-action="back-garage">Retour au garage</button></div><section class="panel"><div class="detail-head">${vehicleVisual(v)}<div><h2>${escapeHtml(vehicleName(v))}</h2><p>${escapeHtml([v.trim, v.year].filter(Boolean).join(' · '))}</p><div class="vehicle-km">${I('gauge')} ${fmt(v.mileage)} km</div></div></div>${v.notes ? `<p class="subtle">${escapeHtml(v.notes)}</p>` : ''}<div class="detail-actions"><button class="btn" data-action="add-record" data-type="maintenance" data-vehicle="${v.id}">${I('plus')} Entretien</button><button class="btn secondary" data-action="add-record" data-type="repair" data-vehicle="${v.id}">${I('wrench')} Réparation</button><button class="btn secondary" data-action="edit-vehicle" data-id="${v.id}">${I('edit')} Modifier</button><button class="btn danger" data-action="delete-vehicle" data-id="${v.id}">${I('trash')} Supprimer</button></div></section><section class="panel"><div class="section-head"><h2>Historique</h2></div>${recordList(related)}</section>`;
}

const labels = {maintenance: 'Entretiens', repair: 'Réparations', expense: 'Dépenses', document: 'Documents'};
const symbols = {maintenance: 'wrench', repair: 'triangle-alert', expense: 'wallet', document: 'file-text'};

function recordList(items) {
    if (!items.length) return `<div class="muted-center">Aucune donnée pour le moment. Utilise le bouton « Ajouter » pour commencer.</div>`;
    return `<div class="record-list">${items.map(r => `<div class="record"><div class="left">${I(symbols[r.type])}<div><strong>${escapeHtml(r.title)} ${r.done ? '✓' : ''}</strong><small>${escapeHtml(vehicleName(findVehicle(r.vehicleId)))} · ${dateFmt(r.date)}${r.mileage ? ' · ' + fmt(r.mileage) + ' km' : ''}${r.notes ? ' · ' + escapeHtml(r.notes) : ''}</small></div></div><div class="right">${r.amount ? `<strong>${euro(r.amount)}</strong>` : ''}<div class="record-actions">${r.type === 'document' && r.file ? `<button class="tiny-btn" data-action="view-document" data-id="${r.id}" title="Ouvrir le document">${I('download')}</button>` : ''}${r.type === 'repair' ? `<button class="tiny-btn" data-action="toggle-repair" data-id="${r.id}" title="Marquer terminé / à faire">${I('check')}</button>` : ''}<button class="tiny-btn" data-action="edit-record" data-id="${r.id}" title="Modifier">${I('edit')}</button><button class="tiny-btn" data-action="delete-record" data-id="${r.id}" title="Supprimer">${I('trash')}</button></div></div></div>`).join('')}</div>`;
}

function recordsPage(type) {
    let filtered = records.filter(r => r.type === type).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return `<div class="page-heading"><div><h2>${labels[type]}</h2><p>${type === 'repair' ? 'Travaux à prévoir et réparations terminées.' : type === 'document' ? 'Factures, contrôles techniques et pièces justificatives.' : 'Historique détaillé de tes véhicules.'}</p></div><button class="btn" data-action="add-record" data-type="${type}" ${vehicles.length ? '' : 'disabled'}>${I('plus')} Ajouter</button></div>${!vehicles.length ? `<div class="notice">Commence par ajouter un véhicule dans « Mon garage » pour enregistrer ses données.</div>` : ''}<section class="panel">${recordList(filtered)}</section>`;
}

function backupPage() {
    return `<div class="page-heading"><div><h2>Mes sauvegardes</h2><p>Garde le contrôle total de tes informations.</p></div></div><div class="backup-grid"><div class="backup-card">${I('download')}<h3>Exporter mon garage</h3><p>Télécharge un fichier JSON contenant tes véhicules, entretiens, réparations, dépenses et documents ajoutés.</p><button class="btn" data-action="export">${I('download')} Télécharger le JSON</button></div><div class="backup-card">${I('upload')}<h3>Restaurer une sauvegarde</h3><p>Importe un fichier Motory précédemment exporté. Les données présentes seront remplacées après confirmation.</p><button class="btn secondary" data-action="import">${I('upload')} Importer un JSON</button></div></div><div class="notice" style="margin-top:20px">${I('shield')} <strong>Confidentialité :</strong> les informations restent dans le navigateur de cet appareil (IndexedDB). Elles ne sont pas envoyées à GitHub. Les sauvegardes JSON ne sont pas chiffrées : conserve-les en lieu sûr. Les données peuvent disparaître si tu effaces les données du site. Fais des exports réguliers.</div>`;
}

function render() {
    document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = I(el.dataset.icon));
    let title = {
        dashboard: 'Tableau de bord',
        garage: 'Mon garage',
        detail: 'Fiche véhicule',
        maintenance: 'Entretiens',
        repairs: 'Réparations',
        documents: 'Documents',
        expenses: 'Dépenses',
        backup: 'Sauvegarde'
    };
    $('#pageTitle').textContent = title[page] || 'Motory';
    $('#pageSubtitle').textContent = page === 'dashboard' ? 'Votre garage, sous contrôle.' : 'Votre carnet d’entretien privé.';
    document.querySelectorAll('.nav-link').forEach(b => b.classList.toggle('active', b.dataset.page === (page === 'detail' ? 'garage' : page)));
    $('#content').innerHTML = page === 'dashboard' ? dashboard() : page === 'garage' ? garage() : page === 'detail' ? detail() : page === 'backup' ? backupPage() : recordsPage({
        maintenance: 'maintenance',
        repairs: 'repair',
        expenses: 'expense',
        documents: 'document'
    }[page]);
}

function toast(msg) {
    let t = $('#toast');
    t.textContent = msg;
    t.classList.add('visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('visible'), 3500)
}

function openModal(title, body) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = body;
    $('#modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden'
}

function closeModal() {
    $('#modal').classList.add('hidden');
    document.body.style.overflow = ''
}

function vehicleForm(v = {}) {
    openModal(v.id ? 'Modifier le véhicule' : 'Ajouter un véhicule', `<form id="vehicleForm"><div class="form-grid"><div class="field"><label>Type de véhicule *</label><select name="kind" required><option value="auto" ${v.kind === 'auto' ? 'selected' : ''}>Voiture</option><option value="moto" ${v.kind === 'moto' ? 'selected' : ''}>Moto</option></select></div><div class="field"><label>Année</label><input type="number" name="year" min="1900" max="2100" placeholder="2011" value="${escapeHtml(v.year || '')}"></div><div class="field"><label>Marque *</label><input name="make" maxlength="60" required placeholder="Ex. Honda" value="${escapeHtml(v.make || '')}"></div><div class="field"><label>Modèle *</label><input name="model" maxlength="80" required placeholder="Ex. CB1000R" value="${escapeHtml(v.model || '')}"></div><div class="field full"><label>Motorisation / finition</label><input name="trim" maxlength="100" placeholder="Ex. 1.4 HDi, Xtrem…" value="${escapeHtml(v.trim || '')}"></div><div class="field"><label>Kilométrage actuel *</label><input type="number" name="mileage" required min="0" step="1" value="${escapeHtml(v.mileage ?? 0)}"></div><div class="field"><label>Photo du véhicule (facultative)</label><input name="image" type="file" accept="image/png,image/jpeg,image/webp"><small class="hint">Image compressée automatiquement, stockée localement.</small></div><div class="field full"><label>Notes personnelles</label><textarea name="notes" placeholder="Informations utiles…">${escapeHtml(v.notes || '')}</textarea></div></div><div class="form-actions"><button type="button" class="btn secondary" data-action="close">Annuler</button><button class="btn" type="submit">${I('check')} Enregistrer</button></div></form>`);
    $('#vehicleForm').onsubmit = async e => {
        e.preventDefault();
        let f = e.currentTarget, d = new FormData(f);
        let image = v.image || '';
        let file = f.elements.image.files[0];
        if (file) {
            try {
                image = await compressImage(file)
            } catch (err) {
                toast('Impossible de lire cette image.');
                return
            }
        }
        let x = {
            id: v.id || uid(),
            kind: d.get('kind'),
            make: d.get('make').trim(),
            model: d.get('model').trim(),
            year: d.get('year') ? Number(d.get('year')) : null,
            trim: d.get('trim').trim(),
            mileage: Number(d.get('mileage')),
            notes: d.get('notes').trim(),
            image
        };
        try {
            await put('vehicles', x);
            closeModal();
            await reload();
            toast('Véhicule enregistré !')
        } catch (err) {
            toast('Stockage plein ou indisponible.')
        }
    }
}

function compressImage(file) {
    return new Promise((resolve, reject) => {
        if (file.size > 15 * 1024 * 1024) return reject(new Error('Image trop grande'));
        let img = new Image(), url = URL.createObjectURL(file);
        img.onload = () => {
            let s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
            c.width = Math.round(img.width * s);
            c.height = Math.round(img.height * s);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            URL.revokeObjectURL(url);
            resolve(c.toDataURL('image/jpeg', .76))
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('Invalid image'))
        };
        img.src = url
    })
}

function recordForm(type, r = {}, defaultVehicle = '') {
    if (!vehicles.length) {
        toast('Ajoute d’abord un véhicule.');
        return
    }
    let title = {
        maintenance: 'Nouvel entretien',
        repair: 'Réparation à prévoir',
        expense: 'Ajouter une dépense',
        document: 'Ajouter un document'
    }[type];
    openModal(r.id ? 'Modifier la fiche' : title, `<form id="recordForm"><div class="form-grid"><div class="field full"><label>Véhicule *</label><select name="vehicleId" required>${vehicles.map(v => `<option value="${v.id}" ${v.id === (r.vehicleId || defaultVehicle) ? 'selected' : ''}>${escapeHtml(vehicleName(v))}</option>`).join('')}</select></div><div class="field full"><label>${type === 'document' ? 'Nom du document' : 'Intitulé'} *</label><input name="title" required maxlength="120" placeholder="${type === 'maintenance' ? 'Ex. Vidange moteur' : type === 'repair' ? 'Ex. Amortisseurs avant' : type === 'expense' ? 'Ex. Pneus neufs' : 'Ex. Facture du garage'}" value="${escapeHtml(r.title || '')}"></div><div class="field"><label>Date</label><input type="date" name="date" value="${escapeHtml(r.date || new Date().toISOString().slice(0, 10))}"></div>${type !== 'document' ? `<div class="field"><label>Kilométrage</label><input name="mileage" type="number" min="0" step="1" value="${escapeHtml(r.mileage ?? '')}"></div>` : ''}${type === 'maintenance' || type === 'expense' ? `<div class="field"><label>Montant (€)</label><input name="amount" type="number" min="0" step="0.01" value="${escapeHtml(r.amount ?? '')}"></div>` : ''}${type === 'expense' ? `<div class="field"><label>Catégorie</label><select name="category"><option ${r.category === 'Autres' ? 'selected' : ''}>Autres</option><option ${r.category === 'Réparation' ? 'selected' : ''}>Réparation</option><option ${r.category === 'Carburant' ? 'selected' : ''}>Carburant</option><option ${r.category === 'Assurance' ? 'selected' : ''}>Assurance</option><option ${r.category === 'Pièces' ? 'selected' : ''}>Pièces</option></select></div>` : ''}${type === 'repair' ? `<div class="field"><label>État</label><select name="done"><option value="no" ${!r.done ? 'selected' : ''}>À faire</option><option value="yes" ${r.done ? 'selected' : ''}>Terminé</option></select></div>` : ''}${type === 'document' ? `<div class="field full"><label>Fichier PDF ou image ${r.file ? '(laisser vide pour conserver)' : ''}</label><input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp"><small class="hint">Maximum 5 Mo par document, inclus dans le JSON exporté.</small></div>` : ''}<div class="field full"><label>Notes</label><textarea name="notes" placeholder="Informations complémentaires…">${escapeHtml(r.notes || '')}</textarea></div></div><div class="form-actions"><button type="button" class="btn secondary" data-action="close">Annuler</button><button class="btn" type="submit">${I('check')} Enregistrer</button></div></form>`);
    $('#recordForm').onsubmit = async e => {
        e.preventDefault();
        let f = e.currentTarget, d = new FormData(f), file = r.file || null;
        let uploaded = f.elements.file?.files?.[0];
        if (uploaded) {
            if (uploaded.size > 5 * 1024 * 1024) {
                toast('Document limité à 5 Mo.');
                return
            }
            file = await fileToData(uploaded)
        }
        let obj = {
            id: r.id || uid(),
            type,
            vehicleId: d.get('vehicleId'),
            title: d.get('title').trim(),
            date: d.get('date'),
            mileage: d.get('mileage') ? Number(d.get('mileage')) : null,
            amount: d.get('amount') ? Number(d.get('amount')) : 0,
            category: d.get('category') || '',
            done: d.get('done') === 'yes',
            notes: d.get('notes').trim(),
            file
        };
        try {
            await put('records', obj);
            closeModal();
            await reload();
            toast('Fiche enregistrée !')
        } catch (err) {
            toast('Impossible de sauvegarder : espace insuffisant.')
        }
    }
}

function fileToData(file) {
    return new Promise((res, rej) => {
        let reader = new FileReader();
        reader.onload = () => res({
            name: file.name,
            mime: file.type || 'application/octet-stream',
            data: reader.result
        });
        reader.onerror = rej;
        reader.readAsDataURL(file)
    })
}

async function exportJSON() {
    try {
        let data = {app: 'Motory', version: 1, exportedAt: new Date().toISOString(), vehicles, records};
        let blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}),
            url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url;
        a.download = `motory-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        toast('Sauvegarde JSON téléchargée.')
    } catch (e) {
        toast('Échec de l’export.')
    }
}

async function importJSON(file) {
    if (!file) return;
    try {
        if (file.size > 60 * 1024 * 1024) throw Error('Fichier trop volumineux');
        let data = JSON.parse(await file.text());
        if (data.app !== 'Motory' || data.version !== 1 || !Array.isArray(data.vehicles) || !Array.isArray(data.records)) throw Error('Ce fichier n’est pas une sauvegarde Motory compatible');
        if (data.vehicles.length > 5000 || data.records.length > 100000) throw Error('Sauvegarde trop volumineuse');
        for (let v of data.vehicles) {
            if (!v || typeof v.id !== 'string' || typeof v.make !== 'string' || typeof v.model !== 'string' || !['auto', 'moto'].includes(v.kind)) throw Error('Véhicule invalide')
        }
        for (let r of data.records) {
            if (!r || typeof r.id !== 'string' || !['maintenance', 'repair', 'expense', 'document'].includes(r.type) || typeof r.vehicleId !== 'string' || typeof r.title !== 'string') throw Error('Fiche invalide')
        }
        if (!confirm(`Importer ${data.vehicles.length} véhicule(s) et ${data.records.length} fiche(s) ? Cela remplacera toutes les données actuellement enregistrées sur cet appareil. Pense à exporter une sauvegarde avant.`)) return;
        await new Promise((resolve, reject) => {
            let tx = db.transaction(['vehicles', 'records'], 'readwrite');
            tx.objectStore('vehicles').clear();
            tx.objectStore('records').clear();
            data.vehicles.forEach(v => tx.objectStore('vehicles').put(v));
            data.records.forEach(r => tx.objectStore('records').put(r));
            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error)
        });
        page = 'dashboard';
        await reload();
        toast('Sauvegarde restaurée !')
    } catch (e) {
        toast('Import impossible : ' + e.message)
    } finally {
        $('#importInput').value = ''
    }
}

async function action(btn) {
    let a = btn.dataset.action, id = btn.dataset.id;
    switch (a) {
        case'add-vehicle':
            vehicleForm();
            break;
        case'edit-vehicle':
            vehicleForm(findVehicle(id));
            break;
        case'delete-vehicle':
            if (confirm('Supprimer ce véhicule ET toutes ses fiches ? Cette action est irréversible.')) {
                await del('vehicles', id);
                for (let r of records.filter(r => r.vehicleId === id)) await del('records', r.id);
                page = 'garage';
                await reload();
                toast('Véhicule supprimé.')
            }
            break;
        case'detail':
            selectedVehicle = id;
            page = 'detail';
            render();
            window.scrollTo(0, 0);
            break;
        case'back-garage':
            page = 'garage';
            render();
            break;
        case'add-record':
            recordForm(btn.dataset.type, {}, btn.dataset.vehicle);
            break;
        case'edit-record': {
            let r = records.find(x => x.id === id);
            if (r) recordForm(r.type, r);
            break
        }
        case'delete-record':
            if (confirm('Supprimer cette fiche ?')) {
                await del('records', id);
                await reload();
                toast('Fiche supprimée.')
            }
            break;
        case'toggle-repair': {
            let r = records.find(x => x.id === id);
            if (r) {
                await put('records', {...r, done: !r.done});
                await reload()
            }
            ;
            break
        }
        case'view-document': {
            let r = records.find(x => x.id === id);
            if (r?.file?.data) {
                let a = document.createElement('a');
                a.href = r.file.data;
                a.download = r.file.name || 'document';
                a.click()
            }
            break
        }
        case'export':
            await exportJSON();
            break;
        case'import':
            $('#importInput').click();
            break;
        case'close':
            closeModal();
            break;
    }
}

async function start() {
    try {
        db = await openDB();
        vehicles = await all('vehicles');
        records = await all('records')
    } catch (e) {
        $('#content').innerHTML = '<div class="notice">Le stockage IndexedDB est indisponible. Ouvre Motory depuis un serveur local ou GitHub Pages, dans un navigateur autorisant le stockage.</div>';
        return
    }
    render();
    document.addEventListener('click', async e => {
        let nav = e.target.closest('.nav-link');
        if (nav) {
            page = nav.dataset.page;
            render();
            $('.sidebar').classList.remove('open');
            window.scrollTo(0, 0);
            return
        }
        let btn = e.target.closest('[data-action]');
        if (btn) {
            await action(btn);
            return
        }
    });
    $('#menuToggle').onclick = () => $('.sidebar').classList.toggle('open');
    $('#closeModal').onclick = closeModal;
    $('#modal').onclick = e => {
        if (e.target === $('#modal')) closeModal()
    };
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeModal()
    });
    $('#quickBackup').onclick = exportJSON;
    $('#openSettings').onclick = () => openModal('À propos de Motory', `<div class="notice">${I('shield')} Motory fonctionne sans compte et sans serveur. Tes données sont stockées uniquement dans le navigateur utilisé. Fais des sauvegardes JSON régulièrement, surtout avant de vider les données du navigateur ou de changer d'appareil.</div><div class="form-actions"><button class="btn" data-action="close">Compris</button></div>`);
    $('#importInput').onchange = e => importJSON(e.target.files[0]);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {
    });
}

start();
