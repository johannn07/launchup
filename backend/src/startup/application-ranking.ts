import { CalculatorLevels } from './calculator-levels';

export type ApplicationRanking = {
  /** 1 is reviewed first. */
  rank: number;
  technologyLevel: number | null;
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
 * a constant score of 1, so they cannot rank; the calculator's technology level
 * can. Its commercialization level is left out: the papers do not define it.
 * Ties go to the fuller URAT, then to whoever applied first.
 */
export function rankApplications(
  candidates: Candidate[],
): Map<number, ApplicationRanking> {
  const level = (c: Candidate) => c.levels?.technologyLevel ?? -1;
  const ordered = [...candidates].sort(
    (a, b) =>
      level(b) - level(a) ||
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
        uratAnswered: c.uratAnswered,
      },
    ]),
  );
}
