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
    let precios = null;
    let consulta = '';

    // ---------- idioma ----------
    // La página en español es la raíz; la inglesa vive en /en/. Ambas usan este archivo.

    const idioma = document.documentElement.lang === 'en' ? 'en' : 'es';
    const archivoNoticias = (document.currentScript && document.currentScript.dataset.news) || 'news.json';
    // Los precios son un solo archivo para los dos idiomas, junto a news.json.
    const archivoPrecios = archivoNoticias.replace(/[^/]*$/, 'precios.json');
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
            errorJson: 'Revisa que el archivo exista y que sea JSON válido.',
            precios: 'Precios',
            preciosTitulo: 'Precios de los modelos',
            preciosDesc: 'Cuánto cuesta usar por API los principales modelos de Estados Unidos y China, en dólares por millón de tokens.',
            preciosError: 'No se pudieron cargar los precios.',
            preciosFecha: f => 'Precios consultados el ' + f + '. Pulsa una columna para ordenar.',
            preciosNota: 'El costo de ejemplo suma un millón de tokens de entrada, sin caché, y 200.000 de salida, repartidos en solicitudes cortas. No incluye impuestos ni descuentos por lotes. Cada modelo divide el texto en tokens a su manera, así que el mismo texto puede costar distinto con tarifas iguales. Un precio menor no indica la calidad del modelo.',
            guia: [
                ['Token', 'Fragmento de texto, a menudo una parte de una palabra. Los modelos cobran por token, y aquí todos los precios son por un millón.'],
                ['Entrada', 'Lo que le envías al modelo: tu pregunta, las instrucciones y los documentos.'],
                ['Entrada en caché', 'Texto que ya enviaste hace poco y el modelo reutiliza, como un documento largo sobre el que haces varias preguntas. Cuesta mucho menos que la entrada normal.'],
                ['Salida', 'Lo que el modelo escribe. Suele ser lo más caro.']
            ],
            unidades: { entrada: 'por 1 millón de tokens', cache: 'por 1 millón de tokens', salida: 'por 1 millón de tokens', ejemplo: '1 millón de entrada + 200.000 de salida', contexto: 'tokens por solicitud' },
            filtro: 'Filtrar por país', todos: 'Todos', paises: { us: 'EE. UU.', cn: 'China' },
            modelo: 'Modelo', pais: 'País', entrada: 'Entrada', cache: 'Entrada en caché', salida: 'Salida',
            contexto: 'Contexto máximo', ejemplo: 'Costo de ejemplo', sinDato: 'Sin dato'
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
            errorJson: 'Check that the file exists and is valid JSON.',
            precios: 'Pricing',
            preciosTitulo: 'Model pricing',
            preciosDesc: 'What it costs to use the main US and Chinese models through their APIs, in dollars per million tokens.',
            preciosError: 'Prices could not be loaded.',
            preciosFecha: f => 'Prices checked on ' + f + '. Select a column to sort.',
            preciosNota: 'The example cost adds up one million input tokens, uncached, and 200,000 output tokens, spread over short requests. It excludes taxes and batch discounts. Each model splits text into tokens its own way, so the same text can cost different amounts at equal rates. A lower price says nothing about model quality.',
            guia: [
                ['Token', 'A fragment of text, often part of a word. Models charge per token, and all prices here are per one million.'],
                ['Input', 'What you send the model: your question, instructions and documents.'],
                ['Cached input', 'Text you sent recently that the model reuses, such as a long document you ask several questions about. It costs much less than normal input.'],
                ['Output', 'What the model writes. It is usually the most expensive part.']
            ],
            unidades: { entrada: 'per 1 million tokens', cache: 'per 1 million tokens', salida: 'per 1 million tokens', ejemplo: '1 million input + 200,000 output', contexto: 'tokens per request' },
            filtro: 'Filter by country', todos: 'All', paises: { us: 'US', cn: 'China' },
            modelo: 'Model', pais: 'Country', entrada: 'Input', cache: 'Cached input', salida: 'Output',
            contexto: 'Maximum context', ejemplo: 'Example cost', sinDato: 'No data'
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

    // ---------- precios ----------

    const numero = v => typeof v === 'number' && isFinite(v);
    const dolares = v => numero(v)
        ? '$' + v.toLocaleString(idioma, { minimumFractionDigits: 2, maximumFractionDigits: 3 }) : null;
    const costoEjemplo = m => m.input + m.output * 0.2;

    const COLUMNAS = [
        { id: 'modelo', valor: m => m.model },
        { id: 'pais', valor: m => T.paises[m.country] || '' },
        { id: 'entrada', valor: m => m.input, texto: dolares },
        { id: 'cache', valor: m => m.cached, texto: dolares },
        { id: 'salida', valor: m => m.output, texto: dolares },
        { id: 'ejemplo', valor: costoEjemplo, texto: dolares },
        { id: 'contexto', valor: m => m.context, texto: v => numero(v) ? v.toLocaleString(idioma) : null }
    ];

    function celda(col, m) {
        if (col.id === 'modelo') {
            const url = urlSegura(m.source);
            return el('th', { scope: 'row' },
                el('span', { class: 'modelo-nombre', text: m.model }),
                url ? el('a', { class: 'fuente', href: url, target: '_blank', rel: 'noopener noreferrer', text: m.provider })
                    : el('span', { text: m.provider }),
                m.note && m.note[idioma] ? el('span', { class: 'modelo-nota', text: m.note[idioma] }) : null);
        }
        const valor = col.valor(m);
        if (!col.texto) return el('td', { text: valor });
        const texto = col.texto(valor);
        return el('td', { class: 'num' }, texto || [
            el('span', { 'aria-hidden': 'true', text: '—' }), el('span', { class: 'visually-hidden', text: T.sinDato })]);
    }

    function vistaPrecios() {
        const cabecera = el('header', { class: 'seccion-cabecera' },
            el('h1', { text: T.preciosTitulo }), el('p', { text: T.preciosDesc }));
        if (!precios) return [cabecera, el('p', { class: 'vacio', text: T.preciosError })];

        let pais = '';
        let orden = COLUMNAS.find(c => c.id === 'ejemplo');
        let sentido = -1;
        const cuerpo = el('tbody');

        const botones = ['', 'us', 'cn'].map(id => {
            const b = el('button', { type: 'button', text: id ? T.paises[id] : T.todos });
            b.addEventListener('click', () => { pais = id; pintar(); });
            return { id, b };
        });
        const titulos = COLUMNAS.map(c => {
            const b = el('button', { type: 'button' },
                el('span', { class: 'columna', text: T[c.id] }),
                T.unidades[c.id] ? el('span', { class: 'unidad', text: T.unidades[c.id] }) : null);
            b.addEventListener('click', () => {
                sentido = orden === c ? -sentido : 1;
                orden = c;
                pintar();
            });
            return { c, th: el('th', { scope: 'col', class: c.texto ? 'num' : null }, b) };
        });

        function comparar(a, b) {
            const x = orden.valor(a), y = orden.valor(b);
            // Los datos que faltan van siempre al final.
            if (orden.texto && !(numero(x) && numero(y))) return numero(y) - numero(x);
            return sentido * (orden.texto ? x - y : String(x).localeCompare(String(y), idioma, { numeric: true }));
        }

        function pintar() {
            botones.forEach(({ id, b }) => b.setAttribute('aria-pressed', String(id === pais)));
            titulos.forEach(({ c, th }) => {
                if (c === orden) th.setAttribute('aria-sort', sentido > 0 ? 'ascending' : 'descending');
                else th.removeAttribute('aria-sort');
            });
            cuerpo.replaceChildren(...precios.models.filter(m => !pais || m.country === pais).sort(comparar)
                .map(m => el('tr', {}, COLUMNAS.map(c => celda(c, m)))));
        }
        pintar();

        return [
            cabecera,
            el('dl', { class: 'guia' }, T.guia.map(([termino, texto]) =>
                el('div', {}, el('dt', { text: termino }), el('dd', { text: texto })))),
            el('div', { class: 'filtros', role: 'group', 'aria-label': T.filtro }, botones.map(x => x.b)),
            el('div', { class: 'tabla-marco', role: 'region', 'aria-label': T.preciosTitulo, tabindex: '0' },
                el('table', { class: 'precios' },
                    el('caption', { text: T.preciosFecha(fecha(precios.updated)) }),
                    el('thead', {}, el('tr', {}, titulos.map(x => x.th))),
                    cuerpo)),
            el('p', { class: 'precios-nota', text: T.preciosNota })
        ];
    }

    async function cargarPrecios() {
        try {
            const resp = await fetch(archivoPrecios, { cache: 'no-store' });
            const json = resp.ok ? await resp.json() : null;
            return json && Array.isArray(json.models) ? json : null;
        } catch (e) {
            return null; // Un fallo aquí no debe impedir leer las noticias.
        }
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
        } else if (r.tipo === 'precios') {
            contenido = vistaPrecios();
            titulo = T.preciosTitulo;
            seccionActiva = 'precios';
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
            .concat(datos.categories.map(c => ({ id: c.id, label: c.label, href: enlaceCat(c.id) })))
            .concat({ id: 'precios', label: T.precios, href: '#/precios' });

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

        const pedidoPrecios = cargarPrecios();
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

        precios = await pedidoPrecios;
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
