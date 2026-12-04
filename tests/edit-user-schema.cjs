/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const Module = require("node:module");
const source = fs.readFileSync("lib/settings/schema.ts", "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const testModule = new Module(require("node:path").resolve("tests/schema-test.js"), module);
testModule.filename = require("node:path").resolve("tests/schema-test.js");
testModule.paths = module.paths;
testModule._compile(compiled, testModule.filename);
const schema = testModule.exports.editUserSchema;
const valid = { userId: "123e4567-e89b-42d3-a456-426614174000", full_name: "  Staff Member  ", email: "staff@example.com", password: "", is_active: true };
assert.equal(schema.parse(valid).full_name, "Staff Member");
for (const invalid of [{ full_name: " " }, { email: "bad" }, { password: "short" }, { userId: "bad" }, { is_active: "false" }]) {
  assert.equal(schema.safeParse({ ...valid, ...invalid }).success, false);
}
console.log("Account validation checks passed.");
