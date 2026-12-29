// Genera index.html (español) y en/index.html (inglés) a partir de
// src/index.html y los textos de src/locales/. Uso: node build.mjs
// Con SITE_URL=https://dominio/ se agregan canonical y hreflang.
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {Script} from 'node:vm';

const template = readFileSync('src/index.html', 'utf8');
const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'};
const escapeHtml = value => value.replace(/[&<>"]/g, c => entities[c]);
let site = null;
if (process.env.SITE_URL) {
    site = new URL(process.env.SITE_URL);
    if (!site.pathname.endsWith('/')) site.pathname += '/';
}

const pages = ['es', 'en'].map(lang => {
    const en = lang === 'en';
    const path = en ? 'en/' : '';
    const translations = JSON.parse(readFileSync('src/locales/' + lang + '.json', 'utf8'));
    const active = ' aria-current="page"';
    const seo = site ? [
        `<link rel="canonical" href="${escapeHtml(new URL(path, site).href)}">`,
        `<link rel="alternate" hreflang="es" href="${escapeHtml(site.href)}">`,
        `<link rel="alternate" hreflang="en" href="${escapeHtml(new URL('en/', site).href)}">`,
        `<link rel="alternate" hreflang="x-default" href="${escapeHtml(site.href)}">`
    ].map(l => '    ' + l + '\n').join('') : '';
    const attributes = {
        lang, root: en ? '../' : '', seo,
        newsFile: en ? 'news.en.json' : 'news.json',
        activeEs: en ? '' : active, activeEn: en ? active : ''
    };
    const html = template.replace(/{{([\w.]+)}}/g, (_, key) => {
        if (Object.hasOwn(attributes, key)) return attributes[key];
        const value = translations[key];
        if (typeof value !== 'string' || !value.trim()) throw Error(lang + ': falta ' + key);
        return escapeHtml(value);
    });
    if (html.includes('{{')) throw Error('Marcador sin resolver en ' + lang);
    for (const [, code] of html.matchAll(/<script>([^]*?)<\/script>/g)) new Script(code);
    return [path + 'index.html', html];
});

mkdirSync('en', {recursive: true});
for (const [file, html] of pages) writeFileSync(file, html);
console.log('Generados: ' + pages.map(p => p[0]).join(', '));
