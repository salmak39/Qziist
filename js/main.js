/* Qziist shared site chrome: header, footer and navigation behaviour.
   Pages declare <div data-site-header></div> / <div data-site-footer></div>. */

const NAV_LINKS = [
    { href: 'index.html', label: 'Home' },
    { href: 'programs.html', label: 'Programs' },
    { href: 'projects.html', label: 'Research Projects' },
    { href: 'collaboration.html', label: 'Collaboration' },
    { href: 'game.html', label: 'Game' },
    { href: 'about.html', label: 'About' }
];

const FOOTER_COLUMNS = [
    {
        title: 'Qziist',
        links: [
            { href: 'about.html', label: 'About' },
            { href: 'programs.html', label: 'Programs' },
            { href: 'collaboration.html', label: 'How it Works' },
            { href: 'contact.html', label: 'Contact' }
        ]
    },
    {
        title: 'Discover',
        links: [
            { href: 'projects.html', label: 'Research Projects' },
            { href: 'hub.html', label: 'Knowledge Hub' },
            { href: 'ethics.html', label: 'Research Integrity' }
        ]
    },
    {
        title: 'Connect',
        links: [
            { href: 'contact.html', label: 'Contact Us' },
            { href: 'mailto:info@qziist.com', label: 'info@qziist.com' }
        ]
    }
];

function currentPage() {
    return window.location.pathname.split('/').pop() || 'index.html';
}

function headerMarkup() {
    const page = currentPage();
    const links = NAV_LINKS
        .map(({ href, label }) => {
            const active = href === page ? ' active' : '';
            return `<a href="${href}" class="nav-link${active}">${label}</a>`;
        })
        .join('\n                ');

    return `
        <div class="container nav-container">
            <a href="index.html" class="logo">
                <img src="assets/images/qzist-transparent.png" alt="Qziist Logo">
                <span>Qziist</span>
            </a>
            <button class="mobile-menu-btn" aria-label="Toggle navigation"><i class="fas fa-bars"></i></button>
            <nav class="nav-links">
                ${links}
                <a href="contact.html" class="nav-btn">Apply Now</a>
            </nav>
        </div>
    `;
}

function footerMarkup() {
    const columns = FOOTER_COLUMNS
        .map(column => {
            const links = column.links
                .map(({ href, label }) => `<li><a href="${href}">${label}</a></li>`)
                .join('\n                        ');
            return `
                <div class="footer-col">
                    <h3>${column.title}</h3>
                    <ul>
                        ${links}
                    </ul>
                </div>`;
        })
        .join('');

    return `
        <div class="container">
            <div class="footer-top">
                <div class="footer-col">
                    <div class="logo" style="color:white; margin-bottom:1rem;">
                        <img src="assets/images/qzist-transparent.png" alt="Qziist"
                            style="filter: brightness(0) invert(1);">
                        <span>Qziist</span>
                    </div>
                    <p style="font-size:0.9rem; opacity:0.7;">
                        Empowering the next generation of scientists through rigorous training and collaborative
                        research.
                    </p>
                </div>${columns}
            </div>
            <div class="footer-bottom">
                <p>&copy; 2025 Qziist. All rights reserved. | Scientific Integrity First.</p>
                <div style="display:flex; gap:1.5rem;">
                    <a href="ethics.html">Research Ethics</a>
                    <a href="contact.html">Contact</a>
                </div>
            </div>
        </div>
    `;
}

function renderChrome() {
    const headerSlot = document.querySelector('[data-site-header]');
    if (headerSlot) {
        headerSlot.classList.add('main-header');
        headerSlot.innerHTML = headerMarkup();
    }

    const footerSlot = document.querySelector('[data-site-footer]');
    if (footerSlot) {
        footerSlot.classList.add('main-footer');
        footerSlot.innerHTML = footerMarkup();
    }

    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });
    }
}

document.addEventListener('DOMContentLoaded', renderChrome);
