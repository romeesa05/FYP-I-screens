/* Types for recommendations.js (plain JS, same format as the web version). */
export type Recommendation = {
  id: string;
  category: 'nutrition' | 'exercise' | 'lifestyle' | 'safety';
  title: string;
  text: string;
  how?: string;
  caution?: string;
  sources: string[];
  reason: string;
  learn?: { label: string; url: string };
};

export const SOURCES: Record<string, { short: string; citation: string; url: string }>;

export function getRecommendations(model: {
  score: number;
  input?: object;
  shap?: { feature: string; value: number }[];
}): { band: string } & Record<Recommendation['category'], Recommendation[]>;
