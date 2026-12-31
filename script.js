window.location.href = "/maintenance.html";

document.addEventListener("DOMContentLoaded", () => {

    // =====================================================
    // SLIDER
    // =====================================================

    const slides = document.querySelector(".slides");
    const slide = document.querySelectorAll(".slide");

    const nextBtn = document.querySelector(".next");
    const prevBtn = document.querySelector(".prev");
    const dotsContainer = document.querySelector(".dots");

    let index = 0;

    // =====================================================
    // DOTS
    // =====================================================

    if (dotsContainer && slide.length > 0) {

        slide.forEach((_, i) => {

            const dot = document.createElement("button");

            dot.classList.add("dot");
            dot.setAttribute("aria-label", `Slide ${i + 1}`);

            dot.addEventListener("click", () => {
                index = i;
                updateSlide();
            });

            dotsContainer.appendChild(dot);

        });

    }

    const dots = document.querySelectorAll(".dot");

    // =====================================================
    // UPDATE SLIDE
    // =====================================================

    function updateSlide() {

        if (!slides) return;

        slides.style.transform =
            `translateX(-${index * 100}%)`;

        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === index);
        });

    }

    // =====================================================
    // NEXT / PREVIOUS
    // =====================================================

    if (nextBtn && slide.length > 0) {

        nextBtn.addEventListener("click", () => {

            index = (index + 1) % slide.length;

            updateSlide();

        });

    }

    if (prevBtn && slide.length > 0) {

        prevBtn.addEventListener("click", () => {

            index =
                (index - 1 + slide.length) %
                slide.length;

            updateSlide();

        });

    }

    updateSlide();


    // =====================================================
    // NEWS
    // =====================================================

    const NEWS_PER_PAGE = 6;

    let allNewsData = [];
    let currentPage = 1;


    // =====================================================
    // โหลดข่าว
    // =====================================================

    async function loadNews(type = "latest", page = 1) {

        const container = document.getElementById(
            type === "latest"
                ? "latestNews"
                : "allNews"
        );

        if (!container) return;


        try {

            const response =
                await fetch("/news/news.json");


            if (!response.ok) {
                throw new Error("ไม่สามารถโหลดข่าวได้");
            }


            const news =
                await response.json();


            // เรียงข่าวใหม่ → เก่า
            news.sort((a, b) => {

                return (
                    parseThaiDate(b.date) -
                    parseThaiDate(a.date)
                );

            });


            // =================================================
            // LATEST
            // =================================================

            if (type === "latest") {

                const latestNews =
                    news.slice(0, 3);

                container.innerHTML =
                    latestNews
                        .map(createNewsCard)
                        .join("");

                return;
            }


            // =================================================
            // ALL
            // =================================================

            allNewsData = news;

            renderNewsPage(page);

        }

        catch (error) {

            console.error(
                "โหลดข่าวไม่ได้:",
                error
            );

            container.innerHTML = `
                <p>ไม่สามารถโหลดข่าวได้</p>
            `;

        }

    }


    // =====================================================
    // สร้าง News Card
    // =====================================================

    function createNewsCard(item) {

        return `
            <a
                href="${item.url || "#"}"
                target="_blank"
                rel="noopener noreferrer"
                class="news-card"
            >

                <img
                    src="${item.image || "https://placehold.co/1920x1080"}"
                    alt="${item.title || ""}"
                    loading="lazy"
                >

                <div class="news-content">

                    <h3>
                        ${item.title || ""}
                    </h3>

                    <p>${item.date || ""}</p>

                </div>

            </a>
        `;

    }


    // =====================================================
    // แสดงข่าวตามหน้า
    // =====================================================

    function renderNewsPage(page) {

        const container =
            document.getElementById("allNews");

        if (!container) return;


        const totalPages =
            Math.ceil(
                allNewsData.length /
                NEWS_PER_PAGE
            );


        // ป้องกันเลขหน้าเกิน
        if (page < 1) {
            page = 1;
        }

        if (page > totalPages) {
            page = totalPages;
        }


        currentPage = page;


        const start =
            (currentPage - 1) *
            NEWS_PER_PAGE;


        const end =
            start +
            NEWS_PER_PAGE;


        const newsToShow =
            allNewsData.slice(
                start,
                end
            );


        container.innerHTML =
            newsToShow
                .map(createNewsCard)
                .join("");


        renderPagination(totalPages);

    }


    // =====================================================
    // Pagination
    // =====================================================

    function renderPagination(totalPages) {

        const pagination =
            document.getElementById("newsPagination");

        if (!pagination) return;

        if (totalPages <= 1) {
            pagination.innerHTML = "";
            return;
        }

        let html = "";

        // ==========================
        // Previous
        // ==========================

        html += `
            <button
                type="button"
                class="page-btn"
                ${currentPage === 1 ? "disabled" : ""}
                data-page="${currentPage - 1}"
                aria-label="หน้าก่อนหน้า"
            >
                <i class="bi bi-chevron-left"></i>
            </button>
        `;


        // ==========================
        // สร้างเลขหน้า
        // ==========================

        const pages = [];

        // หน้าแรก
        pages.push(1);


        // หน้าที่อยู่รอบหน้าปัจจุบัน
        for (
            let i = currentPage - 1;
            i <= currentPage + 1;
            i++
        ) {

            if (
                i > 1 &&
                i < totalPages
            ) {
                pages.push(i);
            }

        }


        // หน้าสุดท้าย
        if (totalPages > 1) {
            pages.push(totalPages);
        }


        // ลบเลขซ้ำ
        const uniquePages =
            [...new Set(pages)];


        let previousPage = null;


        uniquePages.forEach(page => {

            // ==========================
            // Ellipsis (...)
            // ==========================

            if (
                previousPage !== null &&
                page - previousPage > 1
            ) {

                html += `
                    <span class="pagination-dots">
                        ...
                    </span>
                `;

            }


            // ==========================
            // Page Button
            // ==========================

            html += `
                <button
                    type="button"
                    class="page-btn ${
                        page === currentPage
                            ? "active"
                            : ""
                    }"
                    data-page="${page}"
                    ${
                        page === currentPage
                            ? 'aria-current="page"'
                            : ""
                    }
                >
                    ${page}
                </button>
            `;


            previousPage = page;

        });


        // ==========================
        // Next
        // ==========================

        html += `
            <button
                type="button"
                class="page-btn"
                ${
                    currentPage === totalPages
                        ? "disabled"
                        : ""
                }
                data-page="${currentPage + 1}"
                aria-label="หน้าถัดไป"
            >
                <i class="bi bi-chevron-right"></i>
            </button>
        `;


        pagination.innerHTML = html;


        // ==========================
        // Event
        // ==========================

        pagination
            .querySelectorAll(".page-btn")
            .forEach(button => {

                button.addEventListener(
                    "click",
                    () => {

                        if (button.disabled) {
                            return;
                        }

                        const page =
                            Number(
                                button.dataset.page
                            );

                        renderNewsPage(page);

                        const newsSection =
                            document.getElementById(
                                "allNews"
                            );

                        if (newsSection) {

                            newsSection.scrollIntoView({
                                behavior: "smooth",
                                block: "start"
                            });

                        }

                    }
                );

            });

    }

    // =====================================================
    // แปลงวันที่ไทย
    // =====================================================

    function parseThaiDate(dateString) {

        if (!dateString) {
            return new Date(0);
        }


        const months = {

            "มกราคม": 0,
            "กุมภาพันธ์": 1,
            "มีนาคม": 2,
            "เมษายน": 3,
            "พฤษภาคม": 4,
            "มิถุนายน": 5,
            "กรกฎาคม": 6,
            "สิงหาคม": 7,
            "กันยายน": 8,
            "ตุลาคม": 9,
            "พฤศจิกายน": 10,
            "ธันวาคม": 11

        };


        const parts =
            dateString.trim().split(/\s+/);


        const day =
            parseInt(parts[0]);


        const month =
            months[parts[1]];


        const year =
            parseInt(parts[2]) - 543;


        return new Date(
            year,
            month,
            day
        );

    }


    // =====================================================
    // โหลดข่าว
    // =====================================================

    loadNews("latest");
    loadNews("all");


    // =====================================================
    // POLICY
    // =====================================================

    async function loadPolicies() {

        const grid = document.querySelector(".policy-grid");

        if (!grid) return;

        try {

            const response = await fetch("/policy/policy.json");

            if (!response.ok) {
                throw new Error("ไม่สามารถโหลด policy.json ได้");
            }

            const policies = await response.json();

            // ตรวจสอบข้อมูล
            if (!Array.isArray(policies) || policies.length === 0) {
                grid.innerHTML = `
                    <p class="policy-empty">
                        ยังไม่มีนโยบายในขณะนี้
                    </p>
                `;
                return;
            }

            // ล้างข้อมูลเดิม
            grid.innerHTML = "";

            // สร้าง Policy Card
            policies.forEach(policy => {

                const card = document.createElement("a");

                card.className = "policy-card";
                card.href = policy.url || "#";

                // Image
                const image = document.createElement("img");

                image.src = policy.image || "https://placehold.co/1920x1080";
                image.alt = policy.title || "";
                image.loading = "lazy";

                // Content
                const content = document.createElement("div");

                content.className = "policy-content";

                // Title
                const title = document.createElement("h3");

                title.textContent = policy.title || "ไม่มีชื่อ";

                // ประกอบ Card
                content.appendChild(title);

                card.appendChild(image);
                card.appendChild(content);

                grid.appendChild(card);

            });

        }

        catch (error) {

            console.error("โหลดนโยบายไม่ได้:", error);

            grid.innerHTML = `
                <p class="policy-error">
                    ไม่สามารถโหลดนโยบายได้
                    กรุณาลองใหม่อีกครั้ง
                </p>
            `;

        }

    }

    // เรียกใช้งาน
    loadPolicies();


    // =====================================================
    // HEADER / FOOTER
    // =====================================================

    const components = {

        header: "/header.html",
        footer: "/footer.html"

    };


    function loadHTML(divId, file) {

        const element =
            document.getElementById(divId);


        if (!element) return;


        fetch(file)

            .then(response => {

                if (!response.ok) {

                    throw new Error(
                        `ไม่สามารถโหลด ${file} ได้`
                    );

                }

                return response.text();

            })

            .then(html => {

                element.innerHTML =
                    html;

            })

            .catch(err => {

                console.error(err);

            });

    }


    for (
        const [divId, file]
        of Object.entries(components)
    ) {

        loadHTML(
            divId,
            file
        );

    }


    // =====================================================
    // MENU
    // =====================================================

    window.toggleMenu = function () {

        const offcanvas =
            document.getElementById(
                "offcanvas"
            );


        if (!offcanvas) return;


        offcanvas.classList.toggle(
            "active"
        );


        if (
            !offcanvas.classList.contains(
                "active"
            )
        ) {

            offcanvas.classList.remove(
                "submenu-open"
            );


            offcanvas
                .querySelectorAll(
                    ".submenu-page"
                )
                .forEach(page => {

                    page.classList.remove(
                        "show"
                    );

                });

        }

    };


    // ปิดเมื่อคลิกข้างนอก
    document.addEventListener(
        "click",
        function (e) {

            const offcanvas =
                document.getElementById(
                    "offcanvas"
                );


            const menuBtn =
                document.querySelector(
                    ".menu-btn"
                );


            if (
                offcanvas &&
                menuBtn &&
                offcanvas.classList.contains(
                    "active"
                ) &&
                !offcanvas.contains(
                    e.target
                ) &&
                !menuBtn.contains(
                    e.target
                )
            ) {

                offcanvas.classList.remove(
                    "active"
                );


                offcanvas.classList.remove(
                    "submenu-open"
                );


                offcanvas
                    .querySelectorAll(
                        ".submenu-page"
                    )
                    .forEach(page => {

                        page.classList.remove(
                            "show"
                        );

                    });

            }

        }
    );


    // =====================================================
    // SUBMENU
    // =====================================================

    window.openSubmenu =
        function (e, id) {

            e.preventDefault();


            const offcanvas =
                document.getElementById(
                    "offcanvas"
                );


            const submenu =
                document.getElementById(id);


            if (
                !offcanvas ||
                !submenu
            ) {
                return;
            }


            offcanvas
                .querySelectorAll(
                    ".submenu-page"
                )
                .forEach(page => {

                    page.classList.remove(
                        "show"
                    );

                });


            submenu.classList.add(
                "show"
            );


            offcanvas.classList.add(
                "submenu-open"
            );

        };


    // =====================================================
    // CLOSE SUBMENU
    // =====================================================

    window.closeSubmenu =
        function () {

            const offcanvas =
                document.getElementById(
                    "offcanvas"
                );


            if (!offcanvas) return;


            offcanvas.classList.remove(
                "submenu-open"
            );


            offcanvas
                .querySelectorAll(
                    ".submenu-page"
                )
                .forEach(page => {

                    page.classList.remove(
                        "show"
                    );

                });

        };


    // =====================================================
    // COPY LINK
    // =====================================================

    const copyBtn =
        document.getElementById(
            "copy-link"
        );


    if (copyBtn) {

        copyBtn.addEventListener(
            "click",
            async () => {

                try {

                    await navigator.clipboard.writeText(
                        window.location.href
                    );


                    const status =
                        document.getElementById(
                            "copy-status"
                        );


                    if (status) {

                        status.classList.add(
                            "show"
                        );


                        setTimeout(() => {

                            status.classList.remove(
                                "show"
                            );

                        }, 2000);

                    }

                }

                catch (err) {

                    console.error(
                        "Copy failed:",
                        err
                    );

                }

            }
        );

    }


    // =====================================================
    // CONTACT
    // =====================================================

    const contactForm =
        document.getElementById(
            "contactForm"
        );


    if (contactForm) {

        /*
         * ใส่ Discord Webhook URL ตรงนี้
         */
        const webhookURL =
            "https://discord.com/api/webhooks/1548392579014459544/f_WBYJaAv237Jj1coV0Xx2X569KgdhMMrzjuuyynwJT19nueJrFiW985NMET-PERothq";


        contactForm.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();


                const name =
                    document
                        .getElementById("name")
                        ?.value
                        .trim() || "";


                const discord =
                    document
                        .getElementById("discord")
                        ?.value
                        .trim() || "";


                const subject =
                    document
                        .getElementById("subject")
                        ?.value
                        .trim() || "";


                const message =
                    document
                        .getElementById("message")
                        ?.value
                        .trim() || "";


                const button =
                    document.getElementById(
                        "submitButton"
                    );


                const success =
                    document.getElementById(
                        "successMessage"
                    );


                const error =
                    document.getElementById(
                        "errorMessage"
                    );


                if (success) {
                    success.style.display =
                        "none";
                }


                if (error) {
                    error.style.display =
                        "none";
                }


                if (button) {

                    button.disabled = true;

                    button.innerHTML = `
                        <i class="bi bi-hourglass-split"></i>
                        กำลังส่ง...
                    `;

                }


                const data = {

                    allowed_mentions: {
                        parse: []
                    },

                    embeds: [

                        {

                            title:
                                "มีข้อความใหม่จากเว็บไซต์",

                            color: 16412436,

                            fields: [

                                {
                                    name: "ชื่อ",
                                    value: name || "-",
                                    inline: true
                                },

                                {
                                    name: "Discord",
                                    value: discord || "-",
                                    inline: true
                                },

                                {
                                    name: "หัวข้อ",
                                    value: subject || "-",
                                    inline: false
                                },

                                {
                                    name: "ข้อความ",
                                    value: message || "-",
                                    inline: false
                                }

                            ],

                            timestamp:
                                new Date().toISOString()

                        }

                    ]

                };


                try {

                    const response =
                        await fetch(
                            webhookURL,
                            {

                                method: "POST",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body:
                                    JSON.stringify(data)

                            }
                        );


                    if (response.ok) {

                        if (success) {

                            success.style.display =
                                "block";

                        }


                        contactForm.reset();

                    }

                    else {

                        if (error) {

                            error.style.display =
                                "block";

                        }

                    }

                }

                catch (err) {

                    console.error(
                        "Discord Webhook Error:",
                        err
                    );


                    if (error) {

                        error.style.display =
                            "block";

                    }

                }


                if (button) {

                    button.disabled = false;

                    button.innerHTML = `
                        <i class="bi bi-send-fill"></i>
                        ส่งข้อความ
                    `;

                }

            }
        );

    }


    // =====================================================
    // POLICY MODAL
    // =====================================================

    const policyCards =
        document.querySelectorAll(
            ".policy-card"
        );


    const policyModal =
        document.getElementById(
            "policyModal"
        );


    const policyModalClose =
        document.getElementById(
            "policyModalClose"
        );


    const policyModalBackdrop =
        document.querySelector(
            ".policy-modal-backdrop"
        );


    const modalTitle =
        document.getElementById(
            "modalTitle"
        );


    const modalDescription =
        document.getElementById(
            "modalDescription"
        );


    function openPolicyModal(card) {

        if (
            !policyModal ||
            !modalTitle ||
            !modalDescription
        ) {
            return;
        }


        const title =
            card.dataset.title || "";


        const description =
            card.dataset.description || "";


        modalTitle.textContent =
            title;


        modalDescription.textContent =
            description;


        policyModal.classList.add(
            "active"
        );


        document.body.style.overflow =
            "hidden";

    }


    function closePolicyModal() {

        if (!policyModal) return;


        policyModal.classList.remove(
            "active"
        );


        document.body.style.overflow =
            "";

    }


    policyCards.forEach(card => {

        card.addEventListener(
            "click",
            () => {

                openPolicyModal(card);

            }
        );

    });


    if (policyModalClose) {

        policyModalClose.addEventListener(
            "click",
            closePolicyModal
        );

    }


    if (policyModalBackdrop) {

        policyModalBackdrop.addEventListener(
            "click",
            closePolicyModal
        );

    }


    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Escape"
            ) {

                closePolicyModal();

            }

        }
    );

    // =====================================================
    // HISTORY DROPDOWN
    // =====================================================

    const historyDropdowns =
        document.querySelectorAll(".history-dropdown");

    historyDropdowns.forEach(dropdown => {

        const toggle =
            dropdown.querySelector(".history-toggle");

        if (!toggle) return;

        toggle.addEventListener("click", () => {

            dropdown.classList.toggle("active");

        });

    });


    // ==========================================
    // MODAL
    // ==========================================

    const Modal = document.getElementById("Modal");

    const ModalClose = document.getElementById("ModalClose");

    const ModalBackdrop = document.querySelector(
        ".modal-backdrop"
    );

    function openModal() {

        if (!Modal) return;

        Modal.classList.add("active");

        document.body.style.overflow = "hidden";

    }

    function closeModal() {

        if (!Modal) return;

        Modal.classList.remove("active");

        document.body.style.overflow = "";

    }

    // แสดง Modal เมื่อเข้าหน้าเว็บไซต์
    if (Modal) {

        setTimeout(() => {
            openModal();
        }, 300);

    }

    // ปุ่มปิด
    if (ModalClose) {
        ModalClose.addEventListener(
            "click",
            closeModal
        );
    }

    // คลิกพื้นหลังเพื่อปิด
    if (ModalBackdrop) {
        ModalBackdrop.addEventListener(
            "click",
            closeModal
        );
    }

    // กด ESC เพื่อปิด
    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeModal();
        }

    });


/* =====================================================
   COLOR PALETTE
===================================================== */

const colorTokens = [
    // Brand Colors
    ["--color-primary", "#8fff00"],
    ["--color-primary-dark", "#66b800"],
    ["--color-primary-light", "#b5ff66"],

    ["--color-secondary", "#0088ff"],
    ["--color-secondary-dark", "#006dcc"],
    ["--color-secondary-light", "#66b5ff"],

    // Neutral Colors
    ["--color-black", "#000000"],
    ["--color-black-soft", "#111111"],
    ["--color-white", "#ffffff"],

    ["--color-gray-100", "#f5f5f5"],
    ["--color-gray-200", "#e5e5e5"],
    ["--color-gray-300", "#cccccc"],
    ["--color-gray-400", "#999999"],
    ["--color-gray-500", "#666666"],
    ["--color-gray-600", "#444444"],
    ["--color-gray-700", "#2b2b2b"],
    ["--color-gray-800", "#1a1a1a"],
    ["--color-gray-900", "#0d0d0d"],
];

const colorGrid = document.getElementById("colorGrid");

if (colorGrid) {

    colorTokens.forEach(([name, hex]) => {

        const card = document.createElement("div");
        card.className = "color-card";

        card.innerHTML = `
            <div class="color-swatch"
                style="background-color: ${hex}">
            </div>

            <div class="color-info">

                <div class="color-name">${name}</div>

                <span class="color-value">${hex.toUpperCase()}</span>

                <button class="color-copy" type="button">
                    <i class="bi bi-copy"></i>
                    คัดลอกสี
                </button>

            </div>
        `;

        const button = card.querySelector(".color-copy");

        button.addEventListener("click", async () => {

            try {
                await navigator.clipboard.writeText(hex.toUpperCase());

                button.classList.add("copied");
                button.innerHTML = `
                    <i class="bi bi-check-lg"></i>
                    คัดลอกแล้ว
                `;

                setTimeout(() => {
                    button.classList.remove("copied");
                    button.innerHTML = `
                        <i class="bi bi-copy"></i>
                        คัดลอกสี
                    `;
                }, 1500);

            } catch (error) {
                console.error("ไม่สามารถคัดลอกสีได้:", error);
            }

        });

        colorGrid.appendChild(card);

    });

}


});