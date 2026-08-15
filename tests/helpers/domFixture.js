const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.join(__dirname, '..', '..');

/**
 * Renders the <body> of one of the project's HTML pages into the jsdom
 * document so the scripts under test find the elements they expect.
 * Inline and external <script> tags are stripped: tests require the script
 * under test explicitly, through the Jest transform.
 */
function renderPage(relativePath) {
    const html = fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf8');
    const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
    document.body.innerHTML = (body ? body[1] : html)
        .replace(/<script[\s\S]*?<\/script>/gi, '');
}

module.exports = { renderPage, REPO_ROOT };
