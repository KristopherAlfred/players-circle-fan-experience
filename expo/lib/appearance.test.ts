import { describe, expect, mock, test } from "bun:test";

mock.module("@react-native-async-storage/async-storage", () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
mock.module("nativewind", () => ({ colorScheme: { set: () => {} } }));

const { DEFAULT_LOOK, parseLook } = await import("./appearance");

describe("the fan's look", () => {
  test("opens dark until the fan picks light", () => {
    expect(DEFAULT_LOOK).toBe("dark");
    expect(parseLook(null)).toBe("dark");
    expect(parseLook("anything")).toBe("dark");
  });
  test("keeps the fan's choice", () => {
    expect(parseLook("light")).toBe("light");
    expect(parseLook("dark")).toBe("dark");
  });
});
