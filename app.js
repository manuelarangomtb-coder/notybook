/* Notybook — lee news.json y dibuja el sitio.
   Para publicar noticias nuevas solo hay que editar news.json. */

(function () {
    'use strict';

    const vista = document.getElementById('vista');
    const estado = document.getElementById('estado');
    const navList = document.getElementById('navList');
    const footerLinks = document.getElementById('footerLinks');
    const buscador = document.getElementById('buscador');

    let datos = { site: {}, categories: [], news: [] };
    let consulta = '';

    // ---------- utilidades ----------

    // Crea un elemento. El texto siempre entra como textContent, nunca como HTML.
    function el(tag, attrs, ...hijos) {
        const nodo = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (v === null || v === undefined || v === false) continue;
            if (k === 'class') nodo.className = v;
            else if (k === 'text') nodo.textContent = v;
            else nodo.setAttribute(k, v);
        }
        for (const h of hijos.flat()) {
            if (h === null || h === undefined || h === false) continue;
            nodo.append(h);
        }
        return nodo;
    }

    // Solo se aceptan enlaces http(s); cualquier otra cosa se descarta.
    function urlSegura(url) {
        try {
            const u = new URL(url, location.href);
            return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null;
        } catch (e) {
            return null;
        }
    }

    function fecha(iso, largo) {
        const d = new Date(iso + 'T12:00:00');
        if (isNaN(d)) return iso || '';
        return d.toLocaleDateString('es', largo
            ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
            : { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function normalizar(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    }

    const categoria = id => datos.categories.find(c => c.id === id);
    const enlaceNota = n => '#/noticia/' + encodeURIComponent(n.id);
    const enlaceCat = id => '#/seccion/' + encodeURIComponent(id);

    // ---------- piezas ----------

    function etiqueta(n) {
        const c = categoria(n.category);
        return c ? el('a', { class: 'etiqueta', href: enlaceCat(c.id), text: c.label }) : null;
    }

    function enlaceFuente(n) {
        const url = n.source && urlSegura(n.source.url);
        const nombre = (n.source && n.source.name) || 'Fuente';
        return url
            ? el('a', { class: 'fuente', href: url, target: '_blank', rel: 'noopener noreferrer', text: nombre })
            : el('span', { text: nombre });
    }

    function meta(n) {
        return el('div', { class: 'meta' },
            el('time', { datetime: n.date, text: fecha(n.date) }),
            el('span', { class: 'sep', 'aria-hidden': 'true', text: '|' }),
            el('span', {}, 'Fuente: ', enlaceFuente(n)));
    }

    function imagen(n) {
        const src = n.image && urlSegura(n.image);
        return src ? el('img', { src, alt: '', loading: 'lazy' }) : null;
    }

    function tarjeta(n) {
        return el('article', { class: 'nota' },
            imagen(n),
            etiqueta(n),
            el('h3', {}, el('a', { href: enlaceNota(n), text: n.title })),
            el('p', { class: 'resumen', text: n.summary }),
            meta(n));
    }

    function breve(n) {
        return el('article', { class: 'breve' },
            etiqueta(n),
            el('h3', {}, el('a', { href: enlaceNota(n), text: n.title })),
            meta(n));
    }

    function rejilla(notas) {
        return el('div', { class: 'rejilla' }, notas.map(tarjeta));
    }

    // ---------- vistas ----------

    function vistaPortada() {
        const notas = datos.news;
        if (!notas.length) return el('p', { class: 'vacio', text: 'Todavía no hay noticias en news.json.' });

        const principal = notas.find(n => n.featured) || notas[0];
        const resto = notas.filter(n => n !== principal);
        const laterales = resto.slice(0, 4);

        return [
            el('section', { class: 'portada' },
                el('article', { class: 'principal' },
                    imagen(principal),
                    etiqueta(principal),
                    el('h2', {}, el('a', { href: enlaceNota(principal), text: principal.title })),
                    el('p', { class: 'resumen', text: principal.summary }),
                    meta(principal)),
                el('aside', { class: 'lateral' },
                    el('h2', { class: 'lateral-titulo', text: 'Lo más reciente' }),
                    laterales.map(breve))),
            rejilla(resto.slice(4))
        ];
    }

    function vistaLista(titulo, descripcion, notas) {
        return [
            el('header', { class: 'seccion-cabecera' },
                el('h1', { text: titulo }),
                descripcion ? el('p', { text: descripcion }) : null),
            notas.length ? rejilla(notas) : el('p', { class: 'vacio', text: 'No hay noticias que mostrar aquí.' })
        ];
    }

    function vistaArticulo(n) {
        const url = n.source && urlSegura(n.source.url);
        const parrafos = Array.isArray(n.body) && n.body.length ? n.body : [];
        const relacionadas = datos.news.filter(o => o !== n && o.category === n.category).slice(0, 3);

        return [
            el('article', { class: 'articulo' },
                el('a', { class: 'volver', href: '#/', text: '← Volver a la portada' }),
                el('div', {}, etiqueta(n)),
                el('h1', { text: n.title }),
                el('p', { class: 'entradilla', text: n.summary }),
                meta(n),
                imagen(n),
                parrafos.length ? el('div', { class: 'cuerpo' }, parrafos.map(p => el('p', { text: p }))) : null,
                el('div', { class: 'caja-fuente' },
                    el('strong', { text: 'Fuente original' }),
                    url
                        ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: (n.source.name || 'Fuente') + ' — leer la publicación original ↗' })
                        : el('span', { text: (n.source && n.source.name) || 'Sin enlace' }),
                    n.source && n.source.note ? el('p', { text: n.source.note }) : null),
                Array.isArray(n.tags) && n.tags.length
                    ? el('ul', { class: 'tags', 'aria-label': 'Temas' }, n.tags.map(t => el('li', { text: t })))
                    : null),
            relacionadas.length
                ? el('section', { class: 'relacionadas' },
                    el('h2', { class: 'lateral-titulo', text: 'Más en esta sección' }),
                    relacionadas.map(breve))
                : null
        ];
    }

    // ---------- enrutado ----------

    function ruta() {
        const partes = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
        return { tipo: partes[0] || '', id: partes[1] || '' };
    }

    function dibujar() {
        const r = ruta();
        let contenido;
        let titulo = '';
        let seccionActiva = '';

        if (consulta) {
            const q = normalizar(consulta);
            const hallados = datos.news.filter(n =>
                normalizar([n.title, n.summary, (n.body || []).join(' '), (n.tags || []).join(' '), n.source && n.source.name].join(' ')).includes(q));
            contenido = vistaLista('Resultados para «' + consulta + '»',
                hallados.length + (hallados.length === 1 ? ' noticia encontrada.' : ' noticias encontradas.'), hallados);
            titulo = 'Búsqueda';
            seccionActiva = null;
        } else if (r.tipo === 'noticia') {
            const n = datos.news.find(x => String(x.id) === r.id);
            if (n) {
                contenido = vistaArticulo(n);
                titulo = n.title;
                seccionActiva = n.category;
            }
        } else if (r.tipo === 'seccion') {
            const c = categoria(r.id);
            if (c) {
                contenido = vistaLista(c.label, c.description, datos.news.filter(n => n.category === c.id));
                titulo = c.label;
                seccionActiva = c.id;
            }
        }

        if (!contenido) {
            if (r.tipo) {
                contenido = vistaLista('Página no encontrada', 'El enlace no corresponde a ninguna noticia o sección.', []);
                seccionActiva = null;
            } else {
                contenido = vistaPortada();
            }
        }

        vista.replaceChildren(...[contenido].flat(Infinity).filter(Boolean));

        const nombre = datos.site.name || 'Notybook';
        document.title = titulo ? titulo + ' — ' + nombre : nombre + ' — ' + (datos.site.tagline || '');

        navList.querySelectorAll('a').forEach(a => {
            if (a.dataset.cat === seccionActiva) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
    }

    function alNavegar() {
        if (consulta) { consulta = ''; buscador.value = ''; }
        dibujar();
        window.scrollTo(0, 0);
    }

    // ---------- arranque ----------

    function montarEstructura() {
        const s = datos.site;
        if (s.name) {
            // Si site.accent coincide con el final del nombre, esa parte va resaltada.
            const acento = s.accent && s.name.endsWith(s.accent) ? s.accent : '';
            const base = acento ? s.name.slice(0, -acento.length) : s.name;
            for (const nodo of [document.getElementById('siteName'), document.querySelector('.footer-brand')]) {
                nodo.replaceChildren(base, acento ? el('em', { text: acento }) : '');
            }
        }
        if (s.tagline) document.getElementById('siteTagline').textContent = s.tagline;
        if (s.updated) document.getElementById('actualizado').textContent = 'Actualizado: ' + fecha(s.updated);

        const secciones = [{ id: '', label: 'Portada', href: '#/' }]
            .concat(datos.categories.map(c => ({ id: c.id, label: c.label, href: enlaceCat(c.id) })));

        navList.replaceChildren(...secciones.map(c => {
            const a = el('a', { href: c.href, text: c.label });
            a.dataset.cat = c.id;
            return el('li', {}, a);
        }));
        footerLinks.replaceChildren(...secciones.map(c => el('li', {}, el('a', { href: c.href, text: c.label }))));
    }

    async function iniciar() {
        document.getElementById('fechaHoy').textContent =
            new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

        try {
            const resp = await fetch('news.json', { cache: 'no-store' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const json = await resp.json();
            datos = {
                site: json.site || {},
                categories: Array.isArray(json.categories) ? json.categories : [],
                news: (Array.isArray(json.news) ? json.news : [])
                    .filter(n => n && n.id && n.title)
                    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
            };
        } catch (err) {
            estado.replaceChildren(
                'No se pudo cargar ', el('code', { text: 'news.json' }), ' (' + err.message + '). ',
                location.protocol === 'file:'
                    ? 'Abre el sitio desde un servidor local, por ejemplo: python3 -m http.server'
                    : 'Revisa que el archivo exista y que sea JSON válido.');
            return;
        }

        estado.hidden = true;
        montarEstructura();
        dibujar();

        window.addEventListener('hashchange', alNavegar);
        buscador.addEventListener('input', () => {
            consulta = buscador.value.trim();
            dibujar();
        });
    }

    iniciar();
})();
