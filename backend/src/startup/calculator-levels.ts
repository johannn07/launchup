import { CalculatorCategory } from '../entities/enums/calculator-category.enum';

export type CalculatorLevels = {
  technologyLevel: number;
  commercializationLevel: number;
  technologyScore: number;
  productDevelopment: number;
  productDefinition: number;
  competitiveLandscape: number;
  team: number;
  goToMarket: number;
  supplyChain: number;
};

/**
 * Technology and commercialization levels from the application's calculator step.
 * Pure so the review dialog, the pending ranking and the level pre-fill agree.
 * Thresholds are the original calculator's, unchanged.
 */
export function calculatorLevels(
  answers: { category: string; score: number }[],
): CalculatorLevels {
  const sum = (category: CalculatorCategory) =>
    answers
      .filter((a) => a.category.toLowerCase() === category.toLowerCase())
      .reduce((total, a) => total + a.score, 0);

  const technologyScore = sum(CalculatorCategory.Technology);
  const productDevelopment = sum(CalculatorCategory.Product_Development);
  const productDefinition = sum(CalculatorCategory.Product_Definition_Design);
  const competitiveLandscape = sum(CalculatorCategory.Competitive_Landscape);
  const team = sum(CalculatorCategory.Team);
  const goToMarket = sum(CalculatorCategory.Go_To_Market);
  const supplyChain = sum(CalculatorCategory.Manufacturing_Supply_Chain);

  let technologyLevel = 1;
  if (technologyScore >= 4) technologyLevel = 4;
  if (technologyScore >= 5) technologyLevel = 5;
  if (productDevelopment >= 2 && productDefinition >= 3) technologyLevel = 6;
  if (productDevelopment >= 3) technologyLevel = 7;
  if (productDevelopment >= 4) technologyLevel = 8;
  if (productDevelopment >= 5) technologyLevel = 9;

  let commercializationLevel = 1;
  if (competitiveLandscape >= 2 && team === 2) commercializationLevel = 2;
  if (
    productDevelopment >= 1 &&
    productDefinition >= 1 &&
    competitiveLandscape >= 3 &&
    team >= 2 &&
    goToMarket >= 1
  ) {
    commercializationLevel = 3;
  }
  if (
    productDefinition >= 2 &&
    competitiveLandscape >= 4 &&
    team >= 2 &&
    goToMarket >= 2 &&
    supplyChain >= 1
  ) {
    commercializationLevel = 4;
  }
  if (
    productDefinition >= 4 &&
    competitiveLandscape >= 5 &&
    team >= 3 &&
    goToMarket >= 3 &&
    supplyChain >= 2
  ) {
    commercializationLevel = 5;
  }
  if (productDefinition >= 5 && team >= 4 && goToMarket >= 4) {
    commercializationLevel = 6;
  }
  if (team >= 4 && supplyChain >= 3) commercializationLevel = 7;
  if (team >= 5 && supplyChain >= 4) commercializationLevel = 8;
  if (team >= 5 && supplyChain >= 5) commercializationLevel = 9;

  return {
    technologyLevel,
    commercializationLevel,
    technologyScore,
    productDevelopment,
    productDefinition,
    competitiveLandscape,
    team,
    goToMarket,
    supplyChain,
  };
}
