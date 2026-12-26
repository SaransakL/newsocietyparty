let pm = { candidates: [] };  // ข้อมูลจาก pm.json

function pmCard(person, index) {
    const label = `แคนดิเดตนายกฯ คนที่\u00a0${person.order}`;
    const photo = el('div', 'pm-photo', el('span', 'rank', String(person.order)));
    if (person.photo) {
        const image = el('img');
        image.src = person.photo;
        image.alt = '';
        image.onerror = () => image.remove();
        photo.append(image);
    }

    const info = el('div', 'pm-info', el('strong', '', person.name));
    if (person.nickname) info.append(el('span', '', person.nickname));
    if (person.vision) info.append(el('p', '', person.vision));
    info.append(el('em', '', 'ดูประวัติ ', icon('arrow-right')));

    const card = el('button', 'pm-card', photo, info);
    card.style.setProperty('--i', index);
    card.onclick = () => openModal(label, person, pm.number);
    return card;
}

function render() {
    const people = (pm.candidates ?? [])
        .filter(p => p?.name)
        .sort((a, b) => a.order - b.order);
    const empty = el('p', 'empty', 'ไม่มีผู้สมัคร');
    $('pm').replaceChildren(...(people.length ? people.map(pmCard) : [empty]));
}

function load(json) {
    pm = json;
    $('load').hidden = true;
    render();
}

$('file').onchange = async e => {
    try {
        load(JSON.parse(await e.target.files[0].text()));
    } catch (error) {
        alert('ไฟล์ JSON ไม่ถูกต้อง: ' + error.message);
    }
};

fetch('pm.json', { cache: 'no-store' })
    .then(response => (response.ok ? response.json() : Promise.reject()))
    .then(load)
    .catch(() => ($('load').hidden = false));
