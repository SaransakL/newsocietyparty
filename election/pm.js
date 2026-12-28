let pm = { candidates: [] };  // ข้อมูลจาก pm.json

function pmProfile(person) {
    const photo = el('div', 'pm-photo', icon('person-fill'));
    if (person.photo) {
        const image = el('img');
        image.src = person.photo;
        image.alt = person.name;
        image.onload = () => photo.firstChild.matches('i') && photo.firstChild.remove();
        image.onerror = () => image.remove();
        photo.append(image);
    }

    const info = el('div', 'pm-info',
        el('p', 'pm-tag', 'แคนดิเดตนายกรัฐมนตรี'),
        el('h1', '', person.name));
    if (person.nickname) info.append(el('p', 'pm-nick', person.nickname));
    if (pm.number != null) info.append(el('p', 'pm-vote', 'เลือกเบอร์', el('b', '', String(pm.number))));
    if (person.vision) info.append(el('blockquote', '', person.vision));

    const sections = [
        ['ประวัติการทำงาน', 'work', 'briefcase'],
        ['ประวัติการศึกษา', 'education', 'book'],
    ];
    for (const [title, key, iconName] of sections) {
        const items = [].concat(person[key] ?? []);
        if (!items.length) continue;
        const list = el('ul', '', ...items.map(text => el('li', '', icon(iconName), el('span', '', text))));
        info.append(el('section', '', el('h2', '', title), list));
    }

    [...info.children].forEach((child, i) => child.style.setProperty('--i', i));
    return el('article', 'pm-profile', photo, info);
}

function render() {
    const people = (pm.candidates ?? [])
        .filter(p => p?.name)
        .sort((a, b) => a.order - b.order);
    const empty = el('p', 'empty', 'ไม่มีผู้สมัคร');
    $('pm').replaceChildren(...(people.length ? people.map(pmProfile) : [empty]));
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
