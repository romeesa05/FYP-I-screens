/*
 * Demo users for the "Your Plan" screen, alongside the real assessment result.
 *
 * The knowledge base (recommendations.js) takes the model's output: { score, input, shap }.
 * assessment.ts's predictRisk() already returns that shape, so a real assessment result can be
 * passed into getRecommendations() directly — no translation layer needed.
 */

export const SAMPLE_USERS = [
  {
    id: 'sample-1',
    label: 'Ayesha',
    note: 'Higher risk, healthy weight, irregular cycle, acne',
    data: {
      score: 78,
      input: { bmi: 21.5, pregnant: 0, weight_gain: 0, hair_growth: 1, pimples: 1, skin_darkening: 1, hair_loss: 0, fast_food: 0, regular_exercise: 0, cycle_irregular: 1, period_days: 10 },
      shap: [
        { feature: 'cycle_irregular', value: 0.25 },
        { feature: 'skin_darkening', value: 0.15 },
        { feature: 'hair_growth', value: 0.1 },
        { feature: 'regular_exercise', value: 0.05 },
        { feature: 'bmi', value: -0.08 },
      ],
    },
  },
  {
    id: 'sample-2',
    label: 'Sana',
    note: 'Moderate risk, obese, weight gain, fast food',
    data: {
      score: 52,
      input: { bmi: 31.2, pregnant: 0, weight_gain: 1, hair_growth: 0, pimples: 0, skin_darkening: 0, hair_loss: 0, fast_food: 1, regular_exercise: 0, cycle_irregular: 0 },
      shap: [
        { feature: 'bmi', value: 0.2 },
        { feature: 'weight_gain', value: 0.15 },
        { feature: 'fast_food', value: 0.08 },
      ],
    },
  },
  {
    id: 'sample-3',
    label: 'Hira',
    note: 'Low risk, healthy weight, active',
    data: {
      score: 18,
      input: { bmi: 22, pregnant: 0, weight_gain: 0, hair_growth: 0, pimples: 0, skin_darkening: 0, hair_loss: 0, fast_food: 0, regular_exercise: 1, cycle_irregular: 0 },
      shap: [
        { feature: 'regular_exercise', value: -0.12 },
        { feature: 'bmi', value: -0.05 },
      ],
    },
  },
  {
    id: 'sample-4',
    label: 'Maryam',
    note: 'Pregnant, overweight, weight gain',
    data: {
      score: 45,
      input: { bmi: 27, pregnant: 1, weight_gain: 1, hair_growth: 0, pimples: 0, skin_darkening: 0, hair_loss: 0, fast_food: 0, regular_exercise: 1, cycle_irregular: 0 },
      shap: [
        { feature: 'bmi', value: 0.12 },
        { feature: 'weight_gain', value: 0.09 },
      ],
    },
  },
];

