(function(){
var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var doc = document.documentElement;

/* intro: once per session, skip on click/key, off with reduced motion */
var intro = document.querySelector('.intro');
if (intro) {
  var seen = false;
  try { seen = sessionStorage.getItem('dccIntro') === '1'; } catch(e){}
  if (rm || seen) { intro.remove(); }
  else {
    try { sessionStorage.setItem('dccIntro','1'); } catch(e){}
    var endIntro = function(){ intro.classList.add('done'); setTimeout(function(){ intro.remove(); }, 700); document.removeEventListener('keydown', endIntro); };
    intro.addEventListener('click', endIntro);
    document.addEventListener('keydown', endIntro);
    setTimeout(endIntro, 2100);
  }
}

/* header + progress */
var hdr = document.querySelector('.hdr');
var bar = document.querySelector('.progress i');
function onScroll(){
  var y = window.scrollY || doc.scrollTop;
  if (hdr) hdr.classList.toggle('scrolled', y > 30);
  if (bar) { var h = doc.scrollHeight - window.innerHeight; bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%'; }
  steps();
}
window.addEventListener('scroll', onScroll, {passive:true});

/* mobile menu */
var burger = document.querySelector('.burger');
var menu = document.querySelector('.mmenu');
function setMenu(open){
  if (!menu) return;
  menu.classList.toggle('open', open);
  menu.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) { var f = menu.querySelector('a,button'); if (f) f.focus(); }
}
if (burger) burger.addEventListener('click', function(){ setMenu(!menu.classList.contains('open')); });
if (menu) {
  menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
  var x = menu.querySelector('.mx'); if (x) x.addEventListener('click', function(){ setMenu(false); burger.focus(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
}

/* reveals */
var rvs = document.querySelectorAll('.rv');
if (rm || !('IntersectionObserver' in window)) { rvs.forEach(function(el){ el.classList.add('in'); }); }
else {
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.12, rootMargin:'0px 0px -40px 0px'});
  rvs.forEach(function(el){ io.observe(el); });
}

/* count-ups */
var counters = document.querySelectorAll('[data-count]');
function runCount(el){
  var target = parseFloat(el.getAttribute('data-count'));
  var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
  if (rm) { el.textContent = target.toFixed(dec); return; }
  var t0 = null, dur = 1600;
  function tick(t){ if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur); var e = 1 - Math.pow(1 - p, 3); el.textContent = (target * e).toFixed(dec); if (p < 1) requestAnimationFrame(tick); }
  requestAnimationFrame(tick);
}
if ('IntersectionObserver' in window) {
  var cio = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } }); }, {threshold:.4});
  counters.forEach(function(c){ cio.observe(c); });
} else { counters.forEach(runCount); }

/* hero slideshow */
document.querySelectorAll('.slides').forEach(function(sl){
  var slides = Array.prototype.slice.call(sl.querySelectorAll('.slide'));
  if (slides.length < 2) return;
  var deck = sl.closest('.deck');
  var dots = deck ? deck.querySelectorAll('.dots i') : [];
  var i = 0, timer = null;
  function show(n){
    i = (n + slides.length) % slides.length;
    slides.forEach(function(s, k){ s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    Array.prototype.forEach.call(dots, function(d, k){ d.classList.toggle('on', k === i); });
  }
  function start(){ if (rm || timer) return; timer = setInterval(function(){ show(i + 1); }, 5000); }
  function stop(){ clearInterval(timer); timer = null; }
  if (deck) {
    var p = deck.querySelector('.prev'), n = deck.querySelector('.next');
    if (p) p.addEventListener('click', function(){ show(i - 1); stop(); start(); });
    if (n) n.addEventListener('click', function(){ show(i + 1); stop(); start(); });
    deck.addEventListener('mouseenter', stop); deck.addEventListener('mouseleave', start);
    deck.addEventListener('focusin', stop); deck.addEventListener('focusout', start);
  }
  show(0); start();
});

/* ambient fibers canvas */
var cv = document.querySelector('.hero canvas');
if (cv && !rm) {
  var ctx = cv.getContext('2d'), W, H, parts = [];
  function size(){ W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight; }
  size(); window.addEventListener('resize', size);
  var colors = ['rgba(216,178,106,', 'rgba(185,201,240,', 'rgba(255,255,255,'];
  for (var k = 0; k < 46; k++) parts.push({x:Math.random(), y:Math.random(), l:8 + Math.random()*22, a:Math.random()*Math.PI, s:.0004 + Math.random()*.0009, r:(Math.random()-.5)*.004, c:colors[k % 3], o:.18 + Math.random()*.35});
  (function loop(){
    ctx.clearRect(0, 0, W, H);
    parts.forEach(function(p){
      p.y -= p.s; p.a += p.r; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
      var x = p.x * W, y = p.y * H;
      ctx.strokeStyle = p.c + p.o + ')'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(p.a) * p.l * .6, y + Math.sin(p.a) * p.l * .6 + 4, x + Math.cos(p.a) * p.l, y + Math.sin(p.a) * p.l); ctx.stroke();
    });
    requestAnimationFrame(loop);
  })();
}

/* steps: scroll-driven stitch */
var stepsWrap = document.querySelector('.steps');
function steps(){
  if (!stepsWrap) return;
  var items = stepsWrap.querySelectorAll('.step');
  if (rm) { items.forEach(function(s){ s.classList.add('on'); }); stepsWrap.style.setProperty('--p', 1); return; }
  var r = stepsWrap.getBoundingClientRect();
  var vh = window.innerHeight;
  var p = (vh * .8 - r.top) / (r.height * .8);
  p = Math.max(0, Math.min(1, p));
  stepsWrap.style.setProperty('--p', p.toFixed(3));
  items.forEach(function(s, k){ s.classList.toggle('on', p >= (k + .3) / items.length); });
}

/* live date in CTA */
document.querySelectorAll('[data-today]').forEach(function(el){
  var d = new Date();
  el.textContent = d.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
});

/* preview tab */
var tab = document.querySelector('.preview-tab');
if (tab) {
  try { if (sessionStorage.getItem('dccTab') === '0') tab.classList.add('hide'); } catch(e){}
  tab.querySelector('button').addEventListener('click', function(){ tab.classList.add('hide'); try { sessionStorage.setItem('dccTab','0'); } catch(e){} });
}

/* gallery lightbox */
var gal = document.querySelector('.gal');
var lb = document.querySelector('.lb');
if (gal && lb) {
  var links = Array.prototype.slice.call(gal.querySelectorAll('a'));
  var img = lb.querySelector('img'), cur = 0, last = null, tx = null;
  function open(n){ cur = (n + links.length) % links.length; var a = links[cur]; img.src = a.getAttribute('href'); img.alt = a.querySelector('img').alt; lb.classList.add('open'); lb.setAttribute('aria-hidden','false'); document.body.style.overflow = 'hidden'; lb.querySelector('.x').focus(); }
  function close(){ lb.classList.remove('open'); lb.setAttribute('aria-hidden','true'); document.body.style.overflow = ''; if (last) last.focus(); }
  links.forEach(function(a, n){ a.addEventListener('click', function(e){ e.preventDefault(); last = a; open(n); }); });
  lb.querySelector('.x').addEventListener('click', close);
  lb.querySelector('.p').addEventListener('click', function(){ open(cur - 1); });
  lb.querySelector('.n').addEventListener('click', function(){ open(cur + 1); });
  lb.addEventListener('click', function(e){ if (e.target === lb) close(); });
  document.addEventListener('keydown', function(e){
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') open(cur - 1);
    if (e.key === 'ArrowRight') open(cur + 1);
    if (e.key === 'Tab') { var f = Array.prototype.slice.call(lb.querySelectorAll('button')); var ix = f.indexOf(document.activeElement); e.preventDefault(); var nx = e.shiftKey ? ix - 1 : ix + 1; f[(nx + f.length) % f.length].focus(); }
  });
  lb.addEventListener('touchstart', function(e){ tx = e.changedTouches[0].clientX; }, {passive:true});
  lb.addEventListener('touchend', function(e){ if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) open(cur + (dx < 0 ? 1 : -1)); tx = null; }, {passive:true});
}

/* swatch picker (signature) */
var picker = document.querySelector('.picker');
if (picker) {
  var fan = picker.querySelector('.fan');
  var colors = {'Carpet cleaning & maintenance':'#8d7b68','Office seating & fabric panels':'#2f4f9e','Ceramic tile & grout':'#c8373a','Home carpet care':'#d8b26a'};
  function update(){
    var space = picker.querySelector('input[name=space]:checked');
    var svcs = Array.prototype.slice.call(picker.querySelectorAll('input[name=svc]:checked')).map(function(i){ return i.value; });
    var name = picker.querySelector('#pk-name').value.trim();
    var phone = picker.querySelector('#pk-phone').value.trim();
    var notes = picker.querySelector('#pk-notes').value.trim();
    picker.querySelector('[data-space]').textContent = space ? space.value : '—';
    picker.querySelector('[data-svcs]').textContent = svcs.length ? svcs.join(', ') : '—';
    fan.innerHTML = '';
    (svcs.length ? svcs : ['']).forEach(function(s, k){ var el = document.createElement('i'); el.style.setProperty('--c', colors[s] || '#e9dfd0'); el.style.setProperty('--r', ((k % 2) ? 2 : -2) + 'deg'); fan.appendChild(el); });
    var body = 'Hello Decorator\'s Carpet Care,\n\nI would like to request a free inspection.\n\nSpace: ' + (space ? space.value : '') + '\nServices: ' + (svcs.join(', ') || '') + '\nName: ' + name + '\nPhone: ' + phone + '\nDetails: ' + notes + '\n';
    picker.querySelector('[data-send]').href = 'mailto:sales@decoratorscarpetcare.com?subject=' + encodeURIComponent('Free inspection request' + (space ? ' - ' + space.value : '')) + '&body=' + encodeURIComponent(body);
  }
  picker.addEventListener('input', update);
  picker.addEventListener('change', update);
  update();
}

onScroll();
})();
