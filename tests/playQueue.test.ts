import { describe, expect, it } from "vitest";
import { resolveQueue, stepQueue } from "../src/lib/playQueue";

describe("fila de reprodução", () => {
  it("avança, volta e respeita as pontas", () => {
    expect(stepQueue(["a", "b"], "a", 1, false)).toBe("b");
    expect(stepQueue(["a", "b"], "b", 1, false)).toBeNull();
    expect(stepQueue(["a", "b"], "a", -1, true)).toBe("b");
  });

  it("usa a galeria quando a faixa atual não está na fila", () => {
    expect(resolveQueue(["a"], ["a", "b"], "b")).toEqual(["a", "b"]);
    expect(resolveQueue(["b", "x"], ["a", "b"], "b")).toEqual(["b"]);
  });
});
