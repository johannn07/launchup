import { calculatorLevels } from './calculator-levels';
import { UratQuestionAnswer } from 'src/entities/urat-question-answer.entity';
import { StartupService } from './startup.service';

const pick = (pairs: [string, number][]) =>
  pairs.map(([category, score]) => ({ category, score }));

describe('calculatorLevels', () => {
  it('stays at level 1 with no answers', () => {
    const r = calculatorLevels([]);
    expect([r.technologyLevel, r.commercializationLevel]).toEqual([1, 1]);
  });

  // Pinned from the original thresholds: stages 1 to 3 do not lift the level.
  it.each([
    [3, 1],
    [4, 4],
    [5, 5],
  ])('technology stage %i gives technology level %i', (stage, level) => {
    expect(
      calculatorLevels(pick([['Technology', stage]])).technologyLevel,
    ).toBe(level);
  });

  it('product development overrides the technology stage', () => {
    const r = calculatorLevels(
      pick([
        ['Technology', 5],
        ['Product Development', 4],
      ]),
    );
    expect(r.technologyLevel).toBe(8);
  });

  it('matches categories case-insensitively', () => {
    expect(calculatorLevels(pick([['TECHNOLOGY', 5]])).technologyLevel).toBe(5);
  });

  it('reaches commercialization level 3 only with every required category', () => {
    const base: [string, number][] = [
      ['Product Development', 1],
      ['Product Definition/Design', 1],
      ['Competitive Landscape', 3],
      ['Team', 2],
      ['Go-To-Market', 1],
    ];
    expect(calculatorLevels(pick(base)).commercializationLevel).toBe(3);
    expect(
      calculatorLevels(pick(base.slice(0, 4))).commercializationLevel,
    ).toBe(2);
  });
});

describe('StartupService.getApplicationAnswers', () => {
  function build(urat: unknown[], calculator: unknown[]) {
    const em = {
      find: jest.fn((entity: unknown) =>
        Promise.resolve(entity === UratQuestionAnswer ? urat : calculator),
      ),
    };
    return new StartupService(em as any, {} as any, {} as any, {} as any);
  }

  const urat = (readinessType: string, question: string) => ({
    response: `answer to ${question}`,
    uratQuestion: { readinessType, question },
  });

  it('orders URAT answers by the canonical dimension order', async () => {
    const service = build(
      [
        urat('Investment', 'i1'),
        urat('Technology', 't1'),
        urat('Market', 'm1'),
        urat('Technology', 't2'),
      ],
      [],
    );
    const { urat: rows } = await service.getApplicationAnswers(1);
    expect(rows.map((r) => r.question)).toEqual(['t1', 't2', 'm1', 'i1']);
  });

  it('returns null levels when the calculator was skipped', async () => {
    const { levels, calculator } = await build([], []).getApplicationAnswers(1);
    expect(calculator).toEqual([]);
    expect(levels).toBeNull();
  });

  it('derives levels from the chosen calculator stages', async () => {
    const service = build(
      [],
      [
        {
          question: { category: 'Technology', question: 'Lab scale', score: 5 },
        },
      ],
    );
    const { levels, calculator } = await service.getApplicationAnswers(1);
    expect(calculator).toEqual([
      { category: 'Technology', statement: 'Lab scale', stage: 5 },
    ]);
    expect(levels).toEqual({ technologyLevel: 5, commercializationLevel: 1 });
  });
});
