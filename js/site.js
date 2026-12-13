/* Yhteiset toiminnot: valikko, sivunvaihdot, kuvien esiinnousu, suurennos, projektien esikatselu, kopiointi */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobiilivalikko
  const btn = document.querySelector('.menu-btn');
  if (btn) {
    const setMenu = open => {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Sulje' : 'Valikko';
    };
    btn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false); });
  }

  // Pehmeä häivytys sivulta toiselle
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || reduce || e.defaultPrevented) return;
    const href = a.getAttribute('href') || '';
    if (!/^[\w-]+\.html(#[\w-]*)?$/.test(href) || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(() => { window.location.href = a.href; }, 380);
  });
  window.addEventListener('pageshow', () => document.body.classList.remove('leaving'));

  // Kuvat nousevat esiin vasta ruudun alapuolella; ensimmäinen näkymä on valmis heti
  const rvs = [...document.querySelectorAll('.rv')];
  if ('IntersectionObserver' in window && !reduce) {
    const revealIO = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    rvs.forEach(el => {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('pre'); revealIO.observe(el); }
    });
  }

  // Taustakuvat liikkuvat vieritettäessä hieman hitaammin kuin sivu
  const pars = [...document.querySelectorAll('[data-par]')];
  if (pars.length && !reduce) {
    let parRaf = 0;
    const updPar = () => {
      parRaf = 0;
      const vh = window.innerHeight;
      pars.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const prog = (r.top + r.height / 2 - vh / 2) / (vh + r.height);
        el.style.setProperty('--py', (prog * -0.16 * r.height).toFixed(1) + 'px');
      });
    };
    const reqPar = () => { if (!parRaf) parRaf = requestAnimationFrame(updPar); };
    window.addEventListener('scroll', reqPar, { passive: true });
    window.addEventListener('resize', reqPar);
    updPar();
  }

  // Suurennos kuvasarjoille
  const groups = [...document.querySelectorAll('[data-gallery]')];
  if (groups.length) {
    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Kuvan suurennos');
    lb.innerHTML = '<p class="lb-count"></p><div class="lb-stage"></div>' +
      '<button class="lb-btn lb-prev" type="button" aria-label="Edellinen kuva">&larr;</button>' +
      '<button class="lb-btn lb-next" type="button" aria-label="Seuraava kuva">&rarr;</button>' +
      '<button class="lb-btn lb-close" type="button" aria-label="Sulje suurennos">&times;</button>';
    document.body.append(lb);
    const stage = lb.querySelector('.lb-stage');
    const count = lb.querySelector('.lb-count');
    const closeBtn = lb.querySelector('.lb-close');
    let items = [], idx = 0, lastFocus = null;

    const ratioOf = el => {
      const img = el.querySelector('img');
      if (img && img.naturalWidth) return img.naturalWidth / img.naturalHeight;
      const m = getComputedStyle(el).aspectRatio.match(/([\d.]+)\s*\/\s*([\d.]+)/);
      return m ? m[1] / m[2] : 0.8;
    };
    const show = i => {
      idx = (i + items.length) % items.length;
      const src = items[idx];
      const c = src.cloneNode(true);
      ['tabindex', 'role', 'aria-label'].forEach(k => c.removeAttribute(k));
      c.classList.remove('rv', 'pre', 'in');
      c.querySelectorAll('img').forEach(im => { im.sizes = '100vw'; im.loading = 'eager'; });
      c.style.width = 'min(100%, calc((100svh - 128px) * ' + ratioOf(src).toFixed(4) + '))';
      stage.replaceChildren(c);
      count.textContent = (idx + 1) + ' / ' + items.length;
    };
    const close = () => {
      lb.hidden = true;
      document.body.classList.remove('lb-open');
      if (lastFocus) lastFocus.focus();
    };
    groups.forEach(g => {
      const list = [...g.querySelectorAll('.ph')];
      list.forEach((ph, i) => {
        ph.tabIndex = 0;
        ph.setAttribute('role', 'button');
        ph.setAttribute('aria-label', 'Avaa kuva ' + (i + 1) + ' suurennettuna');
        const open = () => {
          items = list; lastFocus = ph; show(i);
          lb.hidden = false;
          document.body.classList.add('lb-open');
          closeBtn.focus();
        };
        ph.addEventListener('click', open);
        ph.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
    });
    closeBtn.addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target === stage) close(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'ArrowLeft') show(idx - 1);
    });
  }

  // Projektilistan kelluva esikatselu (vain hiirellä)
  const pv = document.querySelector('.pv');
  if (pv && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let x = 0, y = 0, cx = 0, cy = 0, on = false, pvRaf = 0;
    const loop = () => {
      cx += (x - cx) * (reduce ? 1 : .14);
      cy += (y - cy) * (reduce ? 1 : .14);
      pv.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      pvRaf = (on || Math.abs(x - cx) + Math.abs(y - cy) > .5) ? requestAnimationFrame(loop) : 0;
    };
    document.addEventListener('mousemove', e => {
      x = e.clientX + 28;
      y = e.clientY - pv.offsetHeight * .55;
    });
    // Kokoelman oma kuva näytetään esikatselussa, jos rivillä on data-img; muuten pelkkä sävypaikka
    const pvImg = document.createElement('img');
    pvImg.alt = ''; pvImg.hidden = true; pvImg.decoding = 'async';
    pv.appendChild(pvImg);
    document.querySelectorAll('.idx-row').forEach(r => {
      r.addEventListener('mouseenter', () => {
        pv.dataset.tone = r.dataset.tone || 'fog';
        pv.style.setProperty('--r', r.dataset.r || '4/5');
        if (r.dataset.img) {
          pvImg.src = r.dataset.img;
          pvImg.style.objectPosition = r.dataset.pos || '';
          pvImg.hidden = false;
        } else pvImg.hidden = true;
        if (!on) { cx = x; cy = y; }
        on = true;
        pv.classList.add('on');
        if (!pvRaf) pvRaf = requestAnimationFrame(loop);
      });
      r.addEventListener('mouseleave', () => { on = false; pv.classList.remove('on'); });
    });
  }

  // Sähköpostiosoitteen kopiointi
  document.querySelectorAll('[data-copy]').forEach(b => {
    const label = b.textContent;
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        b.textContent = 'Kopioitu';
      } catch (err) {
        b.textContent = 'Kopioi käsin: ' + b.dataset.copy;
      }
      setTimeout(() => { b.textContent = label; }, 2200);
    });
  });

  // Yhteydenottolomake: tarkistaa kentät ja lähettää viestin palvelimelle (laheta.php).
  // Tiedostona avatussa kopiossa ei ole palvelinta, joten silloin avataan sähköpostiohjelma.
  const form = document.querySelector('.cform');
  if (form) {
    const status = form.querySelector('.f-status');
    const btn = form.querySelector('.send');
    const btnHtml = btn.innerHTML;
    const opened = Date.now();
    const checks = {
      nimi: v => v.trim().length > 0,
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
      viesti: v => v.trim().length > 0
    };
    const setError = (el, bad) => {
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      document.getElementById(el.id + '-err').hidden = !bad;
    };
    Object.keys(checks).forEach(name => {
      const el = form.elements[name];
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') setError(el, !checks[name](el.value)); });
      el.addEventListener('blur', () => { if (el.value) setError(el, !checks[name](el.value)); });
    });
    const mailtoUrl = () => {
      const f = form.elements;
      const subject = (f.aihe.value || 'Yhteydenotto') + ' / ' + f.nimi.value.trim();
      const body = f.viesti.value.trim() + '\n\n' + f.nimi.value.trim() + '\n' + f.email.value.trim();
      return 'mailto:' + form.dataset.to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    };
    const say = (text, kind) => {
      status.textContent = text;
      status.className = 'f-status' + (kind ? ' ' + kind : '');
    };
    const fail = text => {
      say(text + ' ', 'bad');
      const a = document.createElement('a');
      a.href = mailtoUrl();
      a.textContent = 'Lähetä sama viesti sähköpostiohjelmallasi';
      status.append(a);
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (btn.disabled) return;
      let first = null;
      Object.keys(checks).forEach(name => {
        const el = form.elements[name];
        const bad = !checks[name](el.value);
        setError(el, bad);
        if (bad && !first) first = el;
      });
      if (first) { say(''); first.focus(); return; }
      // Palvelimen lähetys toimii vain kiiruna.com-palvelimella (ja paikallisessa testissä); muualla, kuten
      // testilinkissä tai tiedostona avatussa kopiossa, avataan sähköpostiohjelma valmiilla viestillä.
      const server = /(^|\.)kiiruna\.com$/.test(location.hostname) || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
      if (!server) {
        say('Sähköpostiohjelmasi avautuu valmiin viestin kanssa. Jos mitään ei tapahdu, kirjoita suoraan osoitteeseen ' + form.dataset.to + '.');
        window.location.href = mailtoUrl();
        return;
      }
      form.elements.kesto.value = String(Math.round((Date.now() - opened) / 1000));
      btn.disabled = true;
      btn.textContent = 'Lähetetään…';
      say('');
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          form.reset();
          say(data.viesti || 'Kiitos viestistäsi!', 'ok');
        } else {
          ((data && data.kentat) || []).forEach(n => { if (checks[n]) setError(form.elements[n], true); });
          fail((data && data.viesti) || 'Viestin lähetys ei onnistunut.');
        }
      } catch (err) {
        fail('Viestin lähetys ei onnistunut, koska yhteys palvelimeen katkesi.');
      }
      btn.disabled = false;
      btn.innerHTML = btnHtml;
      status.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    });
  }
}
