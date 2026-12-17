import { PointerEvent, useEffect, useState } from 'react';
import { Stage, Chapter } from './Stage';
import { bowlScene } from './scenes/bowl';
import { pourScene } from './scenes/pour';
import { shakeScene } from './scenes/shakes';
import { MENU, ORDER_LINK } from './menu';
import logo from './assets/logo-white.png';
import { SignatureMenu } from './SignatureMenu';

const BOWL: Chapter[] = [
  { from: 0, to: 0.08, kicker: 'The Laban House presents', title: 'Rich. Creamy. Dreamy.', text: 'It begins with an empty bowl. Scroll and make it yours.' },
  { from: 0.08, to: 0.47, kicker: 'Scene one', title: 'The pour', text: 'Silky laban cream and molten chocolate rise to the brim.' },
  { from: 0.47, to: 0.57, kicker: 'Scene two', title: 'The drizzle', text: 'Ribbons of chocolate and white cream, laid across the top.' },
  { from: 0.57, to: 0.77, kicker: 'Scene three', title: 'Fresh strawberries', text: 'Sliced, glazed and dropped into line one by one.' },
  { from: 0.77, to: 1.01, kicker: 'The finish', title: 'Chocolate Kinder', text: 'A shower of pistachio. That is the happiness of The Laban House.' },
];
const POUR: Chapter[] = [
  { from: 0, to: 0.35, kicker: 'THE HOUSE SPECIAL', title: 'A golden surprise.', text: 'A little anticipation before the sweetest reveal.' },
  { from: 0.35, to: 0.76, kicker: 'THE CHOCOLATE MOMENT', title: 'Let the chocolate flow.', text: 'A rich chocolate pour brings the golden creation to life.' },
  { from: 0.76, to: 1.01, kicker: 'THE HOUSE SPECIAL · ₹290', title: 'Cheese Bomb', text: 'A crisp golden exterior, a molten centre and a generous chocolate finish.' },
];
const SHAKES: Chapter[] = [
  { from: 0, to: 0.34, kicker: 'Milk shakes · ₹199', title: 'Strawberry', text: 'Thick, cold and pink, filled right before your eyes.' },
  { from: 0.34, to: 0.5, kicker: 'Milk shakes · ₹199', title: 'Biscoff', text: 'Caramel biscuit swirled through every sip.' },
  { from: 0.5, to: 1.01, kicker: 'Milk shakes · ₹199', title: 'Nutella Brownie', text: 'Crowned with cream, sauce and a brownie bite.' },
];
const GALLERY = [
  ['tray', 'Signature tray'], ['yellowbox', 'Poured to order'], ['handbowl', 'Taste the happiness'],
  ['cakebox', 'Azza Chocola Cake'], ['aseera', 'Aseera drinks'], ['cups', 'To go'],
];

function tilt(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  el.style.setProperty('--rx', `${-y * 14}deg`); el.style.setProperty('--ry', `${x * 16}deg`);
  el.style.setProperty('--gx', `${(x + 0.5) * 100}%`); el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
}
const untilt = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg'); };

export function App() {
  const [tab, setTab] = useState(Object.keys(MENU)[0]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('seen')), { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <>
      <nav>
        <a href="#top" aria-label="The Laban House, top"><img src={logo} alt="The Laban House" /></a>
        <div><a href="#box">Gold box</a><a href="#shakes">Shakes</a><a href="#gallery">Gallery</a><a
  className="pill"
  href="#full-menu"
  onClick={(e) => {
    e.preventDefault();
    document.getElementById("full-menu")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }}
>
  Menu
</a></div>
      </nav>
      <main id="top">
        <Stage id="bowl" scene={bowlScene} chapters={BOWL} length={6} theme="night" fallback="img/filled.jpg">
          <p className="hint">Scroll</p>
        </Stage>
        <section className="signature-scene">
          <div className="signature-copy reveal">
            <span className="signature-kicker">MADE TO BE REMEMBERED</span>
            <h2>Not just dessert.<br /><em>An experience.</em></h2>
            <p>Beautifully layered, generously finished and made to turn every little moment into something special.</p>
            <a href="#menu" className="pill big">Discover our menu</a>
          </div>
          <div className="signature-visual">
            <img src="img/filled.jpg" alt="The Laban House signature Chocolate Kinder dessert" />
            <span className="signature-caption">THE SIGNATURE COLLECTION · THE LABAN HOUSE</span>
          </div>
        </section>

        <Stage id="box" scene={pourScene} chapters={POUR} length={4.6} theme="royal" fallback="img/yellowbox.jpg" />
        <Stage id="shakes" scene={shakeScene} chapters={SHAKES} length={4.2} theme="sky" fallback="img/cups.jpg" />
        <SignatureMenu />

        <section id="gallery" className="gallery">
          <h2 className="reveal">Straight from the house</h2>
          <div className="grid">
            {GALLERY.map(([img, label]) => (
              <figure key={img} className="reveal" onPointerMove={tilt} onPointerLeave={untilt}>
                <div className="card"><img src={`img/${img}.jpg`} alt={label} loading="lazy" /><figcaption>{label}</figcaption></div>
              </figure>
            ))}
          </div>
        </section>

        <section id="full-menu" className="menu">
          <h2 className="reveal">The menu</h2>
          <div className="tabs" role="tablist">
            {Object.keys(MENU).map((k) => <button key={k} role="tab" aria-selected={k === tab} onClick={() => setTab(k)}>{k}</button>)}
          </div>
          <ul key={tab} className={tab === 'Milk Shakes' ? 'tall' : ''}>
            {MENU[tab].map((it, i) => (
              <li key={it.img} style={{ animationDelay: `${i * 70}ms` }} onPointerMove={tilt} onPointerLeave={untilt}>
                <div className="card"><img src={`/img/menu/${it.img}`} alt="" /><h3>{it.name}</h3><p>₹{it.price}</p></div>
              </li>
            ))}
          </ul>
          {ORDER_LINK && <a className="pill big" href={ORDER_LINK}>Order now</a>}
        </section>

        <section className="moment">
          <img src="img/moment.jpg" alt="A family on a scooter with a The Laban House bag" loading="lazy" />
          <div className="reveal"><h2>Take the happiness home.</h2><p>Rich, creamy, dreamy. Carried out in a little blue bag.</p><a className="pill big" href="#menu">See the menu</a></div>
        </section>
      </main>
      <footer><img src={logo} alt="The Laban House" /><p>Taste the happiness that is The Laban House.</p></footer>
    </>
  );
}













