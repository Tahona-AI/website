// Contrato de la home aprobada en Doop el 28 de diciembre de 2026 (issue #17).
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), "utf8");
const text = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([,.])/g, "$1")
    .trim();
const all = (html, pattern) => [...html.matchAll(pattern)].map((m) => m[1]);

const locales = {
  es: {
    file: "dist/index.html",
    hero: "IA para la economía real",
    lead: "Diseñamos y construimos la IA con la que va a trabajar tu empresa",
    nav: ["Sectores", "Qué hacemos", "Nosotros", "Preguntas"],
    sectors: [
      ["Logística", "Para organizar mejor las rutas, las cargas y el trabajo en almacén"],
      ["Legal", "Despachos y equipos jurídicos que quieren llevar más asuntos con el mismo rigor"],
      ["Ingeniería", "Software a la altura de los proyectos que diseñas y ejecutas"],
      ["Industria alimentaria", "Saber en todo momento qué está pasando en la fábrica"],
      ["Construcción", "Una forma más sencilla de llevar varias obras a la vez"],
      ["Distribución", "Cada cliente tiene sus precios y su manera de hacer los pedidos"],
      ["Salud", "Menos carga administrativa para los equipos que atienden a los pacientes"],
    ],
    phrase:
      "Lo que tu gente ha aprendido a lo largo de los años vale más cuando lo sabe toda la empresa Recogemos esa experiencia y la llevamos al software que usa todo el equipo, para que esté a mano cuando hace falta y se quede en casa aunque alguien se marche",
    pillars: [
      ["Tahona Development", "Diseñamos y ponemos en marcha software e IA a la medida de tu empresa"],
      ["Tahona Business OS", "Para que todos tus equipos trabajen sobre la misma información, aunque usen programas distintos"],
      ["Tahona Agents", "Se ocupan de tareas del día a día y piden permiso cuando tú lo decides"],
    ],
    system: "Todo lo que sabe tu empresa, trabajando junto",
    results: ["Oferta preparada", "Ruta planificada", "Pedido confirmado", "Material reservado", "Factura emitida", "Compras previstas", "Un proveedor ha subido sus precios"],
    steps: [
      ["Un equipo dentro de tu empresa", "Nos sentamos con quienes hacen el trabajo, construimos el software con ellos y seguimos ahí hasta que lo usan a diario"],
      ["Por dónde merece la pena empezar", "Ayudamos a la dirección a elegir qué va primero, qué puede esperar y qué conviene dejar como está"],
    ],
    places: ["España", "Nueva York", "Shanghái", "México", "Panamá"],
    faq: ["¿Qué hace Tahona exactamente?", "¿Tenemos que cambiar de programas?", "¿Podemos empezar por algo pequeño?", "¿Qué puede hacer la IA sin que nadie la revise?", "¿Qué pasa con nuestros datos?", "¿Quién se ocupa cuando ya está en marcha?"],
    closing: "Empezar pronto tiene sus ventajas",
  },
  en: { file: "dist/en/index.html" },
};

describe("home aprobada", () => {
  for (const [locale, want] of Object.entries(locales)) {
    const html = read(want.file);
    const body = html.slice(html.indexOf('class="landing"'), html.indexOf("</footer>"));
    const pairs = (name) =>
      all(body, new RegExp(`<article class="${name}"[^>]*>([\\s\\S]*?)</article>`, "g")).map((card) => [
        text(card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)[1]),
        text(card.match(/<p[^>]*>([\s\S]*?)<\/p>/)[1]),
      ]);

    test(`${locale}: las secciones van en el orden del diseño`, () => {
      let cursor = -1;
      for (const id of ["hero", "sectores", "empresa", "que-hacemos", "sistema", "nosotros", "mapa", "faq", "contacto"]) {
        const at = body.indexOf(`id="${id}"`);
        assert.ok(at > cursor, id);
        cursor = at;
      }
    });

    test(`${locale}: siete sectores, tres pilares, dos tarjetas y seis preguntas, todos con texto`, () => {
      for (const [name, count] of [["sector", 7], ["pilar", 3], ["paso", 2]]) {
        const cards = pairs(name);
        assert.equal(cards.length, count, name);
        for (const [title, copy] of cards) assert.ok(title && copy && !/\.$/.test(title + copy), title);
      }
      assert.equal(all(body, /<summary[^>]*>([\s\S]*?)<\/summary>/g).length, 6);
    });

    test(`${locale}: los nombres de los pilares no se traducen`, () => {
      assert.deepEqual(pairs("pilar").map(([title]) => title), ["Tahona Development", "Tahona Business OS", "Tahona Agents"]);
    });

    test(`${locale}: todo enlace lleva a algún sitio`, () => {
      for (const anchor of all(html, /<a\b([^>]*)>/g)) {
        const href = anchor.match(/href="([^"]*)"/)?.[1];
        assert.ok(href && href !== "#", anchor);
        if (href.startsWith("#")) assert.ok(html.includes(`id="${href.slice(1)}"`), href);
        else if (href.startsWith("/")) assert.ok(existsSync(join(root, "dist", href, "index.html")), href);
        else assert.match(href, /^(mailto:hola@tahona\.ai|tel:\+34684006043)$/);
      }
    });

    test(`${locale}: las imágenes se sirven desde la propia web y existen`, () => {
      assert.doesNotMatch(html, /design\.tahona\.ai|fonts\.googleapis/);
      const sources = [...all(html, /<img\b[^>]*?\ssrc="([^"]+)"/g), ...all(html, /srcset="([^"]+)"/g).flatMap((set) => set.split(",").map((part) => part.trim().split(" ")[0]))];
      assert.ok(sources.length > 15);
      for (const source of sources) assert.ok(existsSync(join(root, "dist", source)), source);
    });

    test(`${locale}: Hablemos abre el formulario de contacto`, () => {
      assert.match(html, /<dialog[^>]*id="contact-form"/);
      assert.ok(all(body, /<(button)\b[^>]*aria-haspopup="dialog"/g).length >= 3);
    });
  }

  const want = locales.es;
  const html = read(want.file);
  const between = (from, to) => html.slice(html.indexOf(`id="${from}"`), html.indexOf(`id="${to}"`));
  const cards = (name) =>
    all(html, new RegExp(`<article class="${name}"[^>]*>([\\s\\S]*?)</article>`, "g")).map((card) => [
      text(card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)[1]),
      text(card.match(/<p[^>]*>([\s\S]*?)<\/p>/)[1]),
    ]);

  test("es: los textos son los aprobados", () => {
    assert.equal(text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]), want.hero);
    assert.ok(text(between("hero", "sectores")).includes(want.lead));
    assert.deepEqual(all(html.match(/<nav[\s\S]*?<\/nav>/)[0], /<a[^>]*>([^<]*)<\/a>/g), want.nav);
    assert.deepEqual(cards("sector"), want.sectors);
    assert.deepEqual(cards("pilar"), want.pillars);
    assert.deepEqual(cards("paso"), want.steps);
    const phrase = between("empresa", "que-hacemos");
    assert.equal(all(phrase, /<p[^>]*>([\s\S]*?)<\/p>/g).map(text).join(" "), want.phrase);
    const system = text(between("sistema", "nosotros"));
    for (const words of [want.system, ...want.results]) assert.ok(system.includes(words), words);
    const map = text(between("mapa", "faq"));
    for (const place of want.places) assert.ok(map.includes(place), place);
    assert.deepEqual(all(html, /<summary[^>]*>([\s\S]*?)<\/summary>/g).map(text), want.faq);
    assert.ok(text(between("contacto", "contact-form")).includes(want.closing));
  });
});
