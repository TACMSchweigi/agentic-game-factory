import { describe, expect, it } from "vitest";
import { choiceCard, compactingCard } from "./cards";
import { Run } from "./run";
import { type ChoiceId, NO_SKILLS, type SkillId } from "./skills";

/** A run with `ranks`, whose pick of `held` waits for /compact. */
function compacting(ranks: Partial<Record<SkillId, number>>, held: SkillId) {
  const run = new Run();
  Object.assign(run.ranks, ranks);
  run.pending = 1;
  run.choices.push(held);
  run.held = held;
  return run;
}

/** Every skill that `rolls` level-up or chest offers of `run` hold. */
function offered(run: Run, fitting: boolean, rolls = 200) {
  const ids = new Set<ChoiceId>();
  run.seed(1);
  for (let k = 0; k < rolls; k++) for (const id of run.offer(run.random, fitting)) ids.add(id);
  return ids;
}

describe("the merge into SED", () => {
  it("is offered first on /compact, only with Grep and Edit both at rank 5", () => {
    expect(compacting({ grep: 5, edit: 5 }, "bash").offerCompaction()).toEqual(["sed", "edit", "grep"]);
    expect(compacting({ grep: 5, edit: 4, bash: 1 }, "bash").offerCompaction()).not.toContain("sed");
    expect(compacting({ grep: 4, edit: 5, bash: 1 }, "bash").offerCompaction()).not.toContain("sed");
  });

  it("takes both skills away for SED at rank 1 and a summary, and frees 70k", () => {
    const run = compacting({ grep: 5, edit: 5 }, "bash");
    expect(run.context).toBe(90);
    run.compact("sed", "damage");
    expect(run.ranks).toEqual({ ...NO_SKILLS, sed: 1 });
    expect(run.context).toBe(20);
    expect([run.summaries.damage, run.held, run.pending]).toEqual([1, "bash", 1]);
  });

  it("counts the held pick as Edit's 5th rank and uses it up", () => {
    const run = compacting({ grep: 5, edit: 4, subagent: 1 }, "edit");
    expect(run.offerCompaction()).toEqual(["sed", "edit", "grep"]);
    run.compact("sed", "damage");
    expect(run.ranks).toEqual({ ...NO_SKILLS, sed: 1, subagent: 1 });
    expect([run.held, run.pending]).toEqual([undefined, 0]);
  });

  it("offers SED only after the merge, and Grep and Edit only before it, also from a chest", () => {
    for (const fitting of [false, true]) {
      const run = compacting({ grep: 1, edit: 1 }, "bash");
      expect(offered(run, fitting)).not.toContain("sed");
      Object.assign(run.ranks, { grep: 5, edit: 5 });
      run.compact("sed", "damage");
      const after = offered(run, fitting);
      expect(after).toContain("sed");
      expect([after.has("grep"), after.has("edit")]).toEqual([false, false]);
    }
  });

  it("halves SED like any skill later, and offers it as NEW once it is dropped", () => {
    const run = compacting({ grep: 5, edit: 5 }, "bash");
    run.compact("sed", "damage");
    run.ranks.sed = 5;
    expect(run.context).toBe(76);
    expect(run.offerCompaction()).toEqual(["sed"]);
    run.compact("sed", "damage");
    expect(run.ranks.sed).toBe(2);
    run.compact("sed", "damage");
    run.compact("sed", "damage");
    expect([run.ranks.sed, run.context]).toEqual([0, 0]);
    expect(choiceCard(run, "sed").tag).toBe("NEW");
    expect(offered(run, false)).toContain("sed");
  });

  it("costs 20k for SED's first rank and 14k for each later one, on its cards too", () => {
    const run = compacting({ grep: 5, edit: 5 }, "bash");
    const cost = (card: ReturnType<typeof choiceCard>) => card.stats.find(({ label }) => label === "CONTEXT");
    expect(cost(compactingCard(run, "sed"))).toMatchObject({ now: "90K", next: "20K" });
    run.compact("sed", "damage");
    expect(cost(choiceCard(run, "sed"))).toMatchObject({ now: "20K", next: "34K" });
    Object.assign(run.ranks, { sed: 1, bash: 4, subagent: 1 });
    expect([run.context, run.overflows("sed")]).toEqual([92, true]);
    run.ranks.subagent = 0;
    expect(run.overflows("sed")).toBe(false);
  });
});

describe("the merge into XARGS", () => {
  it("offers XARGS for Grep and Bash at rank 5, the held pick counted, and frees 95k", () => {
    const run = compacting({ grep: 5, bash: 4 }, "bash");
    expect(run.context).toBe(100);
    expect(run.offerCompaction()).toEqual(["xargs", "bash", "grep"]);
    expect(compactingCard(run, "xargs").tag).toBe("MERGE GREP + BASH");
    run.compact("xargs", "damage");
    expect(run.ranks).toEqual({ ...NO_SKILLS, xargs: 1 });
    expect([run.context, run.held]).toEqual([20, undefined]);
    const after = offered(run, false);
    expect([after.has("xargs"), after.has("edit"), after.has("subagent")]).toEqual([true, true, true]);
    expect([after.has("grep"), after.has("bash"), after.has("sed")]).toEqual([false, false, false]);
  });
});
