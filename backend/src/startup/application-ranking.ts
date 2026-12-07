import { CalculatorLevels } from './calculator-levels';

export type ApplicationRanking = {
  /** 1 is reviewed first. */
  rank: number;
  technologyLevel: number | null;
  commercializationLevel: number | null;
  /** URAT questions with a non-blank answer. */
  uratAnswered: number;
};

type Candidate = {
  id: number;
  levels: CalculatorLevels | null;
  uratAnswered: number;
};

/**
 * Review order for pending applications. URAT answers are free text stored with
 * a constant score of 1, so they cannot rank; the calculator levels can.
 * Ties go to the fuller URAT, then to whoever applied first.
 */
export function rankApplications(
  candidates: Candidate[],
): Map<number, ApplicationRanking> {
  const levelSum = (c: Candidate) =>
    c.levels ? c.levels.technologyLevel + c.levels.commercializationLevel : -1;
  const ordered = [...candidates].sort(
    (a, b) =>
      levelSum(b) - levelSum(a) ||
      b.uratAnswered - a.uratAnswered ||
      // Ids are assigned in application order; startups carry no timestamp.
      a.id - b.id,
  );

  return new Map(
    ordered.map((c, i) => [
      c.id,
      {
        rank: i + 1,
        technologyLevel: c.levels?.technologyLevel ?? null,
        commercializationLevel: c.levels?.commercializationLevel ?? null,
        uratAnswered: c.uratAnswered,
      },
    ]),
  );
}
