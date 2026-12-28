/* ===== ตัวช่วย ===== */
const svg = $('map');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function svgEl(tag, attrs = {}, parent) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
}

/* ===== สถานะ ===== */
let data = {};        // ข้อมูลจาก candidates.json
let province = null;  // จังหวัดที่เลือก
let zone = null;      // เขตที่เลือก

const candidates = (name, z) => [].concat(data[name]?.[z] ?? []).filter(c => c?.name);
const findProvince = name => MAP.find(p => p.n === name);

/* ===== กล้อง (viewBox) ===== */
let view = [...FULL_VIEW];
let frameId;

const panelSpace = () => (svg.clientWidth > 760 ? 440 : 0);

function setView(next) {
    view = next;
    svg.setAttribute('viewBox', next.join(' '));
}

// จัดกรอบ [x0, y0, x1, y1] ให้อยู่กลางพื้นที่ว่างทางขวาของแผง
function fit([x0, y0, x1, y1], padding) {
    const W = svg.clientWidth, H = svg.clientHeight, left = panelSpace();
    const scale = Math.max((x1 - x0) / ((W - left) * padding), (y1 - y0) / (H * padding));
    return [(x0 + x1) / 2 - scale * (left + (W - left) / 2), (y0 + y1) / 2 - scale * H / 2, scale * W, scale * H];
}

function targetView() {
    if (province) return fit(province.b, .72);
    const [x, y, w, h] = FULL_VIEW;
    return fit([x, y, x + w, y + h], 1);
}

// บินไปยังกรอบใหม่ ซูมแบบอัตราคงที่ให้รู้สึกลื่นทั้งตอนเข้าและออก
function flyTo(to) {
    cancelAnimationFrame(frameId);
    if (reduceMotion.matches) return setView(to);
    const from = [...view], start = performance.now(), duration = 800;
    const ratio = to[2] / from[2];
    const step = now => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        const k = Math.abs(ratio - 1) < .001 ? e : (ratio ** e - 1) / (ratio - 1);
        setView(from.map((v, i) => v + (to[i] - v) * k));
        if (t < 1) frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
}

// ซูมรอบจุด (px, py) บนจอ
function zoomed(base, factor, px, py) {
    const W = svg.clientWidth, H = svg.clientHeight;
    const scale = Math.max(base[2] / W, base[3] / H);
    const x = base[0] + (base[2] - scale * W) / 2 + px * scale;
    const y = base[1] + (base[3] - scale * H) / 2 + py * scale;
    const next = Math.max(.05, Math.min(8, scale * factor));
    return [x - px * next, y - py * next, W * next, H * next];
}

// ซูมแบบนุ่ม: สะสมเป้าหมายไว้ แล้วค่อยๆ ไล่ตาม
let goal = null;
function smoothZoom(factor, px = svg.clientWidth / 2, py = svg.clientHeight / 2) {
    cancelAnimationFrame(frameId);
    goal = zoomed(goal ?? view, factor, px, py);
    let last = performance.now();
    const step = now => {
        const k = reduceMotion.matches ? 1 : 1 - Math.exp(-Math.max(0, now - last) / 70);
        last = now;
        setView(view.map((v, i) => v + (goal[i] - v) * k));
        if (Math.abs(goal[2] - view[2]) > goal[2] * .001) frameId = requestAnimationFrame(step);
        else { setView(goal); goal = null; }
    };
    frameId = requestAnimationFrame(step);
}

function stopMotion() {
    cancelAnimationFrame(frameId);
    goal = null;
}

/* ===== วาดแผนที่ ===== */
const shapes = svgEl('g', {}, svg);
const labels = svgEl('g', { class: 'labels' }, svg);
const dots = svgEl('g', {}, svg);

for (const p of MAP) {
    p.el = svgEl('path', { d: p.d, class: 'prov' }, shapes);
    p.el.onclick = () => moved || select(p);
    p.label = svgEl('text', { x: p.x, y: p.y }, labels);
    p.label.textContent = p.n === 'กรุงเทพมหานคร' ? 'กรุงเทพฯ' : p.n;
}

// ปรับขนาดชื่อจังหวัดให้พอดีกับพื้นที่ และไม่ทับกัน (จังหวัดใหญ่ได้วางก่อน)
function layoutLabels() {
    const placed = [];
    const hits = box => placed.some(o =>
        box.x < o.x + o.width && o.x < box.x + box.width &&
        box.y < o.y + o.height && o.y < box.y + box.height);

    for (const p of [...MAP].sort((a, b) => b.a - a.a)) {
        const text = p.label;
        text.setAttribute('y', p.y);
        text.setAttribute('font-size', 10);
        const widthPerSize = text.getBBox().width / 10;
        const room = (p.b[2] - p.b[0]) * .82;
        let size = Math.max(3, Math.min(17, Math.sqrt(p.a) / 6, room / widthPerSize));

        const offsets = [0, -.8, .8, -1.6, 1.6, -2.4, 2.4];
        let box, found = false;
        while (!found) {
            text.setAttribute('font-size', size);
            for (const offset of offsets) {
                text.setAttribute('y', p.y + offset * size);
                box = text.getBBox();
                if (!hits(box)) { found = true; break; }
            }
            if (!found) {
                if (size <= 2) break;
                size *= .9;
            }
        }
        placed.push(box);
    }
}
layoutLabels();
document.fonts.ready.then(layoutLabels);
document.fonts.addEventListener('loadingdone', layoutLabels); // วัดใหม่เมื่อฟอนต์มาถึง

function drawDots() {
    dots.replaceChildren();
    if (!province) return;

    const unit = fit(province.b, .72)[2] / svg.clientWidth;
    const columns = Math.ceil(Math.sqrt(province.s * 1.5));
    const rows = Math.ceil(province.s / columns);
    const r = (svg.clientWidth > 760 ? 24 : 15) * unit;
    const gap = r * 2.8; // เว้นพอให้ปุ่มที่ขยายแล้วไม่ทับปุ่มข้างๆ
    const cx = (province.b[0] + province.b[2]) / 2;
    const cy = (province.b[1] + province.b[3]) / 2;

    for (let i = 0; i < province.s; i++) {
        const z = i + 1;
        const person = candidates(province.n, z)[0];
        const x = cx + (i % columns - (columns - 1) / 2) * gap;
        const y = cy + (Math.floor(i / columns) - (rows - 1) / 2) * gap;

        const dot = svgEl('g', {
            class: person ? 'dot' : 'dot empty',
            'data-zone': z,
            tabindex: 0,
            role: 'button',
            'aria-label': `เขต ${z} ${person?.name ?? 'ไม่มีผู้สมัคร'}`,
        }, dots);
        const body = svgEl('g', { class: 'dot-body', style: `--i:${i}` }, dot);
        svgEl('circle', { cx: x, cy: y, r }, body);
        svgEl('text', { x, y, 'font-size': r }, body).textContent = z;

        if (person?.photo) {
            svgEl('circle', { cx: x, cy: y, r, class: 'photo-bg' }, body);
            const image = svgEl('image', {
                href: person.photo, x: x - r, y: y - r, width: r * 2, height: r * 2,
                preserveAspectRatio: 'xMidYMin slice',
            }, body);
            image.onerror = () => image.remove();
        }
        svgEl('circle', { cx: x, cy: y, r, class: 'ring' }, body);

        const open = () => {
            setZone(z);
            openModal(`${province.n} เขต ${z}`, person);
        };
        dot.onclick = () => moved || open();
        dot.onkeydown = e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
        };
        // พื้นที่รับเมาส์ขนาดคงที่ ไม่ขยายตามอนิเมชั่น จึงไม่สั่นตรงขอบ
        svgEl('circle', { cx: x, cy: y, r, class: 'hit' }, dot);
    }
    markZone();
}

function markZone() {
    for (const dot of dots.children) dot.classList.toggle('sel', Number(dot.dataset.zone) === zone);
}

// จังหวัดที่มีผู้สมัครอย่างน้อยหนึ่งเขตเป็นสีเขียว ที่เหลือเป็นสีขาว
function markProvinces() {
    for (const p of MAP) {
        const has = Object.keys(data[p.n] ?? {})
            .some(z => z >= 1 && z <= p.s && candidates(p.n, z).length);
        p.el.classList.toggle('has', has);
    }
}

/* ===== รายการด้านซ้าย ===== */
function candidateRow(name, z, person) {
    const info = el('div', 'info', el('strong', '', person?.name ?? `เขต ${z}`));
    if (!person) info.append(el('span', '', 'ไม่มีผู้สมัคร'));
    if (person?.number != null) info.append(el('span', 'no', String(person.number)));
    if (person?.party) info.append(el('small', '', person.party));
    if (person?.area) info.append(el('small', '', person.area));

    const row = el('button', person ? 'row' : 'row none', avatar(person), info);
    if (person) row.append(el('span', 'r', `เขต ${z}`));
    row.dataset.zone = z;
    row.onclick = () => {
        if (province?.n !== name) select(findProvince(name), z);
        else setZone(z);
        openModal(`${name} เขต ${z}`, person);
    };
    return row;
}

function provinceRow(p) {
    const row = el('button', 'row', el('strong', '', p.n), el('span', 'r badge', `${p.s} เขต`));
    row.onclick = () => select(p);
    return row;
}

function renderTitle() {
    const title = $('title');
    if (province) {
        const back = el('button', '', icon('arrow-left'));
        back.id = 'back';
        back.setAttribute('aria-label', 'กลับ');
        back.onclick = () => select(null);
        title.replaceChildren(back, province.n);
    } else {
        title.replaceChildren('ค้นหา', el('br'), el('b', '', 'ผู้สมัคร ส.ส.'), ' เขตของคุณ');
    }
}

function renderList() {
    const query = $('q').value.trim().toLowerCase();
    let rows = [];

    if (query) {
        rows = MAP.filter(p => p.n.includes(query)).map(provinceRow);
        for (const p of MAP) {
            for (let z = 1; z <= p.s; z++) {
                for (const person of candidates(p.n, z)) {
                    const text = [person.name, person.nickname, person.area, person.party].join(' ').toLowerCase();
                    if (text.includes(query)) rows.push(candidateRow(p.n, z, person));
                }
            }
        }
        if (!rows.length) rows = [el('p', 'row', 'ไม่พบข้อมูล')];
    } else if (province) {
        for (let z = 1; z <= province.s; z++) {
            const people = candidates(province.n, z);
            for (const person of people.length ? people : [null]) rows.push(candidateRow(province.n, z, person));
        }
    } else {
        rows = [...MAP].sort((a, b) => a.n.localeCompare(b.n, 'th')).map(provinceRow);
    }

    rows.forEach((row, i) => row.style.setProperty('--i', Math.min(i, 12)));
    $('list').replaceChildren(...rows);
    $('list').scrollTop = 0;
}

/* ===== การเลือก ===== */
function select(next, nextZone = null) {
    province = next;
    zone = nextZone;
    goal = null;
    $('q').value = '';
    for (const p of MAP) p.el.classList.toggle('on', p === next);
    if (next) shapes.append(next.el); // วาดทับเพื่อนบ้าน ให้เห็นเส้นขอบครบ
    svg.classList.toggle('picked', Boolean(next));
    renderTitle();
    renderList();
    drawDots();
    flyTo(targetView());
}

// เปลี่ยนเขตโดยไม่วาดใหม่ จึงไม่กระพริบ
function setZone(z) {
    zone = z;
    markZone();
    for (const row of $('list').children) {
        const active = Boolean(province) && !$('q').value && Number(row.dataset.zone) === z;
        row.classList.toggle('sel', active);
        if (active) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
}

/* ===== ลาก บีบนิ้ว ล้อเมาส์ ===== */
const pointers = new Map();
let moved = false;
let dragStart;
let velocity = [0, 0];
let lastMove = 0;

function pan(dx, dy) {
    const scale = Math.max(view[2] / svg.clientWidth, view[3] / svg.clientHeight);
    setView([view[0] - dx * scale, view[1] - dy * scale, view[2], view[3]]);
}

// ปล่อยมือแล้วแผนที่ไหลต่อเล็กน้อย
function glide() {
    let [vx, vy] = velocity, last = performance.now();
    const step = now => {
        const dt = Math.max(0, now - last);
        last = now;
        pan(vx * dt, vy * dt);
        const decay = Math.exp(-dt / 180);
        vx *= decay;
        vy *= decay;
        if (Math.hypot(vx, vy) > .02) frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
}

svg.onpointerdown = e => {
    stopMotion();
    pointers.set(e.pointerId, e);
    if (pointers.size === 1) {
        moved = false;
        velocity = [0, 0];
        dragStart = [e.clientX, e.clientY];
    }
};

addEventListener('pointermove', e => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    if (Math.hypot(e.clientX - dragStart[0], e.clientY - dragStart[1]) > 5) moved = true;

    if (pointers.size === 2) {
        const other = [...pointers.values()].find(p => p.pointerId !== e.pointerId);
        const before = Math.hypot(previous.clientX - other.clientX, previous.clientY - other.clientY);
        const after = Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY);
        moved = true;
        velocity = [0, 0];
        setView(zoomed(view, before / after || 1, (e.clientX + other.clientX) / 2, (e.clientY + other.clientY) / 2));
    } else if (moved) {
        const dx = e.clientX - previous.clientX, dy = e.clientY - previous.clientY;
        const dt = Math.max(8, e.timeStamp - previous.timeStamp);
        velocity = [dx / dt, dy / dt];
        lastMove = e.timeStamp;
        pan(dx, dy);
    }
    pointers.set(e.pointerId, e);
});

for (const type of ['pointerup', 'pointercancel']) {
    addEventListener(type, e => {
        if (!pointers.delete(e.pointerId)) return;
        if (!pointers.size && moved && e.timeStamp - lastMove < 60 && !reduceMotion.matches) glide();
    });
}

svg.addEventListener('wheel', e => {
    e.preventDefault();
    smoothZoom(Math.exp(e.deltaY * .0015), e.clientX, e.clientY);
}, { passive: false });

/* ===== เริ่มต้น ===== */
$('in').onclick = () => smoothZoom(.65);
$('out').onclick = () => smoothZoom(1 / .65);
$('q').oninput = renderList;

addEventListener('resize', () => {
    stopMotion();
    setView(targetView());
    drawDots();
});

function load(json) {
    data = json;
    $('load').hidden = true;
    markProvinces();
    renderList();
    drawDots();
}

$('file').onchange = async e => {
    try {
        load(JSON.parse(await e.target.files[0].text()));
    } catch (error) {
        alert('ไฟล์ JSON ไม่ถูกต้อง: ' + error.message);
    }
};

setView(targetView());
renderTitle();
renderList();

fetch('candidates.json', { cache: 'no-store' })
    .then(response => (response.ok ? response.json() : Promise.reject()))
    .then(load)
    .catch(() => ($('load').hidden = false));
