import test from "node:test";
import assert from "node:assert/strict";
import { linesOf, streamParser } from "../src/data.js";

test("CSV preserves quoted records, timestamps and account metadata", () => {
  const stamps = [],
    fields = [];
  const text =
    'timestamp,username,Content\n2025-01-01T00:00:00Z,sam,"denied, retry"\n';
  assert.deepEqual(linesOf(text, "audit.csv", stamps, fields), [
    "denied, retry",
  ]);
  assert.deepEqual(fields, [{ user: "sam" }]);
  assert.deepEqual(stamps, ["2025-01-01T00:00:00Z"]);
});

test("partial lines survive across HTTP chunks", () => {
  const parse = streamParser(false);
  assert.deepEqual(parse("begin\npend"), ["begin"]);
  assert.deepEqual(parse("ing\r\nlast", true), ["pending", "last"]);
});

test("one server-sent event may have more than one data field", () => {
  const parse = streamParser(true);
  assert.deepEqual(parse(": keepalive\ndata: first\nda"), []);
  assert.deepEqual(parse("ta: second\n\n"), ["first\nsecond"]);
});

test("a binary file is rejected", () => {
  assert.throws(() => linesOf("text\0binary", "mixed.log"), /UTF-8/);
});
