import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import "./cases-page-contract.test.mjs";
import "./industries-page-contract.test.mjs";

const repoRoot = process.cwd();

const activePublicFiles = [
  "public/llms.txt",
  "public/robots.txt",
  "public/site.webmanifest",
  "docs/I18N_COPY_REVIEW.md",
  "src/layouts/Layout.astro",
  "src/components/SEO.astro",
  "src/components/StructuredData.astro",
  "src/i18n/routing.ts",
  "src/i18n/content.ts",
  "src/components/pages/HomePage.astro",
  "src/components/landing/Landing.astro",
  "src/components/landing/content.ts",
  "src/components/pages/ServicesPage.astro",
  "src/components/pages/IndustriesPage.astro",
  "src/components/pages/CasesPage.astro",
  "src/pages/index.astro",
  "src/pages/services.astro",
  "src/pages/industries.astro",
  "src/pages/cases.astro",
  "src/pages/[locale]/index.astro",
  "src/pages/[locale]/services.astro",
  "src/pages/[locale]/industries.astro",
  "src/pages/[locale]/cases.astro",
  "src/components/sections/Contact.tsx",
  "src/components/sections/contact-content.ts",
  "src/components/sections/contact/ContactForm.tsx",
  "src/components/sections/contact/ContactModal.tsx",
  "src/components/sections/contact/ContactSidebar.tsx",
  "src/components/sections/Footer.astro",
  "src/components/sections/Hero.tsx",
  "src/components/sections/WhatWeDo.tsx",
  "src/components/sections/Services.tsx",
  "src/components/sections/AiApplied.tsx",
  "src/components/sections/Industries.tsx",
  "src/components/sections/OurWork.tsx",
  "src/components/sections/HowWeWork.tsx",
  "src/data/metr-horizon.ts",
  "src/components/services/EngagementModes.astro",
  "src/components/services/ServiceDetailSections.astro",
  "src/components/services/ServicesFAQ.astro",
  "src/components/services/ServicesPillars.astro",
  "src/components/services/engagement-modes.ts",
  "src/components/services/service-families.ts",
  "src/components/services/services-faq.ts",
  "src/components/industries/industry-data.ts",
  "src/components/industries/industries-faq.ts",
  "src/components/cases/cases-data.ts",
  "src/components/sections/work/workItems.ts",
];

const stalePublicCopyPatterns = [
  /Tahona AI/i,
  /ingeniería de contexto/i,
  /revolución de la IA/i,
  /procesos cognitivos/i,
  /Inteligencia Artificial han llegado/i,
  /automatización inteligente/i,
  /adopción tecnológica/i,
  /resultados en semanas/i,
  /provincias españolas/i,
  /reducción de costes/i,
  /aumenta la facturación/i,
  /aportar valor la IA/i,
  /[—–]/,
];

const canonicalRoutes = [
  "https://tahona.ai/",
  "https://tahona.ai/services/",
  "https://tahona.ai/industries/",
  "https://tahona.ai/cases/",
];

const localizedCanonicalRoutes = [
  ...canonicalRoutes,
  "https://tahona.ai/en/",
  "https://tahona.ai/en/services/",
  "https://tahona.ai/en/industries/",
  "https://tahona.ai/en/cases/",
  "https://tahona.ai/pl/",
  "https://tahona.ai/pl/services/",
  "https://tahona.ai/pl/industries/",
  "https://tahona.ai/pl/cases/",
];

const hybridPositioningPatterns = {
  es: [
    /IA para la economía real/i,
    /estrategia y arquitectura/i,
    /inteligencia artificial/i,
    /producto y software/i,
    /El valor deja de estar en el modelo y pasa a estar en el contexto y en el oficio que lo sostienen\./,
    /cuando el alcance y el modelo de colaboración lo requieren/i,
  ],
  en: [
    /AI for the real economy/i,
    /strategy and architecture/i,
    /artificial intelligence/i,
    /product and software/i,
    /The value moves from the model to the context and the craft around it\./,
    /when the scope and collaboration model require it/i,
  ],
  pl: [
    /partner technologiczny od strategii po wdrożenie/i,
    /strategia i architektura/i,
    /sztuczna inteligencja/i,
    /produkt i oprogramowanie/i,
    /Wartość przenosi się z modelu na kontekst i na rzemiosło, które go otacza\./,
    /gdy wymagają tego zakres i model współpracy/i,
  ],
};

const forbiddenPublicCategoryPatterns = [
  /Service as Software/i,
  /AI-native agency/i,
  /partner 360/i,
  /partner all-in/i,
];

function readProjectFile(path) {
  return readFileSync(join(repoRoot, path), "utf8");
}

function projectFileExists(path) {
  return existsSync(join(repoRoot, path));
}

function sha256(path) {
  return createHash("sha256")
    .update(readFileSync(join(repoRoot, path)))
    .digest("hex");
}

function countMatches(source, pattern) {
  return [...source.matchAll(pattern)].length;
}

describe("public copy hygiene", () => {
  test("active public SEO and GEO files are tracked by hygiene checks", () => {
    const missingFiles = activePublicFiles.filter(
      (file) => !projectFileExists(file),
    );

    assert.deepEqual(missingFiles, []);
  });

  test("active public files do not contain stale positioning terms", () => {
    const offenders = activePublicFiles.flatMap((file) => {
      const source = readProjectFile(file);

      return stalePublicCopyPatterns
        .filter((pattern) => pattern.test(source))
        .map((pattern) => `${file}: ${pattern.source}`);
    });

    assert.deepEqual(offenders, []);
  });

  test("robots file keeps render-critical assets and AI discovery crawlable", () => {
    const robotsSource = readProjectFile("public/robots.txt");

    assert.equal(robotsSource.includes("Disallow: /_astro/"), false);
    assert.equal(robotsSource.includes("Allow: /_astro/"), true);
    assert.equal(
      robotsSource.includes("Sitemap: https://tahona.ai/sitemap-index.xml"),
      true,
    );

    for (const crawler of [
      "GPTBot",
      "ChatGPT-User",
      "OAI-SearchBot",
      "PerplexityBot",
      "ClaudeBot",
      "Claude-SearchBot",
      "Google-Extended",
      "Bingbot",
    ]) {
      assert.match(robotsSource, new RegExp(`User-agent: ${crawler}`));
    }
  });

  test("llms.txt exposes concise canonical context for the current routes", () => {
    const llmsSource = readProjectFile("public/llms.txt");
    const firstLines = llmsSource.split("\n").slice(0, 3);

    assert.equal(firstLines[0], "# Tahona");
    assert.match(firstLines[2], /^> .{40,200}$/);

    for (const route of localizedCanonicalRoutes) {
      assert.equal(
        llmsSource.includes(`](${route})`),
        true,
        `missing canonical route ${route}`,
      );
    }

    assert.match(llmsSource, /IA para la economía real/i);
    assert.match(llmsSource, /productos digitales/i);
    assert.match(llmsSource, /software a medida/i);
    assert.match(llmsSource, /no es una agencia genérica de IA/i);
  });

  test("hybrid positioning stays balanced and selective across public locales", () => {
    const publicPositioningSource = [
      readProjectFile("src/i18n/content.ts"),
      readProjectFile("public/llms.txt"),
    ].join("\n");

    for (const [locale, patterns] of Object.entries(hybridPositioningPatterns)) {
      for (const pattern of patterns) {
        assert.match(
          publicPositioningSource,
          pattern,
          `missing ${locale} hybrid-positioning marker: ${pattern.source}`,
        );
      }
    }

    for (const pattern of forbiddenPublicCategoryPatterns) {
      assert.doesNotMatch(publicPositioningSource, pattern);
    }
  });

  test("applied AI evidence stays source-backed and explicitly limited", () => {
    const i18nSource = readProjectFile("src/i18n/content.ts");
    const dataSource = readProjectFile("src/data/metr-horizon.ts");

    assert.match(i18nSource, /METR Time Horizon 1\.1/i);
    assert.match(i18nSource, /no mide la automatización de un proceso de negocio/i);
    assert.match(i18nSource, /por encima de 16 h no son fiables/i);
    assert.match(dataSource, /https:\/\/metr\.org\/time-horizons\//);
    assert.match(dataSource, /ciLowMinutes/);
    assert.match(dataSource, /ciHighMinutes/);
  });

  test("homepage hero keeps the concise approved copy in every locale", () => {
    const i18nSource = readProjectFile("src/i18n/content.ts");
    for (const [file, headline] of [
      ["dist/index.html", "IA para la Economía Real"],
      ["dist/en/index.html", "AI for the Real Economy"],
      ["dist/pl/index.html", "Od strategii do wdrożenia."],
    ]) {
      const html = readProjectFile(file);
      const hero = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1];
      assert.equal(hero?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), headline);
    }

    for (const rejectedHeadline of [
      "De la estrategia a productos y sistemas que funcionan.",
      "From strategy to products and systems that work.",
      "Od strategii do produktów i systemów, które działają.",
    ]) {
      assert.equal(i18nSource.includes(rejectedHeadline), false);
    }
  });

  test("metadata defaults and route titles avoid duplicate generic SERP copy", () => {
    const seoSource = readProjectFile("src/components/SEO.astro");
    const i18nSource = readProjectFile("src/i18n/content.ts");

    assert.equal(
      seoSource.includes("hreflang"),
      true,
    );
    assert.match(
      i18nSource,
      /Tahona \| Partner technologiczny od strategii po wdrożenie/,
    );
    assert.equal(
      i18nSource.includes(
        "Servicios Tahona | Estrategia, IA, producto y software",
      ),
      true,
    );
    assert.equal(
      i18nSource.includes("Tahona Services | Strategy, AI, product and software"),
      true,
    );
    assert.equal(
      i18nSource.includes("Usługi Tahona | Strategia, AI, produkt i oprogramowanie"),
      true,
    );
  });

  test("i18n routing maps every page family across Spanish, English and Polish", () => {
    const routingSource = readProjectFile("src/i18n/routing.ts");
    const navbarSource = readProjectFile("src/components/sections/Navbar.tsx");
    const mobileNavSource = readProjectFile(
      "src/components/sections/navbar/MobileNavMenu.tsx",
    );

    for (const locale of ["es", "en", "pl"]) {
      assert.match(routingSource, new RegExp(`hreflang: "${locale}"`));
    }

    for (const route of ["/", "/services/", "/industries/", "/cases/"]) {
      assert.match(routingSource, new RegExp(`"${route.replace("/", "\\/")}`));
    }

    assert.match(navbarSource, /LanguageSelector/);
    assert.match(mobileNavSource, /LanguageSelector/);
  });

  test("structured data is route-aware and backed by visible page data", () => {
    const layoutSource = readProjectFile("src/layouts/Layout.astro");
    const structuredDataSource = readProjectFile(
      "src/components/StructuredData.astro",
    );

    assert.equal(
      layoutSource.includes(
        "<StructuredData locale={locale} pageKey={pageKey} />",
      ),
      true,
    );
    assert.match(structuredDataSource, /getServicesFaq/);
    assert.match(structuredDataSource, /getIndustriesFaq/);
    assert.match(structuredDataSource, /getServiceFamilies/);
    assert.match(structuredDataSource, /getIndustryItems/);
    assert.match(structuredDataSource, /getCaseStudies/);
    assert.match(structuredDataSource, /schemaLanguage/);
    assert.match(structuredDataSource, /LOCALE_DETAILS\[locale\]/);
  });

  test("ES and EN keep landing sections, controls and localized case links", () => {
    for (const prefix of ["", "/en"]) {
      const html = readProjectFile(`dist${prefix}/index.html`);
      let cursor = -1;
      for (const id of ["hero", "casos", "empresa", "capacidades", "metodo", "proceso", "mapa", "faq", "contacto"]) {
        const position = html.indexOf(`id="${id}"`);
        assert.ok(position > cursor, id);
        cursor = position;
      }
      assert.doesNotMatch(html, /case-detail/);
      assert.equal((html.match(/class="case-title"/g) ?? []).length, 7);
      const links = Array.from(html.matchAll(/<a\s[^>]*?href="([^"]+)"/g), (match) => match[1]);
      for (const href of links) {
        if (href.startsWith("#")) assert.ok(html.includes(`id="${href.slice(1)}"`), href);
        else assert.ok([prefix ? "/" : "/en/", "mailto:hola@tahona.ai", "tel:+34684006043"].includes(href), href);
      }
      assert.match(html, /<video[^>]*autoplay[^>]*loop[^>]*playsinline/);
      assert.match(html, /<dialog[^>]*id="contact-form"/);
    }
  });

  test("Polish landing keeps the original section order", () => {
    const source = readProjectFile("src/components/pages/HomePage.astro");
    const expectedOrder = [
      "<SkipLink locale={locale} />",
      '<Navbar client:load initialPath={Astro.url.pathname} locale={locale} />',
      "<Hero client:load locale={locale} />",
      "<WhatWeDo client:visible locale={locale} />",
      "<Services client:visible locale={locale} />",
      "<AiApplied client:visible locale={locale} />",
      "<Industries client:visible locale={locale} />",
      "<OurWork client:visible locale={locale} />",
      "<HowWeWork client:visible locale={locale} />",
      "<Contact client:visible locale={locale} />",
      "<Footer locale={locale} />",
    ];

    const positions = expectedOrder.map((marker) => source.indexOf(marker));

    assert.equal(
      positions.every((position) => position >= 0),
      true,
    );
    assert.deepEqual(
      [...positions].sort((a, b) => a - b),
      positions,
    );
  });

  test("services page keeps one canonical catalogue and three engagement modes", () => {
    const expectedFiles = [
      "src/components/services/EngagementModes.astro",
      "src/components/services/engagement-modes.ts",
    ];
    const missingFiles = expectedFiles.filter(
      (file) => !projectFileExists(file),
    );

    assert.deepEqual(missingFiles, []);
    assert.equal(
      projectFileExists(
        "src/components/services/ImplementationExamples.astro",
      ),
      false,
    );
    assert.equal(
      projectFileExists(
        "src/components/services/implementation-examples.ts",
      ),
      false,
    );

    const pageSource = readProjectFile(
      "src/components/pages/ServicesPage.astro",
    );
    const pillarsSource = readProjectFile(
      "src/components/services/ServicesPillars.astro",
    );
    const detailSource = readProjectFile(
      "src/components/services/ServiceDetailSections.astro",
    );
    const engagementSource = readProjectFile(
      "src/components/services/EngagementModes.astro",
    );
    const i18nSource = readProjectFile("src/i18n/content.ts");

    assert.match(pageSource, /<EngagementModes locale=\{locale\} \/>/);
    assert.doesNotMatch(pageSource, /ImplementationExamples/);
    assert.doesNotMatch(pillarsSource, /family\.services\.map/);
    assert.match(pillarsSource, /href=\{`#\$\{family\.id\}`\}/);
    assert.match(detailSource, /family\.services\.map/);
    assert.match(engagementSource, /engagementModes\.map/);
    assert.match(i18nSource, /readonly engagementModes: EngagementModes/);
    assert.equal(countMatches(i18nSource, /engagementModes: \[/g), 3);
    assert.equal(countMatches(i18nSource, /implementationExamples: \[/g), 0);
  });

  test("services family anchors are semantic and preserve legacy deep links", () => {
    const i18nSource = readProjectFile("src/i18n/content.ts");
    const detailSource = readProjectFile(
      "src/components/services/ServiceDetailSections.astro",
    );

    for (const currentId of [
      "estrategia-arquitectura",
      "inteligencia-artificial",
      "producto-software",
    ]) {
      assert.match(i18nSource, new RegExp(`id: "${currentId}"`));
    }

    for (const legacyId of [
      "fundamentos",
      "desarrollo-ia",
      "otros-desarrollos",
    ]) {
      assert.match(i18nSource, new RegExp(`legacyId: "${legacyId}"`));
    }

    assert.match(detailSource, /id=\{family\.id\}/);
    assert.match(detailSource, /id=\{family\.legacyId\}/);
    assert.match(detailSource, /serviceFamilies\.length/);
    assert.doesNotMatch(detailSource, /\{family\.marker\} \/ 03/);
  });

  test("services copy protects focused engagements and selective operation", () => {
    const i18nSource = readProjectFile("src/i18n/content.ts");

    assert.match(
      i18nSource,
      /IA, producto, software y estrategia de principio a fin\./,
    );
    assert.match(
      i18nSource,
      /AI, product, software and strategy, end to end\./,
    );
    assert.match(
      i18nSource,
      /AI, produkt, oprogramowanie i strategia od początku do końca\./,
    );

    for (const modeTitle of [
      "Consultoría y definición",
      "Construcción de producto o sistema",
      "Evolución y operación acordada",
      "Consulting and definition",
      "Product or system delivery",
      "Agreed evolution and operations",
      "Doradztwo i definicja",
      "Budowa produktu lub systemu",
      "Uzgodniony rozwój i obsługa",
    ]) {
      assert.match(i18nSource, new RegExp(modeTitle));
    }

    for (const faqBoundary of [
      /¿Tahona solo trabaja en proyectos completos de principio a fin\?/,
      /¿Tahona puede operar una parte de un proceso\?/,
      /Does Tahona only work on complete end-to-end projects\?/,
      /Can Tahona operate part of a process\?/,
      /Czy Tahona realizuje wyłącznie kompletne projekty od początku do końca\?/,
      /Czy Tahona może obsługiwać część procesu\?/,
    ]) {
      assert.match(i18nSource, faqBoundary);
    }

    for (const conditionalBoundary of [
      /procesos acotados y medibles/i,
      /bounded, measurable processes/i,
      /procesów o jasno określonym zakresie i mierzalnym rezultacie/i,
    ]) {
      assert.match(i18nSource, conditionalBoundary);
    }
  });

  test("generated homepages share the localized mountain card", () => {
    const image = "https://tahona.ai/tahona-montanas-v1.jpg";
    for (const [path, locale, title, description, alt] of [
      [
        "/", "es_ES", "Tahona - IA para la Economía Real",
        "Tahona diseña, desarrolla e implanta software e inteligencia artificial para operaciones complejas, desde la primera decisión hasta el uso diario",
        "Logotipo de Tahona sobre montañas entre nubes",
      ],
      [
        "/en/", "en_US", "Tahona - AI for the Real Economy",
        "Tahona designs, develops and deploys software and AI for complex operations, from initial planning through to day-to-day use",
        "Tahona logo over mountains shrouded in clouds",
      ],
    ]) {
      const html = readProjectFile("dist" + path + "index.html");
      const head = html.split("</head>")[0];
      assert.doesNotMatch(html, /\b(?:pymes?|SMBs?|enterprise|mid-market)\b|small and midsize|resultados medibles|results you can measure|partner tecnológico de principio a fin|end-to-end technology partner|[·—]/i);
      assert.deepEqual([...html.matchAll(/<h1>(.*?)<\/h1>/g)].map((m) => m[1]), [title.slice("Tahona - ".length)]);
      const schema = JSON.parse(head.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)[1]);
      const page = schema["@graph"].find((item) => item["@type"] === "WebPage");
      assert.equal(page.name, title);
      assert.equal(page.description, description);
      const url = "https://tahona.ai" + path;
      const tags = head.match(/<meta\b[^>]*>/g) ?? [];
      function expectMeta(key, value) {
        const attr = key.startsWith("og:") ? "property" : "name";
        const values = tags
          .filter((tag) => tag.includes(attr + '="' + key + '"'))
          .map((tag) => tag.match(/content="([^"]*)"/)?.[1]);
        assert.deepEqual(values, [value], path + " " + key);
      }

      assert.ok(head.includes("<title>" + title + "</title>"));
      const canonical = head.match(/<link[^>]*rel="canonical"[^>]*>/g);
      assert.equal(canonical?.length, 1);
      assert.ok(canonical[0].includes('href="' + url + '"'));
      expectMeta("title", title);
      expectMeta("description", description);
      expectMeta("og:locale", locale);
      expectMeta("og:image:type", "image/jpeg");
      expectMeta("og:image:width", "1200");
      expectMeta("og:image:height", "630");
      expectMeta("twitter:card", "summary_large_image");
      for (const prefix of ["og:", "twitter:"]) {
        expectMeta(prefix + "url", url);
        expectMeta(prefix + "title", title);
        expectMeta(prefix + "description", description);
        expectMeta(prefix + "image", image);
        expectMeta(prefix + "image:alt", alt);
      }
    }
  });

  test("the build ships the approved JPEG and updated legacy PNG", async () => {
    // Astro recompresses images. Check the rendered formats and pin only the sources.
    const { default: sharp } = await import("sharp");
    for (const [file, format] of [
      ["tahona-montanas-v1.jpg", "jpeg"],
      ["og-image.png", "png"],
    ]) {
      const metadata = await sharp(join(repoRoot, "dist", file)).metadata();
      assert.equal(metadata.format, format);
      assert.equal(metadata.width, 1200);
      assert.equal(metadata.height, 630);
    }

    assert.equal(
      sha256("public/tahona-montanas-v1.jpg"),
      "405d0d51dc56038df59b8431445e6b2393c7d9e7d05cb07143d0333c23cbca4e",
    );
    assert.equal(
      sha256("public/og-image.png"),
      "4fb4cd870430b2ed9fdfb581f4cdd200477c4cf661c9ca3c22e39a89fff61724",
    );
  });
});
