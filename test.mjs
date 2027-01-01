// Regenera las páginas y comprueba idioma, enlaces y noticias. Uso: node test.mjs
import './build.mjs';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function visit(lang, languages, preference, query = '?ref=test') {
    const path = lang === 'en' ? 'en/' : '';
    const html = readFileSync(path + 'index.html', 'utf8');
    assert.ok(html.includes('<html lang="' + lang + '">'));
    const active = [...html.matchAll(/<a lang="(es|en)"[^>]*aria-current="page">([^<]+)<\/a>/g)];
    assert.deepEqual(active.map(m => m.slice(1)), [[lang, lang.toUpperCase()]]);
    for (const [, src] of html.matchAll(/(?:src|href|data-news)="((?:\.\.\/)?[\w.-]+\.(?:css|js|json))"/g)) {
        assert.ok(existsSync(path + src), path + src);
    }
    const location = new URL('https://example.org/site/' + path + query + '#/seccion/ia-fisica');
    let redirect;
    location.replace = href => redirect = new URL(href, location).href;
    const context = {
        URL, location, navigator: {languages}, document: {documentElement: {lang}},
        localStorage: {getItem() { if (preference === false) throw Error(); return preference; }},
        history: {replaceState(_, __, url) { location.href = url.href; }}
    };
    const [detect] = Array.from(html.matchAll(/<script>([^]*?)<\/script>/g), m => m[1]);
    runInNewContext(detect, context);
    return redirect;
}

const english = 'https://example.org/site/en/?ref=test#/seccion/ia-fisica';
assert.equal(visit('es', ['en-US']), english);
assert.equal(visit('es', ['it']), english);
assert.equal(visit('es', ['fr', 'es-CO']), undefined);
assert.equal(visit('es', ['en'], false, '?lang=es'), undefined);
assert.equal(visit('es', ['en'], 'es'), undefined);
assert.equal(visit('es', ['es'], 'en'), english);
assert.equal(visit('en', ['es']), undefined);

const es = JSON.parse(readFileSync('news.json', 'utf8'));
const en = JSON.parse(readFileSync('news.en.json', 'utf8'));
assert.deepEqual(en.categories.map(c => c.id), es.categories.map(c => c.id));
for (const data of [es, en]) {
    const ids = data.news.map(n => n.id);
    assert.equal(new Set(ids).size, ids.length, 'id repetido');
    assert.equal(data.news.filter(n => n.featured).length, 1, 'debe haber una sola principal');
}
const faltan = es.news.filter(n => !en.news.some(m => m.id === n.id)).map(n => n.id);
if (faltan.length) console.warn('Sin traducir en news.en.json: ' + faltan.join(', '));

const precios = JSON.parse(readFileSync('precios.json', 'utf8'));
assert.match(precios.updated, /^\d{4}-\d{2}-\d{2}$/);
assert.equal(new Set(precios.models.map(m => m.model)).size, precios.models.length, 'modelo repetido');
for (const m of precios.models) {
    assert.ok(m.provider && ['us', 'cn'].includes(m.country), m.model);
    assert.ok(m.input > 0 && m.output > 0, m.model + ': precio');
    for (const k of ['cached', 'context']) assert.ok(m[k] === null || m[k] > 0, m.model + ': ' + k);
    assert.match(m.source, /^https?:\/\//, m.model);
    if (m.note) assert.ok(m.note.es && m.note.en, m.model + ': nota sin traducir');
}
console.log('ES / EN OK');
