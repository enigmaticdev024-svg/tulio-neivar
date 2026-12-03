import { site, scenes, manifesto, links } from '../content.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** "*dim words* bright words" → HTML with .dim spans; \n → <br>. */
export function rich(text) {
  return esc(text)
    .replace(/\*([^*]+)\*/g, '<span class="dim">$1</span>')
    .replace(/\n/g, '<br>');
}

const lines = (arr) => arr.map((l) => `<span class="line">${rich(l)}</span>`).join('');

/** Builds the six scene UI blocks. Order === scene index. */
export function renderScenes(root) {
  const { hero, about, works, manifesto: mf, rings, footer } = scenes;

  root.innerHTML = `
  <header class="scene scene--hero" data-scene="0">
    <h1 class="display split-lines">
      <span class="sr-only">${esc(site.name)} — </span>${lines(hero.lines)}
    </h1>
    <p class="hint">${rich(hero.hint)}</p>
  </header>

  <section class="scene scene--about" data-scene="1">
    <h2 class="display split-lines">${lines(about.lines)}</h2>
    <div>
      <p class="skills split-lines">${rich(about.skills)}</p>
      <p class="meta mono dim">
        <span>${esc(site.location)}</span>
        <span>${esc(site.currentRole)}</span>
        <span>${esc(site.name)} — ${esc(site.role)}</span>
      </p>
    </div>
  </section>

  <section class="scene scene--works" data-scene="2">
    <h2 class="split-lines">${rich(works.title)}</h2>
    <p class="meta mono dim">
      <span class="line">${esc(site.since)}</span>
      <span class="line">${esc(site.experience)}</span>
    </p>
    <button class="cta random-hover" data-open-works>${esc(works.cta)}</button>
  </section>

  <section class="scene scene--manifesto" data-scene="3" aria-label="${esc(mf.title)}">
    ${manifesto
      .map(
        (m, i) => `
      <article class="manifesto__item" data-step="${i}">
        <p class="manifesto__num mono dim">[${i + 1}] ${esc(mf.title)}</p>
        <p class="manifesto__text">${rich(m.text)}</p>
      </article>`,
      )
      .join('')}
    <p class="label mono dim">${esc(site.name)} — ${esc(mf.title)}</p>
  </section>

  <section class="scene scene--rings" data-scene="4">
    <h2 class="display split-lines">${lines(rings.lines)}</h2>
    <ul class="services mono dim">
      ${rings.services.map((s) => `<li>${esc(s)}</li>`).join('')}
    </ul>
  </section>

  <footer class="scene scene--footer" data-scene="5">
    <ul class="footer__links">
      ${links
        .map((l) => {
          const detail = l.detail ? `<span class="footer__detail mono dim">${esc(l.detail)}</span>` : '';
          return l.copy
            ? `<li><button class="random-hover" data-copy="${esc(l.copy)}"><span>${esc(l.label)}</span>${detail}</button></li>`
            : `<li><a class="random-hover" href="${esc(l.href)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span>${detail}</a></li>`;
        })
        .join('')}
    </ul>
    <p class="mono dim">
      <span class="line">${esc(footer.thanks)}</span>
      <span class="line">${esc(footer.credit)}</span>
    </p>
  </footer>`;

  return [...root.querySelectorAll('.scene')];
}
