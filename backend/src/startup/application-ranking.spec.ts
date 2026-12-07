import { rankApplications } from './application-ranking';
import { calculatorLevels } from './calculator-levels';
import { StartupService } from './startup.service';
import { Startup } from 'src/entities/startup.entity';
import { CalculatorQuestionAnswer } from 'src/entities/calculator-question-answer.entity';

const levels = (tech: number, devel = 0) =>
  calculatorLevels([
    { category: 'Technology', score: tech },
    { category: 'Product Development', score: devel },
  ]);

const rankOf = (m: Map<number, { rank: number }>) =>
  [...m.entries()].sort((a, b) => a[1].rank - b[1].rank).map(([id]) => id);

describe('rankApplications', () => {
  it('puts the higher technology level first', () => {
    const m = rankApplications([
      { id: 1, levels: levels(4), uratAnswered: 18 },
      { id: 2, levels: levels(5, 4), uratAnswered: 3 },
    ]);
    expect(rankOf(m)).toEqual([2, 1]);
  });

  it('breaks a level tie on URAT answers, then on who applied first', () => {
    const m = rankApplications([
      { id: 3, levels: levels(5), uratAnswered: 10 },
      { id: 2, levels: levels(5), uratAnswered: 18 },
      { id: 1, levels: levels(5), uratAnswered: 10 },
    ]);
    expect(rankOf(m)).toEqual([2, 1, 3]);
  });

  it('ignores the commercialization level', () => {
    const commercial = calculatorLevels([
      { category: 'Technology', score: 5 },
      { category: 'Product Development', score: 1 },
      { category: 'Product Definition/Design', score: 1 },
      { category: 'Competitive Landscape', score: 3 },
      { category: 'Team', score: 2 },
      { category: 'Go-To-Market', score: 1 },
    ]);
    expect(commercial.commercializationLevel).toBe(3);
    const m = rankApplications([
      { id: 1, levels: commercial, uratAnswered: 1 },
      { id: 2, levels: levels(5), uratAnswered: 5 },
    ]);
    expect(rankOf(m)).toEqual([2, 1]);
  });

  it('ranks a skipped calculator below any answered one', () => {
    const m = rankApplications([
      { id: 1, levels: null, uratAnswered: 18 },
      { id: 2, levels: levels(1), uratAnswered: 0 },
    ]);
    expect(rankOf(m)).toEqual([2, 1]);
    expect(m.get(1)).toMatchObject({ technologyLevel: null });
  });
});

describe('StartupService.attachApplicationRanking', () => {
  it('ranks pending startups only, counting non-blank URAT answers', async () => {
    const pending1 = { id: 1, qualificationStatus: 1 } as Startup;
    const pending2 = { id: 2, qualificationStatus: 1 } as Startup;
    const qualified = { id: 3, qualificationStatus: 3 } as Startup;
    const em = {
      find: jest.fn((entity: unknown) =>
        Promise.resolve(
          entity === CalculatorQuestionAnswer
            ? [
                {
                  startup: { id: 2 },
                  question: { category: 'Technology', score: 5 },
                },
              ]
            : [
                { startup: { id: 1 }, response: 'yes' },
                { startup: { id: 1 }, response: '   ' },
              ],
        ),
      ),
    };
    const service = new StartupService(
      em as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await service.attachApplicationRanking([pending1, pending2, qualified]);

    expect(pending2.applicationRanking).toMatchObject({
      rank: 1,
      technologyLevel: 5,
    });
    expect(pending1.applicationRanking).toMatchObject({
      rank: 2,
      uratAnswered: 1,
    });
    expect(qualified.applicationRanking).toBeUndefined();
  });
});
