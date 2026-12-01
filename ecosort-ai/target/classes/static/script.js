// EcoSort AI front end. Talks to the Spring Boot API: /api/guides, /api/guide, /api/classify, /api/centres
const $ = id => document.getElementById(id);
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ICONS = {phone:'📱',battery:'🔋',laptop:'💻',charger:'🔌',keyboard:'⌨️',mouse:'🖱️',headphones:'🎧',circuit_board:'🔧',tv:'📺'};
const icon = id => ICONS[id] || '♻️';
let guides = [];

// ---- Mobile menu ----
$('menuBtn').onclick = () => $('links').classList.toggle('open');
document.querySelectorAll('#links a').forEach(a => a.onclick = () => $('links').classList.remove('open'));

// ---- Result card used by image and voice results ----
function guideHtml(g) {
  return `<div class="result"><span class="icon">${icon(g.id)}</span><h3>${esc(g.name)}</h3>
    <span class="tag">${esc(g.category)}</span>
    <span class="tag ${g.specialDisposal ? 'warn' : ''}">${g.specialDisposal ? 'Special disposal required' : 'No special disposal'}</span>
    <dl><dt>About this item</dt><dd>${esc(g.impact)}</dd>
    <dt>Safe handling</dt><dd>${esc(g.handling)}</dd>
    <dt>Recycling instructions</dt><dd>${esc(g.procedure)}</dd></dl>
    <p class="note">Next: <a href="#centres">find a collection centre</a>.</p></div>`;
}
const showGuide = (g, el) => el.innerHTML = guideHtml(g);

// ---- Load guide data: chips, guide cards ----
async function loadGuides() {
  try { guides = await (await fetch('/api/guides')).json(); }
  catch { $('guideGrid').innerHTML = '<p class="note">Could not reach the server. Is the Spring Boot app running?</p>'; return; }
  $('chips').innerHTML = guides.map(g => `<button class="chip" data-id="${g.id}">${icon(g.id)} ${esc(g.name)}</button>`).join('');
  $('chips').onclick = e => {
    const id = e.target.closest('.chip')?.dataset.id;
    const g = guides.find(x => x.id === id);
    if (g) showGuide(g, $('imgResult'));
  };
  $('guideGrid').innerHTML = guides.map(g => `<article class="card gcard"><span class="icon">${icon(g.id)}</span>
    <h3>${esc(g.name)}</h3><p class="note">${esc(g.category)}. ${esc(g.impact.split('. ')[0])}.</p>
    <p><strong>Handling:</strong> ${esc(g.handling)}</p><p><strong>Disposal:</strong> ${esc(g.procedure)}</p></article>`).join('');
}

// ---- Image: choose, drag and drop, camera, identify ----
let currentFile = null;
function setFile(file) {
  if (!file || !file.type.startsWith('image/')) { $('imgStatus').textContent = 'Please choose an image file.'; return; }
  currentFile = file;
  $('preview').src = URL.createObjectURL(file);
  $('preview').hidden = false;
  $('dropText').textContent = file.name;
  $('identifyBtn').disabled = false;
  $('imgStatus').textContent = 'Image ready. Click Identify.';
}
$('pickBtn').onclick = () => $('fileInput').click();
$('fileInput').onchange = e => setFile(e.target.files[0]);
const drop = $('drop');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => setFile(e.dataTransfer.files[0]));
drop.onclick = () => $('fileInput').click();

let stream = null;
function closeCamera() { stream?.getTracks().forEach(t => t.stop()); stream = null; $('camBox').hidden = true; }
$('camBtn').onclick = async () => {
  if (!navigator.mediaDevices?.getUserMedia) { $('imgStatus').textContent = 'Camera is not available in this browser. Use Upload instead.'; return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    $('video').srcObject = stream; $('camBox').hidden = false;
  } catch { $('imgStatus').textContent = 'Camera access was blocked. Allow it in the browser, or use Upload.'; }
};
$('camClose').onclick = closeCamera;
$('snapBtn').onclick = () => {
  const v = $('video'), c = document.createElement('canvas');
  c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  c.toBlob(b => { setFile(new File([b], 'camera-photo.jpg', { type: 'image/jpeg' })); closeCamera(); }, 'image/jpeg', 0.9);
};

$('identifyBtn').onclick = async () => {
  if (!currentFile) return;
  const form = new FormData(); form.append('image', currentFile);
  $('imgStatus').textContent = 'Reading image…';
  try {
    const res = await fetch('/api/classify', { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) { $('imgStatus').textContent = data.error || 'Upload failed.'; return; }
    if (data.guide) {
      $('imgStatus').textContent = `Demo guess from the file name (image ${data.width}×${data.height}px).`;
      let html = guideHtml(data.guide);
      if (data.confidence != null) html = `<p class="tag">Confidence: ${Math.round(data.confidence * 100)}%</p>` + html; // only if a real model supplies it
      $('imgResult').innerHTML = html;
    } else {
      $('imgStatus').textContent = 'The item could not be guessed from the file name. Pick it below.';
      $('imgResult').innerHTML = '<p class="note">Choose the item to see its guidance:</p><div id="chips2" class="chips">' + $('chips').innerHTML + '</div>';
      $('chips2').onclick = e => { const g = guides.find(x => x.id === e.target.closest('.chip')?.dataset.id); if (g) showGuide(g, $('imgResult')); };
    }
  } catch { $('imgStatus').textContent = 'Could not reach the server. Is the app running?'; }
};

// ---- Voice assistant ----
async function ask() {
  const q = $('queryInput').value.trim();
  if (!q) { $('voiceStatus').textContent = 'Say or type a question first.'; return; }
  const res = await fetch('/api/guide?q=' + encodeURIComponent(q));
  if (res.ok) showGuide(await res.json(), $('voiceResult'));
  else $('voiceResult').innerHTML = '<p class="note">No matching item found. Try naming the item, such as “laptop battery” or “old charger”.</p>';
}
$('askBtn').onclick = ask;
$('queryInput').onkeydown = e => { if (e.key === 'Enter') ask(); };

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!SR) {
  ['micBtn', 'startBtn', 'stopBtn'].forEach(id => $(id).disabled = true);
  $('voiceStatus').textContent = 'Voice input is not supported in this browser. Use Chrome or Edge, or type your question.';
} else {
  const rec = new SR(); rec.lang = 'en-IN';
  const setRec = on => { $('micBtn').classList.toggle('rec', on); $('startBtn').disabled = on; $('stopBtn').disabled = !on; $('voiceStatus').textContent = on ? 'Listening…' : ''; };
  const start = () => { try { rec.start(); } catch {} };
  rec.onstart = () => setRec(true);
  rec.onend = () => setRec(false);
  rec.onerror = e => { $('voiceStatus').textContent = 'Voice error: ' + e.error + '. Check microphone permission or type instead.'; };
  rec.onresult = e => { $('queryInput').value = e.results[0][0].transcript; ask(); };
  $('startBtn').onclick = start;
  $('stopBtn').onclick = () => rec.stop();
  $('micBtn').onclick = () => $('micBtn').classList.contains('rec') ? rec.stop() : start();
}

// ---- Centres ----
async function findCentres() {
  const q = $('locInput').value.trim();
  if (!q) { $('locResult').innerHTML = '<p class="note">Enter a city or PIN code.</p>'; return; }
  const list = await (await fetch('/api/centres?q=' + encodeURIComponent(q))).json();
  $('locResult').innerHTML = list.length
    ? list.map(c => `<div class="centre"><strong>${esc(c.name)}</strong>
        <span class="tag ${c.verified ? '' : 'warn'}">${c.verified ? 'Verified' : 'Unverified sample'}</span>
        <div>${esc(c.address)}, ${esc(c.city)} ${esc(c.pincode)}</div>
        <div class="note">Accepts: ${esc(c.accepts)}</div><div class="note">Source: ${esc(c.source)}</div></div>`).join('')
    : '<p class="note">No verified information is available for this location. Check your state pollution control board or the manufacturer’s take-back page.</p>';
}
$('locBtn').onclick = findCentres;
$('locInput').onkeydown = e => { if (e.key === 'Enter') findCentres(); };

loadGuides();
