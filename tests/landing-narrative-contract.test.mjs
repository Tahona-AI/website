import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const repoRoot = process.cwd();

const locales = {
  es: {
    file: "dist/index.html",
    cases: [
      ["Logística", "planificacion-logistica"],
      ["Industria alimentaria", "calidad-trazabilidad-appcc"],
      ["Legal", "plataforma-documental-operativa"],
      ["Conocimiento interno", "base-conocimiento-empresarial"],
    ],
    route: /\brutas?\b/i,
    phrase:
      "Unimos estrategia, software e inteligencia artificial con los equipos que los desarrollan para cambiar cómo trabajan las empresas de la economía real",
    nodes: ["Estrategia", "Arquitectura", "Inteligencia artificial", "Producto", "Software", "Adopción"],
    skills: ["Estrategia y arquitectura", "Inteligencia artificial", "Producto y software"],
    steps: ["Diagnóstico", "Estrategia", "Desarrollo", "Adopción"],
  },
  en: {
    file: "dist/en/index.html",
    cases: [
      ["Logistics", "planificacion-logistica"],
      ["Food industry", "calidad-trazabilidad-appcc"],
      ["Legal", "plataforma-documental-operativa"],
      ["Internal knowledge", "base-conocimiento-empresarial"],
    ],
    route: /\broutes?\b/i,
    phrase:
      "We bring strategy, software and artificial intelligence together with the teams who build them to change how companies in the real economy work",
    nodes: ["Strategy", "Architecture", "Artificial intelligence", "Product", "Software", "Adoption"],
    skills: ["Strategy and architecture", "Artificial intelligence", "Product and software"],
    steps: ["Diagnosis", "Strategy", "Build", "Adoption"],
  },
};

function read(path) {
  return readFileSync(join(repoRoot, path), "utf8");
}

function text(html) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function all(html, pattern) {
  return [...html.matchAll(pattern)];
}

function between(html, start, end) {
  const from = html.indexOf(start);
  assert.ok(from >= 0, start);
  const to = html.indexOf(end, from);
  assert.ok(to > from, end);
  return html.slice(from, to);
}

describe("landing narrative contract", () => {
  for (const [locale, expected] of Object.entries(locales)) {
    const html = read(expected.file);

    test(`${locale}: case cards show only their title and open the matching case`, () => {
      const projects = between(html, 'id="projects"', "<dialog");
      const tiles = all(projects, /<button class="tile"[^>]*aria-controls="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g);
      assert.deepEqual(
        tiles.map(([, target, inner]) => [text(inner.replace(/<span aria-hidden="true">[^<]*<\/span>/, "")), target]),
        expected.cases,
      );
      for (const [, , inner] of tiles) {
        assert.match(inner, /<img alt=""/);
        assert.equal(all(inner, /<p\b/g).length, 0);
        assert.equal(all(inner, /class="case-title"/g).length, 1);
      }

      for (const [title, id] of expected.cases) {
        const dialog = html.match(new RegExp(`<dialog id="${id}"[\\s\\S]*?</dialog>`))?.[0];
        assert.ok(dialog, id);
        assert.ok(text(dialog).includes(title), id);
        const mentionsRoutes = expected.route.test(text(dialog));
        assert.equal(mentionsRoutes, id === "planificacion-logistica", `${id} routes`);
      }
    });

    test(`${locale}: the restored phrase keeps its words and has no final period`, () => {
      const phrase = html.match(/<p data-words[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "";
      assert.equal(text(phrase), expected.phrase);
      assert.equal(all(phrase, /class="word"/g).length, expected.phrase.split(" ").length);
    });

    test(`${locale}: capability cards keep a centered support line and point Explorar at their node`, () => {
      const skills = all(html, /<article class="tile skill"[^>]*>([\s\S]*?)<\/article>/g).map(([, inner]) => inner);
      assert.equal(skills.length, 3);
      skills.forEach((inner, i) => {
        assert.equal(text(inner.match(/<h2>([\s\S]*?)<\/h2>/)?.[1] ?? ""), expected.skills[i]);
        assert.equal(all(inner, /<p class="support">/g).length, 1);
        const link = inner.match(/<a href="#metodo"[^>]*data-index="(\d)"[^>]*>([^<]*)<\/a>/);
        assert.ok(link, expected.skills[i]);
        const node = expected.nodes[Number(link[1])];
        assert.ok(expected.skills[i].toLowerCase().startsWith(node.toLowerCase()), `${expected.skills[i]} -> ${node}`);
      });
    });

    test(`${locale}: one circuit with six capabilities and distinct node, heading and text`, () => {
      assert.equal(all(html, /class="cycle"/g).length, 1);
      assert.equal(all(html, /id="orbit"/g).length, 1);
      const svg = between(html, 'class="diagram"', "</svg>");
      assert.deepEqual(all(svg, /<text[^>]*>([^<]*)<\/text>/g).map(([, label]) => label), expected.nodes);
      assert.match(svg, /id="dot"/);

      const phases = all(html, /<div class="phase( current)?"[^>]*>([\s\S]*?)<\/div>/g);
      assert.equal(phases.length, 6);
      assert.equal(phases.filter(([, current]) => current).length, 1);
      phases.forEach(([, , inner], i) => {
        const node = expected.nodes[i];
        assert.equal(text(inner.match(/<span class="sr-only">([^<]*)<\/span>/)?.[1] ?? ""), `${node}:`);
        const heading = text(inner.match(/<h3>[\s\S]*?<\/span>([\s\S]*?)<\/h3>/)?.[1] ?? "");
        const body = text(inner.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? "");
        assert.ok(heading && body, node);
        for (const word of node.toLowerCase().split(" ")) {
          assert.ok(!heading.toLowerCase().includes(word), `${node} heading`);
          assert.ok(!body.toLowerCase().includes(word), `${node} text`);
        }
      });
      assert.doesNotMatch(html, /albar[aá]n|delivery note/i);
    });

    test(`${locale}: the circuit's box hugs the capsule, with no empty band above it`, () => {
      const tag = html.match(/<svg[^>]*class="diagram"[^>]*>/)?.[0] ?? "";
      const [, top, , height] = (tag.match(/viewBox="([^"]+)"/)?.[1] ?? "").split(" ").map(Number);
      const svg = between(html, 'class="diagram"', "</svg>");
      const ys = all(svg, /<circle\b[^>]*\bcy="([\d.]+)"[^>]*\br="5"/g).map(([, cy]) => Number(cy));
      assert.equal(ys.length, 6);
      // The capsule reaches 44 units past its outermost nodes; anything more is
      // empty space that pushes the nodes out of short desktop windows.
      assert.ok(top <= Math.min(...ys) - 44 && top >= Math.min(...ys) - 50, `top ${top}`);
      assert.ok(top + height >= Math.max(...ys) + 44 && top + height <= Math.max(...ys) + 50, `bottom ${top + height}`);
    });

    test(`${locale}: phones load the closing backdrop's phone crop`, () => {
      const closing = between(html, 'class="closing"', "</section>");
      const source = closing.match(/<picture><source\b[^>]*>/)?.[0] ?? "";
      assert.match(source, /\bmedia="\(max-width: 600px\)"/);
      assert.match(source, /\bsrcset="\/landing\/closing-mobile\.webp"/);
      const img = closing.match(/<img\b[^>]*>/)?.[0] ?? "";
      assert.match(img, /\bsrc="\/landing\/closing\.webp"/);
      assert.match(img, /\bclass="backdrop"/);
    });

    test(`${locale}: the method keeps four steps and titles carry no final period`, () => {
      const steps = between(html, 'class="cards steps"', "</section>");
      assert.deepEqual(all(steps, /<h3>([^<]*)<\/h3>/g).map(([, title]) => title), expected.steps);

      const landing = between(html, 'class="landing"', "</main>");
      for (const [, label] of all(landing, /<(?:h1|h2|h3|span class="case-title"|text|button[^>]*)>([^<]*)</g)) {
        assert.doesNotMatch(label.trim(), /\.$/, label);
      }
      assert.doesNotMatch(landing, /[·—]/);
      const nav = html.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? "";
      const targets = all(nav, /href="(#[^"]+)"/g).map(([, href]) => href);
      assert.equal(new Set(targets).size, targets.length);
    });
  }

  test("the closing phone crop is the centre of the painting, wide enough for any phone", async () => {
    const { default: sharp } = await import("sharp");
    const desktop = join(repoRoot, "dist/landing/closing.webp");
    const phone = join(repoRoot, "dist/landing/closing-mobile.webp");
    const [full, crop] = await Promise.all([sharp(desktop).metadata(), sharp(phone).metadata()]);
    assert.equal(crop.format, "webp");
    assert.equal(crop.height, full.height);
    assert.ok(crop.width < full.width);
    // Up to 600px wide the closing is 540px tall, so a phone shows at most a
    // 600:540 slice of the painting at full height.
    assert.ok(crop.width / crop.height >= 600 / 540, `${crop.width}x${crop.height}`);
    const left = Math.round((full.width - crop.width) / 2);
    const [a, b] = await Promise.all([
      sharp(desktop).extract({ left, top: 0, width: crop.width, height: crop.height }).removeAlpha().raw().toBuffer(),
      sharp(phone).removeAlpha().raw().toBuffer(),
    ]);
    let total = 0;
    for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
    assert.ok(total / a.length < 2, `mean difference ${total / a.length}`);
  });
});
