/* หน้าต่างแจ้งว่าการเลือกตั้งจบแล้ว — แก้ข้อความและลิงก์ได้ที่นี่ */
(() => {
    const HOME_URL = '/';  // หน้าเว็บหลัก
    const KEY = 'election-ended-closed';

    // ปิดแล้วไม่เด้งซ้ำตอนเปลี่ยนหน้า (จำไว้จนกว่าจะปิดแท็บ)
    try { if (sessionStorage.getItem(KEY)) return; } catch {}

    const dialog = document.createElement('dialog');
    dialog.id = 'ended';
    dialog.setAttribute('aria-labelledby', 'ended-title');
    dialog.innerHTML = `
        <div class="ended-head"><i class="bi bi-heart-fill" aria-hidden="true"></i></div>
        <div class="ended-body">
            <h2 id="ended-title">การเลือกตั้งจบลงแล้ว</h2>
            <p class="ended-thanks">ขอขอบคุณทุกคะแนนเสียง</p>
            <p>พรรคสังคมใหม่ขอขอบคุณประชาชนทุกท่านที่ออกมาใช้สิทธิและมอบความไว้วางใจให้กับเรา
               ทุกเสียงของท่านคือกำลังใจให้เราเดินหน้าทำงานเพื่อสังคมที่ดีกว่าต่อไป</p>
            <a class="ended-home" href="${HOME_URL}"><i class="bi bi-house-door-fill" aria-hidden="true"></i> กลับหน้าเว็บหลัก</a>
            <button type="button" class="ended-close">ดูข้อมูลผู้สมัครต่อ</button>
        </div>`;
    document.body.append(dialog);

    const remember = () => { try { sessionStorage.setItem(KEY, '1'); } catch {} };

    async function close() {
        remember();
        dialog.classList.add('closing');
        await Promise.allSettled(dialog.getAnimations().map(a => a.finished));
        dialog.close();
        dialog.remove();
    }

    dialog.querySelector('.ended-close').onclick = close;
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dialog.showModal();
})();
