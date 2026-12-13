/* Etusivun alkuruutu: välittää hiiren paikan (--mx, --my) ja vierityksen (--sy) CSS:lle.
   Niillä musta aurinko liikahtaa hiukan hiiren mukana ja nimi himmenee alas vieritettäessä.
   Kuvan päällä ei ole liikekerrosta. */
{
  const hero = document.querySelector('.hero');
  if (hero) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let px = 0, py = 0, tx = 0, ty = 0, raf = 0;

    const frame = () => {
      raf = 0;
      px += (tx - px) * .06; py += (ty - py) * .06;
      const sy = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)));
      hero.style.setProperty('--mx', px.toFixed(3));
      hero.style.setProperty('--my', py.toFixed(3));
      hero.style.setProperty('--sy', sy.toFixed(3));
      if (Math.abs(tx - px) > .002 || Math.abs(ty - py) > .002) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    if (!reduce) {
      hero.addEventListener('pointermove', e => {
        tx = (e.clientX / window.innerWidth - .5) * 2;
        ty = (e.clientY / window.innerHeight - .5) * 2;
        kick();
      });
      hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
    }
    window.addEventListener('scroll', kick, { passive: true });
    kick();
  }
}
