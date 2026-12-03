(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var paused = reducedMotion.matches;

  /* ---------- Areas of work: map nodes, tabs and panels ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var nodes = Array.prototype.slice.call(document.querySelectorAll('.node'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var map = document.querySelector('.map');
  var svg = document.querySelector('.map-lines');
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgElement(name, attributes) {
    var el = document.createElementNS(SVG_NS, name);
    Object.keys(attributes).forEach(function (key) { el.setAttribute(key, attributes[key]); });
    return el;
  }

  // Place the nodes evenly on a circle and draw a cable to each one
  svg.appendChild(svgElement('circle', { cx: 50, cy: 50, r: 39 }));
  nodes.forEach(function (node, i) {
    var angle = (-90 + i * (360 / nodes.length)) * Math.PI / 180;
    var x = 50 + 39 * Math.cos(angle);
    var y = 50 + 39 * Math.sin(angle);
    node.style.setProperty('--x', x.toFixed(2) + '%');
    node.style.setProperty('--y', y.toFixed(2) + '%');
    node.style.setProperty('--i', i);
    ['cable', 'packet'].forEach(function (kind) {
      var line = svgElement('line', { x1: 50, y1: 50, x2: x.toFixed(2), y2: y.toFixed(2), 'class': kind });
      line.dataset.role = node.dataset.role;
      svg.appendChild(line);
    });
  });

  function select(role) {
    tabs.forEach(function (tab) {
      var on = tab.dataset.role === role;
      tab.setAttribute('aria-selected', on);
      tab.tabIndex = on ? 0 : -1;
    });
    nodes.forEach(function (node) { node.setAttribute('aria-pressed', node.dataset.role === role); });
    panels.forEach(function (panel) { panel.classList.toggle('shown', panel.dataset.role === role); });
    svg.querySelectorAll('line').forEach(function (line) {
      line.classList.toggle('active', line.dataset.role === role);
    });
    map.style.setProperty('--ring', 'var(--' + role + ')');
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(tab.dataset.role); });
    tab.addEventListener('keydown', function (event) {
      var next = null;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (i + 1) % tabs.length;
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      tabs[next].focus();
      select(tabs[next].dataset.role);
    });
  });

  nodes.forEach(function (node) {
    node.addEventListener('click', function () {
      select(node.dataset.role);
      // On narrow screens the panel sits below the tabs, so scroll straight to it
      var target = window.innerWidth > 960 ? '.explorer' : '.panels';
      document.querySelector(target).scrollIntoView({
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
        block: 'start'
      });
    });
  });

  // Small icons on the tabs and a large faint one on each panel
  var ICON = { support: 'i-support', network: 'i-network', sysadmin: 'i-server', database: 'i-database', development: 'i-code', ai: 'i-spark', content: 'i-play' };
  function iconHtml(id, extra) {
    return '<svg class="icon ' + (extra || '') + '" aria-hidden="true" focusable="false"><use href="#' + id + '"></use></svg>';
  }
  tabs.forEach(function (tab) { tab.insertAdjacentHTML('afterbegin', iconHtml(ICON[tab.dataset.role])); });
  panels.forEach(function (panel) { panel.insertAdjacentHTML('afterbegin', iconHtml(ICON[panel.dataset.role], 'panel-icon')); });

  select('support');

  /* ---------- Mobile menu ---------- */
  var menuButton = document.querySelector('.menu-button');
  var menu = document.getElementById('menu');

  function setMenu(open) {
    menu.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', open);
    menuButton.textContent = open ? 'Close' : 'Menu';
  }
  menuButton.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (event) { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuButton.focus(); }
  });

  /* ---------- Copy email and phone ---------- */
  var toast = document.querySelector('.toast');
  var toastTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('visible'); toast.textContent = ''; }, 2500);
  }

  function oldCopy(text) {
    var box = document.createElement('textarea');
    box.value = text;
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.appendChild(box);
    box.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    box.remove();
    return ok;
  }

  document.querySelectorAll('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var text = button.dataset.copy;
      var done = function () { showToast(button.dataset.done); };
      var fallback = function () {
        if (oldCopy(text)) done(); else showToast('Copy this: ' + text);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, fallback);
      else fallback();
    });
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Role ticker in the hero ---------- */
  var ROLES = [
    ['IT support', 'support'], ['Networking', 'network'], ['System administration', 'sysadmin'],
    ['Database administration', 'database'], ['System development', 'development'],
    ['Artificial intelligence', 'ai'], ['Content creation', 'content']
  ];
  var typed = document.querySelector('.typed');
  var roleIndex = 0, roleChars = 0, roleTyping = true, roleTimer = null;

  function showRole(text) {
    typed.textContent = text;
    typed.style.color = 'var(--' + ROLES[roleIndex][1] + ')';
  }

  function roleStep() {
    roleTimer = null;
    if (paused || document.hidden) return;
    var word = ROLES[roleIndex][0];
    var delay;
    if (roleTyping) {
      roleChars += 1;
      if (roleChars >= word.length) { roleChars = word.length; roleTyping = false; delay = 1600; } else { delay = 65; }
    } else {
      roleChars -= 1;
      if (roleChars <= 0) { roleChars = 0; roleTyping = true; roleIndex = (roleIndex + 1) % ROLES.length; delay = 350; } else { delay = 30; }
    }
    showRole(ROLES[roleIndex][0].slice(0, roleChars));
    roleTimer = setTimeout(roleStep, delay);
  }

  function rolesRefresh() {
    if (!typed) return;
    if (paused) {
      clearTimeout(roleTimer);
      roleTimer = null;
      roleTyping = false;
      roleChars = ROLES[roleIndex][0].length;
      showRole(ROLES[roleIndex][0]);
    } else if (!roleTimer && !document.hidden) {
      roleTimer = setTimeout(roleStep, 300);
    }
  }

  /* ---------- AI agent loop ---------- */
  var agentCard = document.querySelector('.agent-card');
  var stations = Array.prototype.slice.call(document.querySelectorAll('.station'));
  var pickers = Array.prototype.slice.call(document.querySelectorAll('[data-process]'));
  var detail = document.querySelector('.step-detail');
  var retry = document.querySelector('.retry');

  var AGENT_ROLES = ['ai', 'network', 'database', 'development', 'content'];
  var AGENT_NAMES = ['Goal', 'Plan', 'Work', 'Check', 'Report'];
  var AGENT_WHAT = [
    'What the agent must achieve, and by when.',
    'The steps it will take, and the tools it needs.',
    'It does the job with the tools I allow, and nothing else.',
    'It tests its own result before anyone sees it.',
    'It tells me what it did, and what needs a person.'
  ];
  var JOBS = {
    report: [
      'Every Monday at 8:00, send the owner a report of last week’s sales.',
      'Find the sales sheet, list the totals to calculate, and choose the report layout.',
      'Read the sales data, add up the totals for each product, and build the Excel file.',
      'Compare its totals with the source rows, and flag missing or strange entries.',
      'Email the Excel file with a three-line summary of what changed this week.'
    ],
    monitor: [
      'Keep the company website and system running, and warn me when they are not.',
      'List the pages and services to test, and how often to test them.',
      'Open each page, try the login and check the database connection every 10 minutes.',
      'Try again once to rule out a short glitch, then read the error to find the likely cause.',
      'Send an email or SMS saying what failed, when it started and the first fix to try.'
    ],
    data: [
      'Turn a pile of scanned forms and messy spreadsheets into one clean table.',
      'Decide the columns, the spelling rules and what counts as a duplicate.',
      'Read each file, fill in the table, and fix spelling and number formats.',
      'Count the rows going in and coming out, and mark anything it is unsure about.',
      'Hand over the clean sheet and a short list of rows that need a person to decide.'
    ],
    content: [
      'Prepare a week of Kiswahili short videos for TikTok, Reels and Shorts.',
      'Choose topics for the audience, then plan a script, a visual and a caption for each.',
      'Write the scripts and captions, and prepare prompts for AI image and video tools.',
      'Check length, language and tone against my rules, and remove repeated ideas.',
      'Deliver a ready-to-post folder and a posting schedule for me to approve.'
    ],
    replies: [
      'Answer common questions from customers or staff at any hour.',
      'Use only my approved answers and price list as the source.',
      'Reply to each message in the same language the person used.',
      'If the question is not covered, or the person is upset, do not guess.',
      'Pass those messages to a person with a short summary, and log every reply.'
    ],
    build: [
      'Add a feature to a web system, such as a new report page.',
      'Break the feature into small tasks and decide how each one will be tested.',
      'Write the code, run it, and fix its own errors.',
      'Run the tests and try the page in a browser before calling it done.',
      'List what changed and what to review, then wait for my approval to publish.'
    ]
  };

  var agentStep = 0, agentJob = 'report', agentTimer = null, agentHold = 0, agentHover = false, agentVisible = true;

  function agentShow(i) {
    agentStep = i;
    stations.forEach(function (station, n) {
      if (n === i) station.setAttribute('aria-current', 'step'); else station.removeAttribute('aria-current');
      station.parentNode.classList.toggle('passed', n < i);
    });
    retry.classList.toggle('hot', i === 3);
    detail.style.setProperty('--role', 'var(--' + AGENT_ROLES[i] + ')');
    document.getElementById('step-n').textContent = i + 1;
    document.getElementById('step-title').textContent = AGENT_NAMES[i];
    document.getElementById('step-what').textContent = AGENT_WHAT[i];
    document.getElementById('step-example').textContent = JOBS[agentJob][i];
    detail.classList.remove('swap');
    void detail.offsetWidth;
    detail.classList.add('swap');
  }

  function agentTick() {
    agentTimer = null;
    if (paused || !agentVisible || document.hidden) return;
    if (!agentHover && Date.now() > agentHold) agentShow((agentStep + 1) % 5);
    agentTimer = setTimeout(agentTick, 3600);
  }

  function agentRun() {
    if (!agentCard) return;
    if (!agentTimer && !paused && agentVisible && !document.hidden) agentTimer = setTimeout(agentTick, 3600);
  }

  if (agentCard) {
    stations.forEach(function (station, i) {
      station.addEventListener('click', function () {
        agentShow(i);
        agentHold = Date.now() + 12000;
      });
    });

    pickers.forEach(function (button) {
      button.addEventListener('click', function () {
        agentJob = button.dataset.process;
        pickers.forEach(function (other) { other.setAttribute('aria-pressed', other === button); });
        document.getElementById('job-name').textContent = button.textContent;
        agentHold = 0;
        agentShow(0);
        clearTimeout(agentTimer);
        agentTimer = null;
        agentRun();
      });
    });

    // A mouse resting on the card holds the animation so the text can be read
    agentCard.addEventListener('pointerenter', function (event) { if (event.pointerType === 'mouse') agentHover = true; });
    agentCard.addEventListener('pointerleave', function () { agentHover = false; });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        agentVisible = entries[0].isIntersecting;
        if (agentVisible) agentRun();
      }, { threshold: 0.15 }).observe(agentCard);
    }

    agentShow(0);
  }

  /* ---------- Animated network background ---------- */
  var canvas = document.getElementById('network');
  var ctx = canvas.getContext('2d');
  var colours = ['#ff7a6b', '#2fe0e8', '#7db8ff', '#ffbb33', '#63e291', '#bda0ff', '#ff85cc'];
  var width = 0, height = 0, reach = 150;
  var points = [], packets = [], rings = [];
  var frame = null, last = 0;

  function random(min, max) { return min + Math.random() * (max - min); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    var oldWidth = width, oldHeight = height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    reach = width < 600 ? 110 : 160;

    // Phones change height when the address bar hides, so keep the same points
    if (oldWidth === width && points.length) {
      points.forEach(function (p) { p.y *= height / (oldHeight || height); });
    } else {
      var count = Math.max(28, Math.min(95, Math.round(width * height / 14000)));
      points = [];
      for (var i = 0; i < count; i++) {
        points.push({
          x: random(0, width), y: random(0, height),
          vx: random(-18, 18), vy: random(-18, 18),
          size: random(1.5, 3.2), colour: pick(colours)
        });
      }
      packets = [];
    }
    draw(0);
  }

  function neighbours(point) {
    return points.filter(function (other) {
      return other !== point && Math.hypot(other.x - point.x, other.y - point.y) < reach;
    });
  }

  function sendPacket(from, hops) {
    var options = neighbours(from);
    if (!options.length || packets.length > 40) return;
    packets.push({ from: from, to: pick(options), t: 0, hops: hops, colour: pick(colours) });
  }

  function draw(seconds) {
    ctx.clearRect(0, 0, width, height);

    points.forEach(function (p) {
      p.x += p.vx * seconds;
      p.y += p.vy * seconds;
      if (p.x < 0 || p.x > width) { p.vx *= -1; p.x = Math.max(0, Math.min(width, p.x)); }
      if (p.y < 0 || p.y > height) { p.vy *= -1; p.y = Math.max(0, Math.min(height, p.y)); }
    });

    ctx.lineWidth = 1;
    for (var i = 0; i < points.length; i++) {
      for (var j = i + 1; j < points.length; j++) {
        var distance = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
        if (distance < reach) {
          ctx.strokeStyle = 'rgba(160, 220, 255,' + (0.34 * (1 - distance / reach)).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(points[i].x, points[i].y);
          ctx.lineTo(points[j].x, points[j].y);
          ctx.stroke();
        }
      }
    }

    points.forEach(function (p) {
      ctx.fillStyle = p.colour;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Data packets hop from point to point
    if (seconds && packets.length < 12 && Math.random() < seconds * 6) sendPacket(pick(points), 3);
    for (var k = packets.length - 1; k >= 0; k--) {
      var packet = packets[k];
      packet.t += seconds * 1.4;
      if (packet.t >= 1) {
        packets.splice(k, 1);
        if (packet.hops > 0) sendPacket(packet.to, packet.hops - 1);
        continue;
      }
      var x = packet.from.x + (packet.to.x - packet.from.x) * packet.t;
      var y = packet.from.y + (packet.to.y - packet.from.y) * packet.t;
      ctx.fillStyle = packet.colour;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rings made by clicking or tapping
    for (var r = rings.length - 1; r >= 0; r--) {
      var ring = rings[r];
      ring.age += seconds;
      if (ring.age > 0.9) { rings.splice(r, 1); continue; }
      ctx.strokeStyle = ring.colour;
      ctx.globalAlpha = 1 - ring.age / 0.9;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, 8 + ring.age * 130, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    var seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    draw(seconds);
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (frame || paused || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
  }

  // A click or tap sends a burst of data from that spot
  document.addEventListener('click', function (event) {
    if (paused || !event.detail) return;
    rings.push({ x: event.clientX, y: event.clientY, age: 0, colour: pick(colours) });
    points.slice()
      .sort(function (a, b) {
        return Math.hypot(a.x - event.clientX, a.y - event.clientY) - Math.hypot(b.x - event.clientX, b.y - event.clientY);
      })
      .slice(0, 5)
      .forEach(function (p) { sendPacket(p, 2); });
  });

  var motionButton = document.getElementById('motion');
  function setPaused(value) {
    paused = value;
    root.classList.toggle('paused', paused);
    motionButton.textContent = paused ? 'Play animation' : 'Pause animation';
    motionButton.setAttribute('aria-pressed', paused);
    if (paused) stop(); else start();
    rolesRefresh();
    agentRun();
  }
  motionButton.addEventListener('click', function () { setPaused(!paused); });
  // The reduced-motion system setting overrides the CSS animations, so hide a button that cannot restart them
  motionButton.hidden = reducedMotion.matches;

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { stop(); return; }
    start();
    rolesRefresh();
    agentRun();
  });
  window.addEventListener('resize', resize);

  resize();
  setPaused(paused);
}());
