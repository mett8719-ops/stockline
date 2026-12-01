import test from "node:test";
import assert from "node:assert/strict";
import { getSafeNotificationPath } from "../src/apps/shared/features/notifications/schemas.js";

test("notification links allow internal paths and reject external destinations", () => {
  assert.equal(
    getSafeNotificationPath("/suppliers/123?tab=orders#recent"),
    "/suppliers/123?tab=orders#recent",
  );
  assert.equal(getSafeNotificationPath("https://example.com"), null);
  assert.equal(getSafeNotificationPath("//example.com/path"), null);
  assert.equal(getSafeNotificationPath("javascript:alert(1)"), null);
});
