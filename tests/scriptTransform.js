/**
 * Jest transform for the plain browser scripts of this project.
 *
 * The site ships classic <script> files (and one inline <script> block inside
 * protein_game.html) instead of ES modules, so nothing is exported and the
 * top-level declarations are only reachable from the script's own scope.
 *
 * This transform makes those scripts requirable from tests:
 *   - for .html files the inline script blocks are extracted and dedented
 *   - top-level declarations are re-exported through getters, so tests always
 *     observe the current value of reassigned bindings (e.g. `score`)
 *
 * Jest still instruments the returned code, so coverage is reported against
 * the original source files.
 */

const TOP_LEVEL_DECLARATION = /^(?:async\s+)?(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let|var)\s+([A-Za-z_$][\w$]*))/gm;
const SCRIPT_OPEN = /<script(?![^>]*\bsrc=)[^>]*>\s*$/i;
const SCRIPT_CLOSE = /^\s*<\/script>/i;

/**
 * Keeps the markup lines as blank lines so that coverage line numbers still
 * match the original HTML file.
 */
function extractInlineScripts(html) {
    const out = [];
    let block = null;

    html.split('\n').forEach(line => {
        if (block === null) {
            out.push('');
            if (SCRIPT_OPEN.test(line)) {
                block = { lines: [] };
            }
        } else if (SCRIPT_CLOSE.test(line)) {
            dedent(block.lines.join('\n')).split('\n').forEach(l => out.push(l));
            out.push('');
            block = null;
        } else {
            block.lines.push(line);
        }
    });

    return out.join('\n');
}

function dedent(code) {
    const lines = code.split('\n');
    const indents = lines
        .filter(line => line.trim() !== '')
        .map(line => line.match(/^[ \t]*/)[0].length);
    const shortest = indents.length ? Math.min(...indents) : 0;
    return lines.map(line => line.slice(shortest)).join('\n');
}

function topLevelNames(code) {
    const names = new Set();
    let match;
    TOP_LEVEL_DECLARATION.lastIndex = 0;
    while ((match = TOP_LEVEL_DECLARATION.exec(code)) !== null) {
        names.add(match[1] || match[2]);
    }
    return [...names];
}

module.exports = {
    process(sourceText, sourcePath) {
        const script = sourcePath.endsWith('.html')
            ? extractInlineScripts(sourceText)
            : sourceText;
        const accessors = topLevelNames(script)
            .map(name => `get ${name}() { return ${name}; }`)
            .join(',\n    ');

        return {
            code: `${script}\n;/* istanbul ignore next */\nmodule.exports = {\n    ${accessors}\n};\n`
        };
    }
};
