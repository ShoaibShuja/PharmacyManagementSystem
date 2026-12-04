import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse, TYPE } from "@formatjs/icu-messageformat-parser";
import ts from "typescript";

const localeSource = readFileSync(new URL("../i18n/locale.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(localeSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext },
});
const { getDirection, locales, resolveLocale } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

function readCatalog(locale) {
  return JSON.parse(readFileSync(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"));
}

function placeholders(elements, names = new Set()) {
  for (const element of elements) {
    if (element.type === TYPE.literal || element.type === TYPE.pound) continue;
    names.add(element.value);
    if ("options" in element) {
      for (const option of Object.values(element.options)) placeholders(option.value, names);
    }
    if ("children" in element) placeholders(element.children, names);
  }
  return [...names].sort();
}

test("catalogs contain the same keys and ICU arguments", () => {
  const english = readCatalog("en");
  const keys = Object.keys(english).sort();
  for (const locale of locales.filter((value) => value !== "en")) {
    const catalog = readCatalog(locale);
    assert.deepEqual(Object.keys(catalog).sort(), keys, locale);
    for (const key of keys) {
      assert.ok(catalog[key].trim(), `${locale}:${key}`);
      assert.deepEqual(placeholders(parse(catalog[key])), placeholders(parse(english[key])), `${locale}:${key}`);
    }
  }
});

test("static message references resolve", () => {
  const english = readCatalog("en");
  for (const directory of ["app", "components", "i18n", "lib"]) {
    for (const file of readdirSync(directory, { recursive: true }).filter((name) => /\.tsx?$/.test(name))) {
      const contents = readFileSync(join(directory, file), "utf8");
      for (const [, translationKey, errorKey] of contents.matchAll(/\bt\("([A-Za-z0-9]+)"|["']message:([A-Za-z0-9]+)["']/g)) {
        const key = translationKey ?? errorKey;
        assert.ok(Object.hasOwn(english, key), `${directory}/${file}: ${key}`);
      }
    }
  }
});

test("locale validation keeps English as the default", () => {
  for (const invalid of [undefined, "", "fa", "ps", "../../en", "fr", "en-US"]) {
    assert.equal(resolveLocale(invalid), "en");
  }
  assert.deepEqual(locales.map(resolveLocale), locales);
  assert.deepEqual(locales.map(getDirection), ["ltr", "rtl", "rtl"]);
});
