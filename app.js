/* Notybook — lee news.json (o news.en.json en /en/) y dibuja el sitio.
   Para publicar noticias nuevas solo hay que editar esos archivos. */

(function () {
    'use strict';

    const vista = document.getElementById('vista');
    const estado = document.getElementById('estado');
    const navList = document.getElementById('navList');
    const footerLinks = document.getElementById('footerLinks');
    const buscador = document.getElementById('buscador');

    let datos = { site: {}, categories: [], news: [] };
    let consulta = '';

    // ---------- idioma ----------
    // La página en español es la raíz; la inglesa vive en /en/. Ambas usan este archivo.

    const idioma = document.documentElement.lang === 'en' ? 'en' : 'es';
    const archivoNoticias = (document.currentScript && document.currentScript.dataset.news) || 'news.json';
    const TEXTOS = {
        es: {
            fuente: 'Fuente', fuentePrefijo: 'Fuente: ',
            sinNoticias: 'Todavía no hay noticias.',
            recientes: 'Lo más reciente',
            vacio: 'No hay noticias que mostrar aquí.',
            volver: '← Volver a la portada',
            fuenteOriginal: 'Fuente original',
            leerOriginal: ' — leer la publicación original ↗',
            sinEnlace: 'Sin enlace',
            temas: 'Temas',
            masSeccion: 'Más en esta sección',
            resultados: q => 'Resultados para «' + q + '»',
            encontradas: n => n + (n === 1 ? ' noticia encontrada.' : ' noticias encontradas.'),
            busqueda: 'Búsqueda',
            noEncontrada: 'Página no encontrada',
            noEncontradaDesc: 'El enlace no corresponde a ninguna noticia o sección.',
            actualizado: 'Actualizado: ',
            portada: 'Portada',
            errorCarga: 'No se pudo cargar ',
            errorLocal: 'Abre el sitio desde un servidor local, por ejemplo: python3 -m http.server',
            errorJson: 'Revisa que el archivo exista y que sea JSON válido.'
        },
        en: {
            fuente: 'Source', fuentePrefijo: 'Source: ',
            sinNoticias: 'There are no stories yet.',
            recientes: 'Latest',
            vacio: 'There are no stories to show here.',
            volver: '← Back to the front page',
            fuenteOriginal: 'Original source',
            leerOriginal: ' — read the original publication ↗',
            sinEnlace: 'No link',
            temas: 'Topics',
            masSeccion: 'More in this section',
            resultados: q => 'Results for “' + q + '”',
            encontradas: n => n + (n === 1 ? ' story found.' : ' stories found.'),
            busqueda: 'Search',
            noEncontrada: 'Page not found',
            noEncontradaDesc: 'The link does not match any story or section.',
            actualizado: 'Updated: ',
            portada: 'Front page',
            errorCarga: 'Could not load ',
            errorLocal: 'Open the site from a local server, for example: python3 -m http.server',
            errorJson: 'Check that the file exists and is valid JSON.'
        }
    };
    const T = TEXTOS[idioma];

    // Los botones ES/EN conservan la ruta (#/…) y recuerdan la elección.
    document.querySelectorAll('.languages a').forEach(link => {
        const destino = new URL(link.href);
        if (location.protocol !== 'file:') destino.pathname = destino.pathname.replace(/index\.html$/, '');
        destino.search = location.search;
        if (link.lang === 'es') destino.searchParams.set('lang', 'es');
        const sincronizar = () => {
            destino.hash = location.hash;
            link.href = destino.href;
        };
        sincronizar();
        window.addEventListener('hashchange', sincronizar);
        link.addEventListener('click', evento => {
            try { localStorage.setItem('umy.language', link.lang); } catch (e) {}
            if (link.lang === idioma) evento.preventDefault();
        });
    });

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
        return d.toLocaleDateString(idioma, largo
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
        const nombre = (n.source && n.source.name) || T.fuente;
        return url
            ? el('a', { class: 'fuente', href: url, target: '_blank', rel: 'noopener noreferrer', text: nombre })
            : el('span', { text: nombre });
    }

    function meta(n) {
        return el('div', { class: 'meta' },
            el('time', { datetime: n.date, text: fecha(n.date) }),
            el('span', { class: 'sep', 'aria-hidden': 'true', text: '|' }),
            el('span', {}, T.fuentePrefijo, enlaceFuente(n)));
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
        if (!notas.length) return el('p', { class: 'vacio', text: T.sinNoticias });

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
                    el('h2', { class: 'lateral-titulo', text: T.recientes }),
                    laterales.map(breve))),
            rejilla(resto.slice(4))
        ];
    }

    function vistaLista(titulo, descripcion, notas) {
        return [
            el('header', { class: 'seccion-cabecera' },
                el('h1', { text: titulo }),
                descripcion ? el('p', { text: descripcion }) : null),
            notas.length ? rejilla(notas) : el('p', { class: 'vacio', text: T.vacio })
        ];
    }

    function vistaArticulo(n) {
        const url = n.source && urlSegura(n.source.url);
        const parrafos = Array.isArray(n.body) && n.body.length ? n.body : [];
        const relacionadas = datos.news.filter(o => o !== n && o.category === n.category).slice(0, 3);

        return [
            el('article', { class: 'articulo' },
                el('a', { class: 'volver', href: '#/', text: T.volver }),
                el('div', {}, etiqueta(n)),
                el('h1', { text: n.title }),
                el('p', { class: 'entradilla', text: n.summary }),
                meta(n),
                imagen(n),
                parrafos.length ? el('div', { class: 'cuerpo' }, parrafos.map(p => el('p', { text: p }))) : null,
                el('div', { class: 'caja-fuente' },
                    el('strong', { text: T.fuenteOriginal }),
                    url
                        ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: (n.source.name || T.fuente) + T.leerOriginal })
                        : el('span', { text: (n.source && n.source.name) || T.sinEnlace }),
                    n.source && n.source.note ? el('p', { text: n.source.note }) : null),
                Array.isArray(n.tags) && n.tags.length
                    ? el('ul', { class: 'tags', 'aria-label': T.temas }, n.tags.map(t => el('li', { text: t })))
                    : null),
            relacionadas.length
                ? el('section', { class: 'relacionadas' },
                    el('h2', { class: 'lateral-titulo', text: T.masSeccion }),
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
            contenido = vistaLista(T.resultados(consulta), T.encontradas(hallados.length), hallados);
            titulo = T.busqueda;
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
                contenido = vistaLista(T.noEncontrada, T.noEncontradaDesc, []);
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
        // Umami no detecta la navegación por #/…; se registra cada cambio como una visita.
        if (window.umami) {
            window.umami.track(props => ({ ...props, url: location.pathname + location.hash, title: document.title }));
        }
    }

    // ---------- arranque ----------

    function montarEstructura() {
        const s = datos.site;
        if (s.name) {
            document.getElementById('siteName').textContent = s.name;
            document.querySelector('.footer-brand').textContent = s.name;
        }
        if (s.tagline) document.getElementById('siteTagline').textContent = s.tagline;
        if (s.updated) document.getElementById('actualizado').textContent = T.actualizado + fecha(s.updated);

        const secciones = [{ id: '', label: T.portada, href: '#/' }]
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
            new Date().toLocaleDateString(idioma, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

        try {
            const resp = await fetch(archivoNoticias, { cache: 'no-store' });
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
                T.errorCarga, el('code', { text: archivoNoticias }), ' (' + err.message + '). ',
                location.protocol === 'file:' ? T.errorLocal : T.errorJson);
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
