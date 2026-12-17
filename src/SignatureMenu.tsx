import { useState } from "react";
import "./SignatureMenu.css";

const flavours = [
  { name: "Pistachio", image: "pistachio.png", note: "A rich pistachio experience.", number: "01" },
  { name: "Nutella", image: "nutella-special.png", note: "Chocolate indulgence in every spoon.", number: "02" },
  { name: "Pistachio Nutella", image: "pistachio-nutella.webp", note: "Two irresistible flavours together.", number: "03" },
  { name: "Kinder Nutella", image: "kinder-nutella.webp", note: "A creamy Kinder and chocolate combination.", number: "04" },
  { name: "Koshari Trio", image: "koshari-trio.webp", note: "Three delicious flavours, one signature bowl.", number: "05" },
  { name: "Pistachio Lotus", image: "pistachio-lotus.webp", note: "Pistachio meets the Lotus crunch.", number: "06" },
];

export function SignatureMenu() {
  const [active, setActive] = useState(0);
  const item = flavours[active];

  return (
    <section className="signature-menu" id="menu">
      <div className="signature-orb signature-orb-one" />
      <div className="signature-orb signature-orb-two" />

      <div className="signature-topline">
        <span>THE LABAN HOUSE</span>
        <span>OUR SIGNATURE COLLECTION · 2026</span>
      </div>

      <div className="signature-heading">
        <p className="signature-eyebrow">MADE TO MAKE YOU SMILE</p>
        <h2>A little happiness<br /><i>in every bowl.</i></h2>
        <p className="signature-intro">
          Six signature flavours. One unforgettable experience.
        </p>
      </div>

      <div className="signature-stage">
        <div className="signature-copy" key={item.name}>
          <span className="signature-number">FLAVOUR {item.number} / 06</span>
          <h3>{item.name}</h3>
          <p>{item.note}</p>
          <div className="signature-price">
            <span>THE SIGNATURE BOWL</span>
            <strong>₹319<span>/-</span></strong>
          </div>
          <div className="signature-arrows">
            <button aria-label="Previous flavour" onClick={() => setActive((active + 5) % 6)}>←</button>
            <button aria-label="Next flavour" onClick={() => setActive((active + 1) % 6)}>→</button>
          </div>
        </div>

        <div className="signature-product" key={item.image}>
          <div className="signature-product-glow" />
          <img
            src={`/img/menu/${item.image}`}
            alt={`${item.name} signature dessert from The Laban House`}
          />
          <span className="signature-product-caption">TASTE THE HAPPINESS</span>
        </div>
      </div>

      <div className="signature-selector">
        <div className="signature-selector-heading">
          <span>EXPLORE THE FLAVOURS</span>
          <span>SELECT YOUR FAVOURITE ↘</span>
        </div>
        <div className="signature-flavours">
          {flavours.map((flavour, index) => (
            <button
              key={flavour.name}
              className={`signature-flavour ${active === index ? "active" : ""}`}
              onClick={() => setActive(index)}
              aria-pressed={active === index}
            >
              <span className="signature-thumb">
                <img src={`/img/menu/${flavour.image}`} alt="" loading="lazy" />
              </span>
              <span className="signature-flavour-name">{flavour.name}</span>
              <span className="signature-flavour-index">{flavour.number}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="signature-bottom">
        <span>GOOD THINGS COME IN BLUE BOWLS.</span>
        <span>THE LABAN HOUSE · VIZIANAGARAM</span>
      </div>
    </section>
  );
}



