const { renderPage } = require('./helpers/domFixture');

// The navigation script is duplicated at the repo root and under js/.
// Both copies are exercised so the behaviour cannot silently diverge.
const NAV_SCRIPTS = ['../js/main.js', '../main.js'];

// The scripts register a DOMContentLoaded handler on the document, which
// outlives a single test. The handler is captured on registration and invoked
// directly so each test starts from a clean slate.
function loadNavScript(scriptPath) {
    const handlers = [];
    const addEventListener = jest
        .spyOn(document, 'addEventListener')
        .mockImplementation((type, handler) => {
            if (type === 'DOMContentLoaded') {
                handlers.push(handler);
            }
        });

    try {
        jest.isolateModules(() => {
            require(scriptPath);
        });
    } finally {
        addEventListener.mockRestore();
    }

    handlers.forEach(handler => handler(new window.Event('DOMContentLoaded')));
}

function setPath(pathname) {
    window.history.pushState({}, '', pathname);
}

describe.each(NAV_SCRIPTS)('%s navigation script', scriptPath => {
    beforeEach(() => {
        setPath('/index.html');
    });

    describe('mobile menu toggle', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <button class="mobile-menu-btn">menu</button>
                <nav class="nav-links"><a class="nav-link" href="index.html">Home</a></nav>
            `;
        });

        test('toggles the nav open and closed on click', () => {
            loadNavScript(scriptPath);
            const btn = document.querySelector('.mobile-menu-btn');
            const nav = document.querySelector('.nav-links');

            expect(nav.classList.contains('active')).toBe(false);

            btn.click();
            expect(nav.classList.contains('active')).toBe(true);

            btn.click();
            expect(nav.classList.contains('active')).toBe(false);
        });
    });

    test('does not throw on pages without a mobile menu button', () => {
        document.body.innerHTML = '<nav class="nav-links"></nav>';

        expect(() => loadNavScript(scriptPath)).not.toThrow();
    });

    describe('active link highlighting', () => {
        beforeEach(() => {
            document.body.innerHTML = `
                <nav class="nav-links">
                    <a class="nav-link" href="index.html">Home</a>
                    <a class="nav-link" href="about.html">About</a>
                    <a class="nav-link" href="contact.html">Contact</a>
                    <a href="programs.html">Not a nav link</a>
                </nav>
            `;
        });

        const activeLinks = () =>
            [...document.querySelectorAll('.nav-link.active')].map(a => a.getAttribute('href'));

        test('marks only the link matching the current page', () => {
            setPath('/about.html');

            loadNavScript(scriptPath);

            expect(activeLinks()).toEqual(['about.html']);
        });

        test('treats a directory URL as index.html', () => {
            setPath('/');

            loadNavScript(scriptPath);

            expect(activeLinks()).toEqual(['index.html']);
        });

        test('ignores the nested path and matches on the file name', () => {
            setPath('/some/nested/contact.html');

            loadNavScript(scriptPath);

            expect(activeLinks()).toEqual(['contact.html']);
        });

        test('highlights nothing for a page that is not in the nav', () => {
            setPath('/ethics.html');

            loadNavScript(scriptPath);

            expect(activeLinks()).toEqual([]);
        });

        test('never highlights anchors outside of .nav-link', () => {
            setPath('/programs.html');

            loadNavScript(scriptPath);

            expect(document.querySelectorAll('.active')).toHaveLength(0);
        });
    });

    describe('against the shipped pages', () => {
        test.each([
            ['about.html', 'about.html'],
            ['contact.html', 'contact.html'],
            ['programs.html', 'programs.html']
        ])('highlights the current entry on %s', (page, expectedHref) => {
            renderPage(page);
            setPath(`/${page}`);

            loadNavScript(scriptPath);

            const active = [...document.querySelectorAll('.nav-link.active')]
                .map(a => a.getAttribute('href'));
            expect(active).toEqual([expectedHref]);
        });

        // index.html's own nav does not link back to itself, so the home page
        // has no entry to highlight.
        test('highlights no entry on index.html', () => {
            renderPage('index.html');
            setPath('/index.html');

            loadNavScript(scriptPath);

            expect(document.querySelectorAll('.nav-link.active')).toHaveLength(0);
        });
    });
});
