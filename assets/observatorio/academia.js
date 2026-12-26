async function observatorio() {
  'use strict';

  const $ = (s) => document.getElementById(s),
    map = $('map'),
    sky = $('sky'),
    app = $('app'),
    drawer = $('drawer'),
    content = $('content'),
    root = document.documentElement;
  const assets = '/assets/observatorio/',
    figs = [
      {
        nombre: 'lyra',
        titulo: 'Lyra \u00b7 La creaci\u00f3n',
        viewBox: '0 0 180 135',
        trazos: ['M38 18L78 43L110 75L92 116L58 96L78 43'],
        nodos: [
          { x: 38, y: 18, r: 4.3, core: true },
          { x: 78, y: 43, r: 2 },
          { x: 110, y: 75, r: 2 },
          { x: 92, y: 116, r: 1.8 },
          { x: 58, y: 96, r: 1.8 },
        ],
      },
      {
        nombre: 'gemini',
        titulo: 'Gemini \u00b7 Dos voces',
        viewBox: '0 0 180 135',
        trazos: [
          'M42 19L60 43L66 73L54 108',
          'M66 73L34 88',
          'M60 43L102 48L116 79L123 111',
          'M116 79L146 93',
          'M102 48L127 29',
          'M102 48L87 20',
        ],
        nodos: [
          { x: 42, y: 19, r: 3.7, core: true },
          { x: 60, y: 43, r: 2 },
          { x: 66, y: 73, r: 1.8 },
          { x: 54, y: 108, r: 1.5 },
          { x: 34, y: 88, r: 1.2 },
          { x: 102, y: 48, r: 3.3, core: true },
          { x: 116, y: 79, r: 1.8 },
          { x: 123, y: 111, r: 1.5 },
          { x: 146, y: 93, r: 1.2 },
          { x: 127, y: 29, r: 1.5 },
          { x: 87, y: 20, r: 1.3 },
        ],
      },
    ],
    textures = Array.from({ length: 6 }, (_, i) => assets + 'mundo-' + i + '.webp');
  const names = [
      'Inteligencia artificial',
      'Redes sociales',
      'Ventas',
      'Conversación',
      'Inglés básico',
      'Día a día',
    ],
    programs = ['De tu Mente al Mundo', '¡Hablemos Inglés!'],
    stars = ['Lyra', 'Gemini'],
    colors = ['#e8a13c', '#ea4a63'],
    desc = [
      'Diseña con tu marca, escribe guiones y edita tus videos con IA.',
      'Si vas a publicar por primera vez, empieza en Básico. Si ya tienes una cuenta, puedes ir directo a tu nivel.',
      'Practica cómo iniciar una conversación con un cliente y cuándo volver a escribirle.',
      'Practica cómo presentarte y contarle a alguien qué te gusta hacer.',
      'Ensaya frases para una junta, una fiesta o un viaje.',
      '¿Qué dirías al llegar a la farmacia o al contestar el teléfono? Elige una situación.',
    ];
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1,
    paused = preference.matches,
    active = [],
    done = new Set(),
    stored = true,
    last = '',
    prior = null;
  async function catalogo() {
    const [dt, en] = await Promise.all(
      ['dtmm', 'ingles'].map(async (curso) => {
        const reply = await fetch('/' + curso + '/clases.json');
        if (!reply.ok) throw Error('Catálogo no disponible');
        return reply.json();
      }),
    );
    const intros = {
      'video-con-codigo-1':
        'Convierte una página web en un video. La guía incluye el pedido inicial y los pasos para preparar tu equipo.',
      'mi-espacio-de-trabajo':
        'Conecta tu asistente a Notion y Drive para trabajar con tus propios documentos.',
      'tu-asistente-con-tu-voz-3':
        'Prepara un documento con ejemplos de cómo escribes y las frases que nunca usarías.',
      'tu-marca-en-claude-design-4':
        '¿Cómo pasas del logo de Lumiku a un carrusel de tela, botones e hilo? Prueba los tres prompts con tu marca.',
      'tu-video-empieza-en-el-guion-5':
        'Escribe el guion y decide qué tiene que verse en cada escena. Compara dos versiones del mismo video.',
      'claude-como-editor-6':
        'Revisa los cortes, los silencios y las animaciones de una toma editada con Claude. En el minuto 4:31 comienza la comparación.',
    };
    const notes = {},
      data = Array.from({ length: 6 }, () => []);
    function add(c, n, group = '') {
      if (!c?.deck) return;
      const base = n < 3 ? '/dtmm/' : '/ingles/';
      const title = c.titulo
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/ \./g, '.')
        .trim();
      const video = n < 3 && c.grabaciones?.some((g) => g.url);
      data[n].push({
        id: c.id,
        t: title,
        url: base + c.deck,
        v: video ? base + 'repaso.html?id=' + encodeURIComponent(c.id) : '',
        group,
      });
      notes[c.id] = [
        intros[c.id] || c.resumen || title,
        (c.recursos || []).map((r) => ({ titulo: r.titulo, url: base + r.url })),
      ];
    }
    const levels = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' };
    for (const row of dt.filas) {
      for (const c of row.clases) add(c, row.id === 'ventas' ? 2 : levels[row.id] ? 1 : 0, levels[row.id]);
    }
    add(dt.destacado, 2, 'Masterclass');
    for (const row of en.filas)
      for (const c of row.clases) add(c, row.id === 'sesiones' ? 3 : row.id === 'basico' ? 4 : 5);
    return { data, notes };
  }
  const { data, notes } = await catalogo();
  const cursos = ['dtmm', 'ingles'];
  const cursoDe = (id) => cursos[data.findIndex((d) => d.some((c) => c.id === id)) < 3 ? 0 : 1];
  const ultimaPorCurso = {};
  stored = Progreso.disponible();
  async function hydrate() {
    if (!stored) return;
    const records = await Promise.all(cursos.map((id) => Progreso.delCurso(id)));
    done = new Set();
    records.forEach((r, i) => {
      ultimaPorCurso[cursos[i]] = r.ultima;
      for (const [id, c] of Object.entries(r.clases)) if (c.estado === 'visto') done.add(id);
    });
  }
  await hydrate();
  try {
    last = localStorage.getItem('lrdl-ultimo') || '';
  } catch {}
  function save(id) {
    if (id) Progreso.marcar(cursoDe(id), id, done.has(id) ? 'visto' : 'nuevo');
    else if (last && !done.has(last)) Progreso.marcar(cursoDe(last), last, 'curso');
    try {
      localStorage.setItem('lrdl-ultimo', last);
    } catch {}
  }

  const icon = (p) => '<svg viewBox="0 0 24 24">' + p + '</svg>';
  function motion() {
    app.dataset.mode = paused ? 'off' : 'on';
    const m = $('motion');
    m.title = paused ? 'Activar movimiento' : 'Desactivar movimiento';
    m.setAttribute('aria-label', m.title);
    m.innerHTML = icon(
      paused ? '<path d="m7 4 13 8-13 8z"/>' : '<path d="M8 4v16M16 4v16" stroke-width="3"/>',
    );
    if (paused) {
      active.forEach((a) => a.cancel());
      sky.style.transition = 'none';
      sky.style.translate = '0 0';
    }
  }
  preference.addEventListener('change', (e) => {
    paused = e.matches;
    motion();
  });
  $('motion').onclick = () => {
    paused = !paused;
    motion();
  };
  motion();
  function animate(el, frames, ms, delay = 0, ease = 'cubic-bezier(.45,0,.15,1)') {
    if (paused) return;
    const anim = el.animate(frames, { duration: ms, delay, easing: ease, fill: 'backwards' });
    active.push(anim);
    anim.onfinish = anim.oncancel = () => (active = active.filter((a) => a !== anim));
  }
  function chart() {
    let w = app.clientWidth,
      h = app.clientHeight,
      markup = '',
      r = Math.max(w * 0.58, h * 0.75);
    for (let i = -3; i < 5; i++)
      markup +=
        '<ellipse cx="' +
        w * 0.48 +
        '" cy="' +
        h * 1.36 +
        '" rx="' +
        (r + i * w * 0.087) +
        '" ry="' +
        h * (0.89 + i * 0.105) +
        '"/>';
    for (let i = -6; i < 7; i++)
      markup += '<path d="M' + w * (0.5 + i * 0.1) + ' 0 L' + w * (0.5 + i * 0.17) + ' ' + h + '"/>';
    for (let side of [1, -1])
      for (let j = -20; j <= 20; j++) {
        let x = side > 0 ? 0 : w,
          y = h * (0.5 + j * 0.017);
        markup += '<path stroke-opacity=".85" d="M' + x + ' ' + y + 'h' + side * (j % 5 ? 5 : 14) + '"/>';
      }
    $('chart').innerHTML =
      '<g fill="none" stroke="#e4cd85" stroke-width=".7" stroke-opacity=".24">' + markup + '</g>';
  }
  chart();
  window.addEventListener('resize', chart);
  function fig(i) {
    let f = figs[i],
      col = colors[i];
    return (
      '<svg class="figure" viewBox="0 0 180 135" aria-hidden="true"><defs><radialGradient id="halo' +
      i +
      '"><stop stop-color="#fff"/><stop offset=".13" stop-color="' +
      col +
      '" stop-opacity=".85"/><stop offset=".44" stop-color="' +
      col +
      '" stop-opacity=".24"/><stop offset="1" stop-color="' +
      col +
      '" stop-opacity="0"/></radialGradient></defs>' +
      f.trazos.map((t) => '<path class="trace" d="' + t + '"/>').join('') +
      f.trazos
        .slice(0, 1)
        .map((t) => '<path class="senal" pathLength="100" d="' + t + '"/>')
        .join('') +
      f.nodos
        .map((n, j) => {
          let r = n.r * (n.core ? 6 : 4);
          let period = n.core ? (i === 0 ? 5.4 : j === 0 ? 6.7 : 4.9) : 3.6 + ((j * 1.73 + i) % 4);
          let phase = -((j * 2.37 + i * 3.1 + 0.55) % period);
          let pulse =
            'class="' +
            (n.core ? 'primary' : 'secondary') +
            '" style="--periodo:' +
            period +
            's;--fase:' +
            phase +
            's"';

          return (
            '<g ' +
            pulse +
            ' transform="translate(' +
            n.x +
            ' ' +
            n.y +
            ')"><circle class="halo" r="' +
            r +
            '" fill="url(#halo' +
            i +
            ')"/><circle r="' +
            n.r * 2.6 +
            '" stroke="' +
            col +
            '" opacity=".55" stroke-width=".4" fill="none"/><circle class="spark" r="' +
            n.r * 0.76 +
            '"/>' +
            (n.core ? '<path class="ray" fill="#fff9dc" d="M0-21 1-1 15 0 1 1 0 21-1 1-15 0-1-1Z"/>' : '') +
            '</g>'
          );
        })
        .join('') +
      '</svg>'
    );
  }
  const pos = (x, y, mx, my) => 'style="--x:' + x + '%;--y:' + y + '%;--mx:' + mx + '%;--my:' + my + '%"';
  figs.push(
    ...[
      {
        trazos: [
          'M60 28L85 42L115 28',
          'M85 42L85 72L125 95',
          'M155 100L125 95',
          'M85 72L50 108L25 123',
          'M85 72L110 123',
        ],
        nodos: [
          { x: '60', y: '28', r: 2.0, core: false },
          { x: '85', y: '42', r: 4.0, core: true },
          { x: '115', y: '28', r: 2.0, core: false },
          { x: '85', y: '72', r: 2.0, core: false },
          { x: '125', y: '95', r: 2.0, core: false },
          { x: '155', y: '100', r: 1.4, core: false },
          { x: '50', y: '108', r: 1.5, core: false },
          { x: '25', y: '123', r: 1.2, core: false },
          { x: '110', y: '123', r: 1.5, core: false },
        ],
      },
      {
        trazos: ['M27 89L46 53L73 31L103 35L132 57L152 91L165 112'],
        nodos: [
          { x: '27', y: '89', r: 1.5, core: false },
          { x: '46', y: '53', r: 2.0, core: false },
          { x: '73', y: '31', r: 2.3, core: false },
          { x: '103', y: '35', r: 4.0, core: true },
          { x: '132', y: '57', r: 2.0, core: false },
          { x: '152', y: '91', r: 1.8, core: false },
          { x: '165', y: '112', r: 1.3, core: false },
        ],
      },
    ],
  );
  programs.push('DESPEGA', 'Club de Lectura');
  colors.push('#e6a668', '#bf9de8');
  stars.push('Aquila', 'Corona Borealis');
  let side = 0;
  function overview() {
    let points = [
      [18, 62, 41, 29],
      [43, 34, 59, 68],
      [66, 65, 40, 29],
      [86, 31, 58, 68],
    ];
    const notes = [
      'IA, redes sociales y ventas',
      'Conversación e inglés cotidiano',
      'Método y bitácora individual',
      'Lectura guiada',
    ];
    return (
      '<div class="heading"><h1>¿Qué quieres <u>explorar?</u></h1><p>Elige una constelación para empezar.</p></div><div class="sector">' +
      programs
        .map(
          (name, i) =>
            '<button class="target" data-id="' +
            i +
            '" ' +
            pos(...points[i]) +
            '>' +
            fig(i) +
            '<span class="tag">' +
            stars[i] +
            '</span><strong>' +
            name +
            '</strong><small>' +
            notes[i] +
            '</small></button>',
        )
        .join('') +
      '</div><div id="sectors" aria-label="Región del mapa"><button data-side="0">Clases gratuitas</button><button data-side="1">Cuaderno y lectura</button></div>'
    );
  }
  function sector(k, move) {
    const s = $('scene');
    side = k;
    s.dataset.side = k;
    s.querySelectorAll('#sectors button').forEach((b) => {
      b.setAttribute('aria-pressed', Number(b.dataset.side) === k);
      b.onclick = () => {
        if (side !== +b.dataset.side) sector(+b.dataset.side, true);
      };
    });
    if (move) {
      animate(
        s.querySelector('.sector'),
        [
          { opacity: 0.1, transform: 'translateX(' + (k ? 20 : -20) + '%)' },
          { opacity: 1, transform: 'none' },
        ],
        550,
      );
      animate(sky, [{ translate: (k ? 25 : -25) + 'px 0' }, { translate: '0 0' }], 700);
    }
  }
  let startX, startY;
  map.addEventListener(
    'touchstart',
    (e) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true },
  );
  map.addEventListener(
    'touchend',
    (e) => {
      const x = e.changedTouches[0].clientX - startX,
        y = e.changedTouches[0].clientY - startY;
      if (
        innerWidth <= 760 &&
        current === -1 &&
        Math.abs(x) > 60 &&
        Math.abs(x) > Math.abs(y) * 1.5 &&
        side !== (x < 0 ? 1 : 0)
      )
        sector(x < 0 ? 1 : 0, true);
    },
    { passive: true },
  );
  function more(n) {
    drawer.style.setProperty('--accent', colors[n]);
    const heading =
      '<span class="symbol">' +
      fig(n).replaceAll('halo' + n, 'panelHalo' + n) +
      '</span><h2 id="panelTitle">' +
      programs[n] +
      '</h2>';
    if (n === 2)
      show(
        stars[n],
        heading +
          '<p>Descubre los siete pasos de DESPEGA con el caso de Ana, que lleva semanas preparando una clase sin invitar a nadie.</p><a class="extra" href="/despega/">Abrir presentación →</a><br><a class="extra" href="/despega/taller/">Abrir mi bitácora →</a><p>Recorre las 20 diapositivas a tu ritmo. En la bitácora puedes aplicar el método a una decisión propia. Tus respuestas se guardan en este navegador.</p><p>También puedes practicar por tu cuenta con los 20 ejercicios de escritura.</p><a class="extra" href="https://lareddeluz.com/ejercicios/" target="_blank" rel="noopener">Abrir el cuaderno de ejercicios ↗</a><br><a href="https://lareddeluz.com/despega/" target="_blank" rel="noopener">Conocer el método DESPEGA ↗</a>',
      );
    else {
      show(
        stars[n] + ' · Lectura guiada',
        heading +
          '<p>Abre el libro que estás leyendo. Vuelve a la última página que marcaste y lee un párrafo en voz alta.</p><blockquote id="prompt" aria-live="polite"></blockquote><button class="extra" id="another">Otra pregunta →</button><p>Nos reunimos los lunes, miércoles y viernes a las 7:30 a. m. (hora del centro de México).</p><a class="extra" href="https://chat.whatsapp.com/BxRf4AsM93G7DocbbtQGF7" target="_blank" rel="noopener">Unirme al Club de Lectura por WhatsApp ↗</a>',
      );
      let questions = [
          '¿Qué frase subrayarías hoy que ayer habrías dejado pasar?',
          '¿A quién le mandarías esta página? ¿Por qué a esa persona?',
          '¿En qué parte le dirías al autor «ahí sí no estoy de acuerdo»?',
          'Si cerraras el libro ahora, ¿qué imagen te quedaría?',
        ],
        j = 0;
      $('prompt').textContent = questions[0];
      $('another').onclick = () => {
        j = (j + 1) % questions.length;
        $('prompt').textContent = questions[j];
      };
    }
  }
  const tools = [
    ['grammar-grill','Pide algo de comer','Elige un lugar y practica cómo pedir o tomar una orden en inglés.'],
    ['flashcards','Repasa con tarjetas','Intenta recordar una palabra, voltea la tarjeta y decide si quieres volver a verla.'],
    ['100-palabras','Consulta 100 palabras','Busca una palabra, lee cómo se pronuncia y descubre qué significa.'],
  ];
  function practice() {
    prior = $('scene').querySelector('.satellite');
    show('Gemini · ¡Hablemos Inglés!', '<h2 id="panelTitle">¿Qué quieres practicar?</h2>' +
      '<nav class="exercises" aria-label="Ejercicios de inglés">' +
      tools.map(([slug,title,description],i) =>
        '<a href="/ingles/recursos/' + slug + '.html"><span>0'+(i+1)+'</span><div><strong>'+title+' ↗</strong><p>'+description+'</p></div></a>'
      ).join('') + '</nav>');
  }
  function syllabus(i) {
    prior = $('source');
    const section = data.slice(i*3,i*3+3);
    show(stars[i] + ' · Temario','<h2 id="panelTitle">'+programs[i]+'</h2>'+
      (i ? '<a class="practice-link" href="#practica">Ir al satélite de práctica ↗</a>' : '') +
      section.map((lessons,k) => '<h3>'+names[i*3+k]+' · '+lessons.length+'</h3>'+
        lessons.map((c,j) => row(c,j,i*3+k)).join('')).join(''));
  }
  function system(i) {
    let coords = [
      [19, 59, 32, 30],
      [49, 40, 72, 52],
      [79, 65, 32, 77],
    ];
    return (
      '<div class="heading"><h1>' +
      programs[i] +
      '</h1><p>' +
      stars[i] +
      ' · Elige un mundo</p></div><svg class="orbits" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="var(--accent)" opacity=".42" stroke-width=".85" transform="rotate(-8 500 280)"><ellipse cx="510" cy="580" rx="660" ry="375"/><ellipse cx="510" cy="580" rx="686" ry="390" stroke-dasharray="2 8"/><ellipse cx="510" cy="580" rx="840" ry="535" opacity=".5"/></g></svg>' +
      (i ? '<a class="satellite" href="#practica"><img alt="" src="/assets/observatorio/satelite.svg"><span>Practicar inglés ↗</span></a>' : '') +
      coords
        .map((c, j) => {
          let n = i * 3 + j,
            count = data[n].filter((t) => done.has(t.id)).length;
          return (
            '<button class="target world ' +
            (n === 0 || n === 4 ? 'big' : '') +
            '" data-id="' +
            n +
            '" ' +
            pos(...c) +
            '><img class="planet" alt="" src="' +
            textures[n] +
            '"><strong>' +
            names[n] +
            '</strong><small>' +
            (count ? count + ' de ' + data[n].length + ' vistas' : data[n].length + ' clases') +
            '</small></button>'
          );
        })
        .join('')
    );
  }
  function scene(i, instant = false) {
    $('intro')?.remove();
    let old = current;
    current = i;
    root.dataset.constellation = i === 0 ? 'lyra' : i === 1 ? 'gemini' : 'academia';
    root.style.setProperty('--accent', i < 0 ? '#e4cd85' : colors[i]);
    root.style.setProperty('--family', i === 0 ? 'Unbounded' : '"Archivo Black"');
    const prev = $('scene'),
      next = document.createElement('div');
    next.id = 'scene';
    next.className = i < 0 ? 'atlas' : 'system';
    next.innerHTML = i < 0 ? overview() : system(i);
    const at = i < 0 ? old : i,
      phone = innerWidth <= 760;
    const origin = phone ? (at ? '59% 68%' : '41% 29%') : at ? '43% 34%' : '18% 62%';
    if (prev) {
      prev.id = '';
      prev.style.cssText = 'position:absolute;inset:0;pointer-events:none;transform-origin:' + origin;
      prev.inert = true;
      animate(
        prev,
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0, transform: i < 0 ? 'scale(.34)' : 'scale(3.3)' },
        ],
        instant ? 0 : 610,
      );
      if (paused || instant) prev.remove();
      else {
        const retire = () => prev.remove();
        setTimeout(retire, 615);
        prev.getAnimations().forEach((a) => a.addEventListener('cancel', retire));
      }
    }
    map.append(next);
    if (i < 0) sector(side, false);
    const destination =
      i < 0 ? 'scale(1)' : 'scale(1.65) translate(' + (i ? '-12%' : '12%') + ',' + (i ? '6%' : '-5%') + ')';
    const start = getComputedStyle(sky).transform;
    sky.style.transform = destination;
    if (!instant) {
      animate(sky, [{ transform: start }, { transform: destination }], 1100);
      next.style.transformOrigin = origin;
      animate(
        next,
        [
          { opacity: 0, transform: i < 0 ? 'scale(2.6)' : 'scale(.28)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        850,
        180,
      );
      next.querySelectorAll('.trace').forEach((el) => {
        let l = el.getTotalLength();
        animate(
          el,
          [
            { strokeDasharray: l, strokeDashoffset: l },
            { strokeDasharray: l, strokeDashoffset: 0 },
          ],
          900,
          220,
        );
      });
    }
    $('back').hidden = i < 0;
    $('all').hidden = i >= 0;
    $('source').href = i < 0 ? 'https://lareddeluz.com/' : i ? '#temario-ingles' : '#temario-dtmm';
    $('source').target = i < 0 ? '_blank' : '_self';
    $('source').innerHTML = (i < 0 ? 'La Red de Luz' : 'Ver temario') + ' <span>↗</span>';
    next.querySelectorAll('.target').forEach(
      (b) =>
        (b.onclick = () => {
          let n = +b.dataset.id;
          if (i < 0) {
            if (n > 1) more(n);
            else {
              side = 0;
              goto(n);
            }
          } else goWorld(n);
        }),
    );
    if (prev && !instant) {
      let f = next.querySelector('button[data-id="' + old + '"]');
      if (i < 0) f?.focus({ preventScroll: true });
      else $('back').focus({ preventScroll: true });
    }
  }
  function goto(n) {
    location.hash = n < 0 ? 'observatorio' : n ? 'gemini' : 'lyra';
  }
  function route() {
    const n = location.hash.startsWith('#aula-') ? keys.indexOf(location.hash.slice(6)) : -1;
    if (drawer.open) {
      drawer.addEventListener('close', route, { once: true });
      drawer.close();
      return;
    }
    let i = n >= 0 ? Math.floor(n / 3) : ['#lyra','#temario-dtmm'].includes(location.hash) ? 0 : ['#gemini','#practica','#temario-ingles'].includes(location.hash) ? 1 : -1;
    const direct = !$('scene') || current !== i;
    if (direct) scene(i, n >= 0);
    if (location.hash === '#aquila') return more(2);
    if (location.hash === '#practica') return practice();
    if (location.hash.startsWith('#temario-') && i >= 0) return syllabus(i);
    if (n >= 0) openWorld(n, $('scene').querySelector('[data-id="' + n + '"]'));
  }
  window.onhashchange = route;
  $('brand').onclick = $('back').onclick = () => goto(-1);
  let lastMove = 0;
  map.onpointermove = (e) => {
    if (paused || e.pointerType !== 'mouse' || performance.now() - lastMove < 45) return;
    lastMove = performance.now();
    sky.style.transition = 'translate .65s ease-out';
    sky.style.translate =
      (0.5 - e.clientX / innerWidth) * 26 + 'px ' + (0.5 - e.clientY / innerHeight) * 16 + 'px';
  };

  const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  function row(c, j, n) {
    let watched = done.has(c.id);
    return (
      '<div class="row"><span>' +
      String(j + 1).padStart(2, '0') +
      '</span><div><a target="_blank" rel="noopener" data-key="' +
      c.id +
      '" href="' +
      c.url +
      '">' +
      esc(c.t) +
      ' ↗</a><small>' +
      (c.group ? c.group + ' · ' : '') +
      'Presentación</small>' +
      (c.v
        ? '<a class="video" data-key="' +
          c.id +
          '" target="_blank" rel="noopener" href="' +
          c.v +
          '">Ver grabación ↗</a>'
        : '') +
      '</div><button class="done" aria-label="Marcar como vista · ' +
      esc(c.t).replaceAll('"', '&quot;') +
      '" title="Marcar como vista" data-done="' +
      c.id +
      '" aria-pressed="' +
      watched +
      '">' +
      (watched ? '✓' : '') +
      '</button></div>'
    );
  }
  content.onclick = (e) => {
    let key = e.target.closest('[data-key]')?.dataset.key,
      id = e.target.dataset.done;
    if (key) {
      last = key;
      save();
    }
    if (id) {
      if (done.has(id)) done.delete(id);
      else done.add(id);
      save(id);
      e.target.setAttribute('aria-pressed', done.has(id));
      e.target.textContent = done.has(id) ? '✓' : '';
      if (content.querySelector('.test button:last-child[aria-pressed=true]'))
        $('q').dispatchEvent(new Event('input'));
    }
  };
  function show(label, body) {
    $('where').textContent = label;
    content.innerHTML = body;
    drawer.dataset.panelHash = location.hash;
    drawer.showModal();
    drawer.scrollTop = 0;
    animate(
      drawer,
      [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }],
      540,
      prior && innerWidth <= 760 ? 260 : 0,
      'cubic-bezier(.2,.82,.2,1)',
    );
  }
  function openWorld(n, b) {
    prior = b;
    content.dataset.world = n;
    const s = $('scene'),
      r = b.querySelector('img').getBoundingClientRect();
    s.style.transformOrigin =
      r.left + r.width / 2 + 'px ' + (r.top + r.height / 2 - map.getBoundingClientRect().top) + 'px';
    const dx =
        (innerWidth > 760
          ? (innerWidth - (innerWidth <= 1010 ? innerWidth * 0.6 : 580)) / 2
          : innerWidth * 0.5) -
        r.left -
        r.width / 2,
      dy = innerHeight * 0.45 - r.top - r.height / 2;

    if (!paused) {
      s.classList.add('flying');
      b.classList.add('picked');
      const k = innerWidth <= 760 || innerWidth < 1010 ? 1.42 : 2.05;
      const target =
        'translate(' +
        (innerWidth <= 760 ? 0 : dx) +
        'px,' +
        (innerWidth <= 760 ? 0 : dy) +
        'px) scale(' +
        k +
        ')';
      s.style.transform = target;
      animate(s, [{ transform: 'none' }, { transform: target }], 760);
    }
    station(n, b);
  }
  drawer.onclose = () => {
    if (location.hash === '#aquila' && drawer.dataset.panelHash === '#aquila') history.replaceState(null, '', '#observatorio');
    if (location.hash === '#practica' || location.hash.startsWith('#temario-')) {
      if (drawer.dataset.panelHash === location.hash)
        history.replaceState(null,'',current === 1 ? '#gemini' : '#lyra');
    }
    drawer.classList.remove('study');
    drawer.style.removeProperty('--accent');
    if (prior && prior.isConnected) {
      const s = $('scene'),
        tr = s.style.transform;
      s.style.transform = '';
      s.classList.remove('flying');
      prior.classList.remove('picked');
      if (tr) animate(s, [{ transform: tr }, { transform: 'none' }], 680);
      prior.focus({ preventScroll: true });
    }
    prior = null;
    document.querySelectorAll('#scene .world').forEach((b) => {
      let d = data[+b.dataset.id],
        c = d.filter((i) => done.has(i.id)).length;
      b.querySelector('small').textContent = c ? c + ' de ' + d.length + ' vistas' : d.length + ' clases';
    });
  };
  $('close').onclick = () => drawer.close();
  drawer.onclick = (e) => {
    if (e.clientX < drawer.getBoundingClientRect().left) drawer.close();
  };
  const norm = (t) =>
    t
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  function search() {
    let recent = data.flat().find((c) => c.id === last);
    show(
      'Academia · La Red de Luz',
      '<h2 id="panelTitle">Buscar clases</h2>' +
        (recent
          ? '<a target="_blank" rel="noopener" class="resume" href="' +
            recent.url +
            '">Última clase abierta · ' +
            esc(recent.t) +
            ' ↗</a>'
          : '') +
        '<input id="q" type="search" aria-label="Buscar clases o temas" placeholder="Prueba con IA, ventas o inglés"><div class="test"><button aria-pressed="true">Todas</button><button aria-pressed="false">Con video</button><button aria-pressed="false">Sin ver</button></div><div id="results"></div>',
    );
    let filter = 0;
    function refresh() {
      let q = norm($('q').value),
        s = '',
        count = 0;
      data.forEach((d, n) => {
        let items = d.filter((c) => {
          const text = norm(
            [
              c.t,
              c.group,
              names[n],
              programs[Math.floor(n / 3)],
              stars[Math.floor(n / 3)],
              n === 0 ? 'ia diseño guion video' : '',
              n < 3 ? 'dtmm' : 'ingles',
            ].join(' '),
          );
          return (
            (q === 'ia' ? n === 0 || /\bia\b/.test(text) : q.split(/\s+/).every((w) => text.includes(w))) &&
            (filter === 0 || (filter === 1 ? c.v : !done.has(c.id)))
          );
        });
        if (items.length) {
          count += items.length;
          s +=
            '<h3>' + names[n] + ' · ' + items.length + '</h3>' + items.map((c, j) => row(c, j, n)).join('');
        }
      });
      $('results').innerHTML =
        '<p role="status">' +
        (count === 0
          ? 'No hay coincidencias. Prueba otro tema o elige Todas.'
          : count + (count === 1 ? ' clase' : ' clases')) +
        '</p>' +
        s;
    }
    $('q').oninput = refresh;
    content.querySelectorAll('.test button').forEach(
      (b, i) =>
        (b.onclick = () => {
          filter = i;
          content.querySelectorAll('.test button').forEach((x, j) => x.setAttribute('aria-pressed', j === i));
          refresh();
        }),
    );
    refresh();
    $('q').focus();
  }
  $('search').onclick = $('all').onclick = search;
  document.addEventListener('keydown', (e) => {
    if (drawer.open) return;
    if (e.key === 'Escape' && current >= 0) goto(-1);
    if (e.key === '/') {
      e.preventDefault();
      search();
    }
  });
  const shortTitles = {
    'video-con-codigo-1': 'Video con código',
    'mi-espacio-de-trabajo': 'Notion y Drive',
    'tu-asistente-con-tu-voz-3': 'Tu voz',
    'tu-marca-en-claude-design-4': 'Tu marca',
    'tu-video-empieza-en-el-guion-5': 'Guion',
    'claude-como-editor-6': 'Edición',
    'redes-desde-cero-1': 'Tu público',
    'formatos-que-funcionan-2': 'Formatos',
    'cadencia-sostenible-3': 'Frecuencia',
    'tu-primer-post-4': 'Primer post',
    'tu-celular-ya-es-suficiente-5': 'Tu celular',
    'nadie-te-ve-todavia-6': 'Alcance',
    'intermedio-algoritmo-1': 'Algoritmo',
    'avatar-cliente-2': 'Cliente ideal',
    'leer-metricas-3': 'Métricas',
    'crea-tu-carrusel-4': 'Carrusel',
    'te-escribieron-5': 'Respuestas',
    'constancia-sin-quemarte-6': 'Constancia',
    'tu-historia-como-material-7': 'Tu historia',
    'avanzado-conversacion-1': 'Conversación',
    'vender-sin-hartar-2': 'Ventas',
    'automatizar-ia-3': 'Usar IA',
    'conexion-humana-3': 'Conexión',
    'tu-sistema-completo-4': 'Tu sistema',
    'por-que-nadie-te-escribe': 'Guiones',
    'guiones-estrategicos-1': 'Prospectos',
    'creatividad-prospectos-2': 'Seguimiento',
    'seguimiento-sin-incomodar-3': 'Tu mensaje',
    'sesion-1': 'Presentarte',
    'sesion-2': 'Conversar',
    'sesion-3': 'Yo soy',
    'sesion-4': 'Rutina',
    'sesion-5': 'Planes',
    'sesion-6': 'Fiesta',
    'sesion-7': 'Trabajo',
    'sesion-8': 'Viajes',
    'sesion-9': 'Súper',
    'sesion-10': 'Farmacia',
    'sesion-11': 'Teléfono',
    'sesion-12': 'Compras',
    'sesion-13': 'Gasolinera',
  };
  const keys = ['ia', 'redes', 'ventas', 'conversacion', 'basico', 'cotidiano'];
  function goWorld(n) {
    location.hash = 'aula-' + keys[n];
  }
  drawer.addEventListener('cancel', (e) => {
    if (drawer.classList.contains('study')) {
      e.preventDefault();
      goto(current);
    }
  });

  function terrain(canvas, n) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
      premultipliedAlpha: false,
    });
    if (!gl) return null;
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\n' + source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    // A single fullscreen triangle projects the terrain under the SVG coordinates.
    attach(
      gl.VERTEX_SHADER,
      `out vec2 uvp;
 void main(){
  uvp=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(uvp*2.-1.,0.,1.);
 }`,
    );
    attach(
      gl.FRAGMENT_SHADER,
      `precision highp float;
 out vec4 pixel;
 
 in vec2 uvp;
 uniform vec2 size;uniform float r,offset,turn,tilt;uniform vec3 tint;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){
 float t=0.,a=.52;
 for(int i=0;i<7;i++){t+=a*noise(p);a*=.51;p=mat2(1.63,1.24,-1.24,1.63)*p+17.;}return t;}
 void main(){
 vec2 v=vec2((uvp.x-.5)*size.x,offset+r-(1.-uvp.y)*size.y)/r;
 float d=length(v);float sun=exp(-pow(abs(v.x+.32)*3.,2.));
 if(d>1.){pixel=vec4(mix(tint,vec3(1.),.22),(.28+.67*sun)*exp(-48.*(d-1.)));return;}
 float z=sqrt(max(.0,1.-d*d)),y=v.y*cos(tilt)-z*sin(tilt),dep=v.y*sin(tilt)+z*cos(tilt);
 vec2 geo=vec2(atan(v.x,dep)+turn,asin(y));
 vec2 p=geo*4.2+12.;
 float cr=fb(p*.88),e=fb(p*1.68+cr*1.65);
 float h=1.-abs(.95-2.*fb(p*3.4+e*2.+cr));
 float rough=fb(p*14.+vec2(h)*1.4);
 float value=.48*cr+.23*e+.18*h+.11*rough;
 vec3 N=normalize(vec3(-dFdx(cr)*33.,-dFdy(cr)*33.,1.));
 float l=max(0.,dot(N,normalize(vec3(-.65,.75,.06))));
 float haze=pow(d,13.);float lit=clamp(v.y*.86-v.x*.34-.1,.0,1.);
 vec3 rock=mix(vec3(.08,.065,.07),tint*.88+vec3(.09),smoothstep(.29,.82,value));
 vec3 color=vec3(.03,.037,.065)+rock*(.15+.38*l+.52*h)*lit;
 color=mix(color,tint*.8+vec3(.13),haze*(.16+.39*sun));
 color+=pow(d,230.)*(.51*tint+.34)*(1.+sun);
 float contour=abs(fract(14.*cr)-.5);color+=.065*tint*(1.-smoothstep(.008,.07,contour));vec2 grid=abs(fract(geo/vec2(.165,.12)+.5)-.5)/max(fwidth(geo/vec2(.165,.12)),vec2(.001));
 color+=.064*(1.-smoothstep(.15,1.,min(grid.x,grid.y)));
 pixel=vec4(color,1.);}`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc = (name) => gl.getUniformLocation(program, name);
    const locations = ['r', 'offset', 'turn', 'tilt'].map(loc);
    const rgb = [0xfab366, 0x75dae7, 0xff8465, 0xd96172, 0xb5a2ff, 0x7afde0][n];
    gl.uniform3fv(
      loc('tint'),
      [16, 8, 0].map((shift) => Math.pow(((rgb >> shift) & 255) / 255, 2.2)),
    );
    return {
      size(w, h) {
        const scale = Math.min(1.4, devicePixelRatio);
        if (canvas.width !== Math.floor(w * scale) || canvas.height !== Math.floor(h * scale)) {
          canvas.width = w * scale;
          canvas.height = h * scale;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(loc('size'), w, h);
      },
      paint(...values) {
        values.forEach((v, i) => gl.uniform1f(locations[i], v));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose() {
        gl.deleteProgram(program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      },
    };
  }

  function station(n, button) {
    prior = button;
    content.dataset.world = n;
    const lessons = data[n],
      prog = Math.floor(n / 3),
      key = 'lr-aula-' + n;
    let j = 0,
      style = 0,
      frameId,
      engine = null,
      loc = 0;
    const labels = lessons.map((c) => shortTitles[c.id] || c.t);
    const groups = [];
    if (n === 1)
      lessons.forEach((c, i) => {
        if (!i || c.group !== lessons[i - 1].group) groups.push([i, i + 1, c.group]);
        else groups.at(-1)[1] = i + 1;
      });
    else groups.push([0, lessons.length, '']);
    try {
      const id = localStorage.getItem(key) || ultimaPorCurso[cursos[prog]];
      j = id
        ? Math.max(
            0,
            lessons.findIndex((c) => c.id === id),
          )
        : 0;
      style = +(localStorage.getItem('map-class-view') === '1');
    } catch {}
    loc = j;
    drawer.classList.add('study', 'orbital');
    drawer.style.setProperty('--paper', '#0d0b16');
    drawer.style.setProperty('--accent', prog ? '#ff7589' : '#f6c06a');
    const sym = {
      arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
      left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
      map: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3C6 7 6 17 12 21M12 3c6 4 6 14 0 18"/>',
      route:
        '<path d="M7 6h9a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h9"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/>',
      list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
      play: '<path fill="currentColor" stroke="none" d="M6 3 21 12 6 21Z"/>',
      pause: '<path d="M8 5v14M16 5v14" stroke-width="2.4"/>',
      pdf: '<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M12 17v4m-5 0h10"/>',
      check: '<circle cx="12" cy="12" r="9"/>',
      tick: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
      folder: '<path d="M2 6a1 1 0 0 1 1-1h6l2 2h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z"/>',
    };
    const ic = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + sym[k] + '</svg>';
    if (prog) drawer.style.setProperty('--headline', '"Archivo Black",sans-serif');
    else drawer.style.removeProperty('--headline');
    $('where').innerHTML =
      `<div class="crumbs"><button id="toSky" aria-label="Volver al observatorio"><img alt="" src="${$('brand').querySelector('img').src}"><span>Observatorio</span></button><i></i><button id="toMap" aria-label="Volver a ${stars[prog]}">${ic('left')}<span>${stars[prog]}</span></button><i></i>${names[n]}</div><div class="rightbar"><div id="modebar" aria-label="Vista del curso"><button title="Superficie" aria-label="Superficie">${ic('map')}<span>Superficie</span></button><button title="Plano de ruta" aria-label="Plano de ruta">${ic('route')}<span>Plano de ruta</span></button></div><button id="freeze"></button></div>`;
    $('toMap').onclick = () => goto(prog);
    $('toSky').onclick = () => goto(-1);
    content.innerHTML = `
 <div id="stage"><div id="cosmos"></div><div id="blue"></div><img alt="" id="flat"><canvas id="engine" aria-hidden="true"></canvas>
 <svg id="routes" aria-hidden="true"></svg><div id="stations"></div><div id="groups"></div><span id="legend" hidden></span></div>
 <div id="orbbody"><div class="controls"><div class="classinfo"><span id="counter"></span><div id="ticks" aria-hidden="true"></div></div><div class="pager"><button id="prev" aria-label="Clase anterior">${ic('left')}</button><button id="toggle" aria-expanded="false" aria-controls="outline">${ic('list')}Temario</button><button id="forward" aria-label="Clase siguiente">${ic('arrow')}</button></div></div><div id="outline" hidden></div><div id="routeInfo" class="planInfo" hidden></div><div id="activeLesson" aria-live="polite"></div>
 <div class="navline"><small id="saved"></small><button id="fwd">Siguiente clase →</button></div></div>`;
    $('cosmos').style.backgroundImage = getComputedStyle(sky).backgroundImage;
    $('flat').src = textures[n];
    drawer.setAttribute('aria-labelledby', 'lessonTitle');
    drawer.dataset.panelHash = location.hash;
    drawer.showModal();
    drawer.scrollTop = 0;
    const stage = $('stage'),
      canvas = $('engine'),
      outline = $('outline'),
      stations = $('stations'),
      routes = $('routes');
    try {
      engine = terrain(canvas, n);
    } catch (e) {
      console.warn('Vista estática', e);
    }
    $('flat').hidden = !!engine;
    let w,
      h,
      mobile,
      rad,
      off,
      step = 0.33,
      base,
      tilt;
    const pins = lessons.map((c, k) => {
      const b = document.createElement('button');
      b.className = 'pin';
      b.setAttribute('aria-label', 'Clase ' + (k + 1) + ' · ' + c.t);
      b.title = c.t;
      b.onclick = () => select(k, true);
      stations.appendChild(b);
      return b;
    });
    function group() {
      return groups.find(([a, b]) => j >= a && j < b);
    }
    function markers() {
      const selected = lessons[j],
        info = notes[selected.id],
        panel = $('routeInfo');
      panel.hidden = !style;
      panel.innerHTML =
        '<strong>' +
        esc(selected.group || names[n]) +
        ' · ' +
        (selected.v ? 'Video y presentación' : 'Presentación') +
        ' · ' +
        (done.has(selected.id) ? 'Vista' : 'Pendiente') +
        '</strong>' +
        (info[1].length
          ? 'Incluye ' + info[1].map((r) => esc(r.titulo)).join(' · ')
          : 'La práctica está en la presentación.');

      let [a, b] = group();
      pins.forEach((el, k) => {
        const c = lessons[k],
          res = notes[c.id][1].length;
        el.dataset.viewed = done.has(c.id);
        el.setAttribute('aria-current', k === j);
        el.innerHTML =
          '<b>' +
          String(k + 1).padStart(2, '0') +
          '</b><span class="pname">' +
          esc(labels[k]) +
          (style
            ? '<i>' +
              (c.v ? 'Video · ' : '') +
              (res ? res + (res === 1 ? ' recurso' : ' recursos') : 'Presentación') +
              '</i>'
            : '') +
          '</span>';
      });
      $('groups').replaceChildren();
      if (groups.length > 1)
        groups.forEach(([k, end, t]) => {
          const el = document.createElement('button');
          el.textContent = t;
          el.setAttribute('aria-pressed', a === k);
          el.onclick = () => select(k, true);
          $('groups').appendChild(el);
        });
      $('legend').textContent = style
        ? '✓ Vista · ' + (b - a) + ' clases'
        : lessons.some((c) => done.has(c.id))
          ? '✓ Vista'
          : 'Elige un punto';
      stage.style.setProperty('--planH', Math.max(278, 106 + (b - a) * 53) + 'px');
    }
    function position(k) {
      let lat = Math.sin(k * 2.37 + 0.7) * 0.051 + Math.sin(k * 0.9) * 0.017;
      const lon = (k - loc) * step;
      let x = rad * Math.cos(lat) * Math.sin(lon);
      let y =
        off + rad * (1 - Math.sin(tilt) * Math.cos(lon) * Math.cos(lat) - Math.cos(tilt) * Math.sin(lat));
      return [w * 0.5 + x, y];
    }
    function paint() {
      const [a, b] = group(),
        count = b - a;
      let paths = '';
      const path = (d, stroke, sw = 1, more = '') =>
        '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" ' + more + '/>';
      if (!style) {
        tilt =
          Math.asin(1 - (h * 0.45 - off) / rad) -
          Math.sin(loc * 2.37 + 0.7) * 0.051 -
          Math.sin(loc * 0.9) * 0.017;
        if (engine) engine.paint(rad, off, loc * step, tilt);
        else $('flat').style.transform = 'rotate(' + -loc * step + 'rad)';
      }
      let points = [];
      const cols = count > 3 ? Math.ceil(count / 2) : count;
      for (let k = 0; k < lessons.length; k++) {
        const el = pins[k],
          u = k - a,
          row = Math.floor(u / cols),
          col = row ? cols - 1 - (u % cols) : u;
        let x, y;
        if (style) {
          x = mobile ? (u % 3 === 1 ? 62 : 35) : w * (0.5 + (0.77 / (cols - 1)) * (col - (cols - 1) / 2));
          y = mobile ? 70 + 53 * u : count <= 3 ? h * 0.43 : h * (row ? 0.6 : 0.229);
        } else [x, y] = position(k);
        let visible = style
          ? k >= a && k < b
          : Math.abs(k - loc) < (mobile ? 1.59 : 2.62) &&
            x > (mobile ? w * 0.105 : 72) &&
            x < w - (mobile ? w * 0.105 : 72) &&
            y < h - 59;
        el.hidden = !visible;
        if (visible) {
          el.style.left = x + 'px';
          el.style.top = y + 'px';
          el.lastChild.classList.toggle('up', !style && (y > h * 0.53 || (k !== j && y > h * 0.45)));
          el.style.opacity = style ? 1 : Math.max(0.3, Math.min(1, (Math.min(x, w - x) / w - 0.08) * 12));
          if (k === j)
            paths +=
              '<circle cx="' +
              x +
              '" cy="' +
              y +
              '" r="30" fill="none" stroke="var(--tone)" stroke-opacity=".7" stroke-dasharray="2 5"/>';
        }
        if (style && k >= a && k < b) points.push([x, y]);
      }
      if (style) {
        for (let i = 1; i < points.length; i++) {
          let [x, y] = points[i - 1],
            [X, Y] = points[i];
          let d = 'M' + x + ' ' + y;
          if (mobile) d += 'V' + (y + 13) + ' L' + X + ' ' + (Y - 13) + 'V' + Y;
          else if (x === X) d += 'h35 l20 20 V' + (Y - 20) + ' l-20 20 H' + X;
          else d += 'H' + X;
          paths += path(d, done.has(lessons[a + i - 1].id) ? 'var(--tone)' : '#a8c8e1', 1.6);
        }
      } else {
        for (let k = Math.max(0, Math.floor(loc - 6)); k < Math.min(lessons.length - 1, loc + 6); k++) {
          let d = '';
          for (let z = 0; z <= 24; z++) {
            const v = k + z / 24;
            if (Math.abs(v - loc) * step > 1.4) continue;
            const [x, y] = position(v);
            d += (d ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
          }
          if (d)
            paths += path(
              d,
              done.has(lessons[k].id) ? 'var(--tone)' : '#fff0d0',
              1.6,
              done.has(lessons[k].id) ? '' : 'stroke-dasharray="5 5"',
            );
        }
      }
      routes.innerHTML = paths;
    }
    function size() {
      w = stage.clientWidth;
      h = stage.clientHeight;
      mobile = w <= 760;
      rad = mobile ? Math.min(w * 1.12, Math.max(h * 1.22, w * 0.84)) : Math.max(w * 0.59, h * 1.25);
      off = h * 0.145;
      step = Math.asin(Math.min(0.305, (w * (mobile ? 0.31 : 0.169)) / rad));
      if (engine && !style) engine.size(w, h);
      routes.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    }
    function travel(moving) {
      cancelAnimationFrame(frameId);
      size();
      let from = loc,
        begin = performance.now(),
        duration = 620 + Math.min(580, Math.abs(from - j) * 95);
      if (style || paused || !moving) {
        loc = j;
        paint();
        return;
      }
      function tick(t) {
        let u = Math.min(1, Math.max(0, (t - begin) / duration));
        loc = from + (j - from) * u * u * (3 - 2 * u);
        paint();
        if (u < 1) frameId = requestAnimationFrame(tick);
      }
      frameId = requestAnimationFrame(tick);
    }
    function freeze() {
      const x = $('freeze');
      x.innerHTML = ic(paused ? 'play' : 'pause');
      x.title = paused ? 'Activar movimiento' : 'Pausar movimiento';
      x.setAttribute('aria-label', x.title);
      travel(false);
    }
    $('freeze').onclick = () => {
      paused = !paused;
      motion();
      freeze();
    };
    function resize() {
      markers();
      travel(false);
    }
    window.addEventListener('resize', resize);
    preference.addEventListener('change', freeze);
    drawer.addEventListener(
      'close',
      () => {
        cancelAnimationFrame(frameId);
        engine?.dispose();
        window.removeEventListener('resize', resize);
        preference.removeEventListener('change', freeze);
        drawer.classList.remove('orbital');
        drawer.setAttribute('aria-labelledby', 'panelTitle');
      },
      { once: true },
    );
    function mode(k) {
      style = k;
      stage.classList.toggle('plan', !!k);
      try {
        localStorage.setItem('map-class-view', k);
      } catch {}
      document.querySelectorAll('#modebar button').forEach((b, i) => {
        b.setAttribute('aria-pressed', k === i);
        b.onclick = () => mode(i);
      });
      resize();
      animate(stations, [{ opacity: 0.35 }, { opacity: 1 }], 280);
    }
    function toggle() {
      outline.hidden = !outline.hidden;
      $('toggle').innerHTML = ic('list') + (outline.hidden ? 'Temario' : 'Cerrar');
      $('toggle').setAttribute('aria-expanded', !outline.hidden);
      if (!outline.hidden) {
        outline.querySelector('[aria-current=true]').scrollIntoView({ block: 'nearest' });
        outline.querySelector('[aria-current=true]').focus({ preventScroll: true });
      }
    }
    $('toggle').onclick = toggle;
    function status() {
      const c = lessons[j],
        count = lessons.filter((e) => done.has(e.id)).length;
      $('counter').textContent = 'Clase ' + (j + 1) + ' de ' + lessons.length;
      $('ticks').innerHTML = lessons
        .map((c, i) => '<i class="' + (done.has(c.id) ? 'seen ' : '') + (i === j ? 'here' : '') + '"></i>')
        .join('');
      $('mark').innerHTML = done.has(c.id)
        ? ic('tick') + 'Vista · Desmarcar'
        : ic('check') + 'Marcar como vista';
      $('mark').setAttribute('aria-pressed', done.has(c.id));
      $('saved').textContent =
        count + ' de ' + lessons.length + ' vistas' + (stored ? ' en este navegador' : ' en esta sesión');
      markers();
      outline.innerHTML = lessons
        .map(
          (e, k) =>
            '<button aria-current="' +
            (j === k) +
            '"><span>' +
            (done.has(e.id) ? '✓' : k + 1) +
            '</span>' +
            esc(e.t) +
            '</button>',
        )
        .join('');
      Array.from(outline.children).forEach((b, k) => (b.onclick = () => select(k, true)));
    }
    function select(k, move = false) {
      if (k < 0 || k >= lessons.length) return;
      const was = j;
      j = k;
      if (!outline.hidden) toggle();
      const c = lessons[j],
        info = notes[c.id],
        res = info[1];
      try {
        localStorage.setItem(key, c.id);
      } catch {}
      const link = (url, t) =>
        '<a target="_blank" rel="noopener" data-key="' + c.id + '" href="' + url + '">' + t + '</a>';
      $('activeLesson').innerHTML =
        '' +
        '<h2 id="lessonTitle">' +
        esc(c.t) +
        '</h2><p id="synopsis">' +
        esc(info[0]) +
        '</p><div class="orbactions">' +
        (c.v ? link(c.v, ic('play') + 'Ver grabación') : '') +
        link(c.url, ic('pdf') + (c.v ? 'Presentación' : 'Abrir presentación')) +
        '<button id="mark"></button></div>' +
        (res.length
          ? '<details id="resources" class="extras"><summary>' +
            ic('folder') +
            'Materiales de la clase <span>' +
            res.length +
            '</span></summary>' +
            res
              .map((r) =>
                link(
                  r.url,
                  esc(r.titulo) +
                    '<span>' +
                    (r.url.endsWith('.zip') ? 'Descargar ZIP ↓' : 'Abrir ↗') +
                    '</span>',
                ),
              )
              .join('') +
            '</details>'
          : '');
      $('mark').onclick = () => {
        done.has(c.id) ? done.delete(c.id) : done.add(c.id);
        save(c.id);
        status();
        travel(false);
      };
      $('prev').disabled = !j;
      $('forward').disabled = $('fwd').disabled = j === lessons.length - 1;
      $('fwd').textContent = j === lessons.length - 1 ? 'Fin del temario' : 'Siguiente clase →';
      status();
      if (move) {
        travel(true);
        animate(
          $('activeLesson'),
          [
            { opacity: 0.35, transform: 'translateX(' + Math.sign(k - was) * 15 + 'px)' },
            { opacity: 1, transform: 'none' },
          ],
          440,
        );
        drawer.scrollTo({ top: 0, behavior: paused ? 'instant' : 'smooth' });
        if (!pins[j].hidden) pins[j].focus({ preventScroll: true });
      }
    }
    $('prev').onclick = () => select(j - 1, true);
    $('forward').onclick = $('fwd').onclick = () => select(j + 1, true);
    stage.onkeydown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        select(j + (e.key === 'ArrowLeft' ? -1 : 1), true);
      }
    };
    let x, y;
    stage.ontouchstart = (e) => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    };
    stage.ontouchend = (e) => {
      const dx = e.changedTouches[0].clientX - x;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - y) * 1.3)
        select(j + (dx > 0 ? -1 : 1), true);
    };
    const sync = () => {
      status();
      travel(false);
    };
    drawer.addEventListener('progresssync', sync);
    drawer.addEventListener('close', () => drawer.removeEventListener('progresssync', sync), { once: true });
    select(j);
    mode(style);
    freeze();
    animate(
      drawer,
      [
        { opacity: 0, transform: 'scale(.92)' },
        { opacity: 1, transform: 'none' },
      ],
      530,
      230,
    );
  }
  window.addEventListener('storage', async (e) => {
    if (e.key !== 'lrdl.progreso') return;
    await hydrate();
    if (drawer.open) drawer.dispatchEvent(new Event('progresssync'));
    else if (current >= 0) scene(current, true);
  });
  route();
  document.body.classList.add('ready');
}
observatorio().catch((error) => console.error('Observatorio', error));
