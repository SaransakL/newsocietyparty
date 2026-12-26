/* โค้ดที่ใช้ร่วมกันทั้งหน้ารายเขตและบัญชีรายชื่อ */
const $ = id => document.getElementById(id);

function el(tag, className = '', ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...children);
    return node;
}

// สร้างไอคอนจาก Bootstrap Icons
function icon(name) {
    const node = el('i', `bi bi-${name}`);
    node.setAttribute('aria-hidden', 'true');
    return node;
}

function avatar(person) {
    const fallback = el('div', 'av', person ? person.name.trim()[0] : icon('person-x'));
    if (!person?.photo) return fallback;
    const image = el('img', 'av');
    image.src = person.photo;
    image.alt = '';
    image.onerror = () => image.replaceWith(fallback);
    return image;
}

/* ===== หน้าต่างผู้สมัคร ===== */
const modal = $('modal');

function candidateCard(label, person, number) {
    const card = el('div', 'card');
    if (person?.photo) {
        const image = el('img');
        image.src = person.photo;
        image.alt = person.name;
        image.onerror = () => image.remove();
        card.append(image);
    }
    if (number != null) {
        card.append(el('div', 'vote', 'เลือกเบอร์',
            el('span', '', el('b', '', String(number)), el('i', 'bi bi-x-lg'))));
    }
    if (person?.nickname) card.append(el('div', 'nick', person.nickname));
    card.append(el('div', 'name',
        el('strong', '', person?.name ?? 'ไม่มีผู้สมัคร'),
        el('span', '', label)));
    return card;
}

function candidateDetail(label, person) {
    const detail = el('div', 'right', el('h2', '', label));

    if (!person) detail.append(el('p', 'area', 'ไม่มีผู้สมัคร'));

    if (person?.area) {
        const text = el('p', '', person.area);
        const more = el('button', '', 'อ่านต่อ');
        more.onclick = () => (more.textContent = text.classList.toggle('open') ? 'ย่อ' : 'อ่านต่อ');
        detail.append(el('div', 'area', text, more));
    }

    const sections = [
        ['ประวัติการทำงาน', 'work', 'briefcase'],
        ['ประวัติการศึกษา', 'education', 'book'],
    ];
    for (const [title, key, iconName] of sections) {
        const items = [].concat(person?.[key] ?? []);
        if (!items.length) continue;
        const list = el('ul', '', ...items.map(text => el('li', '', icon(iconName), el('span', '', text))));
        detail.append(el('section', '', el('h3', '', title), list));
    }

    [...detail.children].forEach((child, i) => child.style.setProperty('--i', i));
    return detail;
}

function openModal(label, person, number = person?.number) {
    const close = el('button', '', 'ปิด', icon('x-lg'));
    close.id = 'close';
    close.onclick = closeModal;
    const left = el('div', 'left', candidateCard(label, person, number));
    modal.classList.remove('closing');
    modal.replaceChildren(el('div', 'm', left, candidateDetail(label, person)), close);
    modal.showModal();

    // ซ่อนปุ่ม "อ่านต่อ" เมื่อข้อความสั้นพออยู่แล้ว
    const text = modal.querySelector('.area p');
    const more = modal.querySelector('.area button');
    if (more) more.hidden = text.scrollWidth <= text.clientWidth;
}

async function closeModal() {
    if (modal.classList.contains('closing')) return;
    modal.classList.add('closing');
    await Promise.allSettled(modal.getAnimations().map(a => a.finished));
    modal.close();
    modal.classList.remove('closing');
}

modal.addEventListener('cancel', e => { e.preventDefault(); closeModal(); });
modal.onclick = e => { if (e.target === modal) closeModal(); };
