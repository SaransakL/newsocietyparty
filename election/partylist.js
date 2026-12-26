let party = { candidates: [] };  // ข้อมูลจาก partylist.json

function personCard(person, index) {
    const card = el('button', 'person',
        el('span', 'rank', String(person.order)),
        avatar(person),
        el('strong', '', person.name));
    if (person.nickname) card.append(el('small', '', person.nickname));
    card.style.setProperty('--i', Math.min(index, 20));
    card.onclick = () => openModal(`บัญชีรายชื่อ ลำดับที่ ${person.order}`, person, party.number);
    return card;
}

function render() {
    const query = $('q').value.trim().toLowerCase();
    const all = (party.candidates ?? [])
        .filter(p => p?.name)
        .sort((a, b) => a.order - b.order);
    const shown = all.filter(p => !query
        || String(p.order) === query
        || `${p.name} ${p.nickname ?? ''}`.toLowerCase().includes(query));

    $('count').textContent = `ทั้งหมด ${all.length} คน`;

    const empty = el('p', 'empty', all.length ? 'ไม่พบข้อมูล' : 'ไม่มีผู้สมัคร');
    $('grid').replaceChildren(...(shown.length ? shown.map(personCard) : [empty]));
}

function load(json) {
    party = json;
    $('load').hidden = true;
    render();
}

$('q').oninput = render;

$('file').onchange = async e => {
    try {
        load(JSON.parse(await e.target.files[0].text()));
    } catch (error) {
        alert('ไฟล์ JSON ไม่ถูกต้อง: ' + error.message);
    }
};

fetch('partylist.json', { cache: 'no-store' })
    .then(response => (response.ok ? response.json() : Promise.reject()))
    .then(load)
    .catch(() => ($('load').hidden = false));
