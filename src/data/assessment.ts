/*
 * PCOS assessment — questions, options and (placeholder) scoring.
 *
 * EDIT THE QUESTIONS HERE. `weight` is a TEMPORARY stand-in for the trained model: how much that
 * answer pushes the estimate up (+) or down (−). `value` is the actual feature value sent to the
 * knowledge base (0/1 for yes-no features, a number for bmi/age_yrs/period_days/marriage_years).
 * When the real model is connected, replace `predictRisk()` with the model's output (score + SHAP
 * values) — the screens and the knowledge base only read what it returns.
 *
 * Steps marked "model feature" are 1 of the 11 features the trained model uses (confirmed
 * 2026-12-04). Steps marked "extra" are app-only questions, not seen by the model, kept to
 * personalise exercise/sleep advice and to apply the pregnancy safety filter.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type FeatureKey =
  | 'bmi' | 'weight_gain' | 'hair_growth' | 'pimples' | 'hair_loss' | 'skin_darkening'
  | 'cycle_irregular' | 'period_days' | 'fast_food' | 'age_yrs' | 'marriage_years'
  | 'regular_exercise' | 'sleep_quality' | 'pregnant';
export type FeatureIconName = 'scale' | 'cycle' | 'hormone' | 'activity' | 'sleep' | 'food' | 'info';

export const FEATURES: Record<FeatureKey, { label: string; icon: FeatureIconName }> = {
  bmi: { label: 'BMI / Weight', icon: 'scale' },
  weight_gain: { label: 'Recent weight gain', icon: 'scale' },
  hair_growth: { label: 'Extra hair growth', icon: 'hormone' },
  pimples: { label: 'Acne / pimples', icon: 'hormone' },
  hair_loss: { label: 'Hair thinning', icon: 'hormone' },
  skin_darkening: { label: 'Skin darkening', icon: 'hormone' },
  cycle_irregular: { label: 'Cycle regularity', icon: 'cycle' },
  period_days: { label: 'Period length', icon: 'cycle' },
  fast_food: { label: 'Fast food', icon: 'food' },
  age_yrs: { label: 'Age', icon: 'info' },
  marriage_years: { label: 'Years of marriage', icon: 'info' },
  regular_exercise: { label: 'Physical activity', icon: 'activity' },
  sleep_quality: { label: 'Sleep quality', icon: 'sleep' },
  pregnant: { label: 'Pregnancy', icon: 'info' },
};

export type Option = { id: string; label: string; detail?: string; weight: number; value: number | string };
export type NumberConfig = { min: number; max: number; unit: string; placeholder: string; decimal?: boolean; skip?: { label: string; value: number } };
export type Step = {
  id: FeatureKey;
  feature: FeatureKey;
  section: string;
  intro: string;
  question: string;
  why: string;
  /** Default 'choice' (chip options). 'number'/'height_weight' collect a raw value instead — SRS Appendix B.1 (final). */
  kind?: 'choice' | 'number' | 'height_weight';
  options?: Option[];
  number?: NumberConfig;
  heightWeight?: { height: NumberConfig; weight: NumberConfig };
};

export const STEPS: Step[] = [
  {
    id: 'bmi',
    feature: 'bmi',
    section: 'Body & Weight',
    intro: 'A quick check on your current body measurements.',
    question: 'What is your height and weight?',
    why: 'Weight can affect insulin and hormone levels, which are linked to PCOS. Your BMI is calculated automatically from these.',
    kind: 'height_weight',
    heightWeight: {
      height: { min: 120, max: 220, unit: 'cm', placeholder: 'e.g. 162' },
      weight: { min: 30, max: 200, unit: 'kg', placeholder: 'e.g. 58', decimal: true },
    },
  },
  {
    id: 'weight_gain',
    feature: 'weight_gain',
    section: 'Body & Weight',
    intro: 'Changes in weight without a clear reason are worth noting.',
    question: 'In the last few months, have you gained weight without changing your diet?',
    why: 'Unexplained weight gain is a common early sign linked to PCOS.',
    options: [
      { id: 'no', label: 'No', weight: -0.02, value: 0 },
      { id: 'yes', label: 'Yes', weight: 0.1, value: 1 },
    ],
  },
  {
    id: 'hair_growth',
    feature: 'hair_growth',
    section: 'Skin & Hair',
    intro: 'Some changes can point to higher androgen levels.',
    question: 'Do you notice more hair growth on your face or body than before?',
    why: 'Higher androgen (male hormone) levels often show up as extra hair growth.',
    options: [
      { id: 'no', label: 'No', weight: -0.03, value: 0 },
      { id: 'yes', label: 'Yes', weight: 0.12, value: 1 },
    ],
  },
  {
    id: 'pimples',
    feature: 'pimples',
    section: 'Skin & Hair',
    intro: 'Skin changes can also reflect hormone levels.',
    question: 'Do you have ongoing acne or pimples, especially along the jawline?',
    why: 'Persistent acne is a common androgen-related sign in PCOS.',
    options: [
      { id: 'no', label: 'No', weight: -0.02, value: 0 },
      { id: 'yes', label: 'Yes', weight: 0.08, value: 1 },
    ],
  },
  {
    id: 'hair_loss',
    feature: 'hair_loss',
    section: 'Skin & Hair',
    intro: 'Hair thinning from the scalp is another sign we track.',
    question: 'Have you noticed more hair thinning or hair loss from your scalp?',
    why: 'Scalp hair thinning can also be an androgen-related sign in PCOS.',
    options: [
      { id: 'no', label: 'No', weight: -0.02, value: 0 },
      { id: 'yes', label: 'Yes', weight: 0.07, value: 1 },
    ],
  },
  {
    id: 'skin_darkening',
    feature: 'skin_darkening',
    section: 'Skin & Hair',
    intro: 'Patches of darker skin can be a useful signal too.',
    question: 'Have you noticed darker, velvety patches of skin, like on the neck or underarms?',
    why: 'This can be a sign of insulin resistance, which is common in PCOS.',
    options: [
      { id: 'no', label: 'No', weight: -0.02, value: 0 },
      { id: 'yes', label: 'Yes', weight: 0.1, value: 1 },
    ],
  },
  {
    id: 'cycle_irregular',
    feature: 'cycle_irregular',
    section: 'Menstrual History',
    intro: 'Tell us about your cycle patterns.',
    question: 'How regular are your cycles?',
    why: 'Cycle irregularity is one of the strongest early signs used in PCOS risk prediction.',
    options: [
      { id: 'regular', label: 'Very regular', detail: 'Every 21–35 days', weight: -0.08, value: 0 },
      { id: 'somewhat', label: 'Somewhat irregular', detail: 'Varies by more than 7 days', weight: 0.14, value: 1 },
      { id: 'highly', label: 'Highly irregular', detail: 'Often skipped or very unpredictable', weight: 0.25, value: 1 },
    ],
  },
  {
    id: 'period_days',
    feature: 'period_days',
    section: 'Menstrual History',
    intro: 'How long your period usually lasts.',
    question: 'How many days does your period usually last?',
    why: 'Periods lasting longer than usual are worth a doctor’s check.',
    kind: 'number',
    number: { min: 0, max: 12, unit: 'days', placeholder: 'e.g. 6' },
  },
  {
    id: 'fast_food',
    feature: 'fast_food',
    section: 'Lifestyle',
    intro: 'What you eat day to day matters.',
    question: 'How often do you eat fried or fast food?',
    why: 'Frequent fried or fast food is linked to insulin resistance in PCOS.',
    options: [
      { id: 'rarely', label: 'Rarely or never', weight: -0.03, value: 0 },
      { id: 'often', label: 'A few times a week or more', weight: 0.08, value: 1 },
    ],
  },
  {
    id: 'regular_exercise',
    feature: 'regular_exercise',
    section: 'Lifestyle',
    intro: 'How much you move during a typical week. (extra — personalises your exercise plan)',
    question: 'How many days a week are you active for 30 minutes or more?',
    why: 'Regular activity improves insulin sensitivity. This isn’t part of the prediction model, but it shapes your exercise tips.',
    options: [
      { id: 'low', label: '0 – 1 days', detail: 'Mostly inactive', weight: 0.1, value: 0 },
      { id: 'some', label: '2 – 3 days', detail: 'Somewhat active', weight: -0.04, value: 1 },
      { id: 'high', label: '4 or more days', detail: 'Active most days', weight: -0.12, value: 1 },
    ],
  },
  {
    id: 'sleep_quality',
    feature: 'sleep_quality',
    section: 'Sleep',
    intro: 'Rest plays a part in hormone balance. (extra — personalises your lifestyle tips)',
    question: 'How would you rate your sleep most nights?',
    why: 'Poor or short sleep can disrupt hormones and blood sugar. This isn’t part of the prediction model, but it shapes your lifestyle tips.',
    options: [
      { id: 'good', label: 'Good', detail: '7–9 hours, usually restful', weight: -0.08, value: 'good' },
      { id: 'fair', label: 'Fair', detail: 'Sometimes short or broken', weight: 0.03, value: 'fair' },
      { id: 'poor', label: 'Poor', detail: 'Often under 6 hours or restless', weight: 0.09, value: 'poor' },
    ],
  },
  {
    id: 'pregnant',
    feature: 'pregnant',
    section: 'Sleep',
    intro: 'One last check before your results. (extra — keeps your plan safe)',
    question: 'Are you currently pregnant?',
    why: 'If you’re pregnant, we hide weight-loss and intense-exercise advice and point you to your doctor instead.',
    options: [
      { id: 'no', label: 'No', weight: 0, value: 0 },
      { id: 'yes', label: 'Yes', weight: 0, value: 1 },
    ],
  },
  {
    id: 'age_yrs',
    feature: 'age_yrs',
    section: 'About You',
    intro: 'A couple of background details — used by the model, not by your lifestyle plan.',
    question: 'What is your age?',
    why: 'Age is one of the model’s input features, used only for the risk estimate.',
    kind: 'number',
    number: { min: 18, max: 49, unit: 'years', placeholder: 'e.g. 27' },
  },
  {
    id: 'marriage_years',
    feature: 'marriage_years',
    section: 'About You',
    intro: 'Optional — used by the model, not by your lifestyle plan.',
    question: 'How many years have you been married?',
    why: 'This is one of the model’s input features. Use 0 if it doesn’t apply to you.',
    kind: 'number',
    number: { min: 0, max: 30, unit: 'years', placeholder: 'e.g. 3', skip: { label: 'Not married', value: 0 } },
  },
];

/* The 11 features the trained model uses (confirmed 2026-12-04) */
const MODEL_FEATURES: FeatureKey[] = [
  'age_yrs', 'bmi', 'weight_gain', 'hair_growth', 'pimples', 'hair_loss',
  'skin_darkening', 'cycle_irregular', 'fast_food', 'period_days', 'marriage_years',
];

export type Answers = Partial<Record<FeatureKey, string>>;
export type Contribution = { feature: FeatureKey; label: string; icon: FeatureIconName; value: number; answer: string; modelValue?: number | string };
export type ModelInput = Partial<Record<FeatureKey, number | string>>;
export type Shap = { feature: FeatureKey; value: number }[];
export type RiskResult = {
  score: number;
  band: string;
  contributions: Contribution[];
  input: ModelInput;
  shap: Shap;
  answers: Answers;
  date: string;
  sample?: boolean;
};

const BASE_RISK = 0.3;

/** 'bmi' answers store "height,weight" (cm,kg); the simulator may instead store a plain BMI number. */
export function bmiFromAnswer(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  if (raw.includes(',')) {
    const [h, w] = raw.split(',').map(Number);
    return h > 0 && w > 0 ? w / (h / 100) ** 2 : undefined;
  }
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/* Placeholder weight buckets for raw-number features, matching the old chip boundaries. */
const WEIGHT_RULES: Partial<Record<FeatureKey, (v: number) => number>> = {
  age_yrs: (v) => (v < 20 ? 0.01 : v < 30 ? 0 : v < 40 ? 0.02 : 0.03),
  bmi: (v) => (v < 18.5 ? 0.02 : v < 23 ? -0.06 : v < 27.5 ? 0.1 : 0.2),
  period_days: (v) => (v <= 4 ? -0.02 : v <= 7 ? 0 : 0.06),
  marriage_years: () => 0,
};

function numericContribution(step: Step, raw: string | undefined): { value: number; answer: string } | null {
  if (step.kind === 'height_weight') {
    const bmi = bmiFromAnswer(raw);
    return bmi === undefined ? null : { value: bmi, answer: `BMI ${bmi.toFixed(1)}` };
  }
  const n = Number(raw);
  if (raw === undefined || raw === '' || !Number.isFinite(n)) return null;
  if (step.id === 'marriage_years' && n === 0) return { value: 0, answer: 'Not married' };
  return { value: n, answer: `${n} ${step.number?.unit ?? ''}`.trim() };
}

/** PLACEHOLDER MODEL — replace with the real prediction pipeline. */
export function predictRisk(answers: Answers): RiskResult {
  const allContributions = STEPS.map((step) => {
    const f = FEATURES[step.feature];
    if (step.kind === 'number' || step.kind === 'height_weight') {
      const parsed = numericContribution(step, answers[step.id]);
      const weight = parsed ? (WEIGHT_RULES[step.feature]?.(parsed.value) ?? 0) : 0;
      return { feature: step.feature, label: f.label, icon: f.icon, value: weight, answer: parsed?.answer ?? '—', modelValue: parsed?.value };
    }
    const opt = step.options?.find((o) => o.id === answers[step.id]);
    return {
      feature: step.feature,
      label: f.label,
      icon: f.icon,
      value: opt ? opt.weight : 0,
      answer: opt?.label ?? '—',
      modelValue: opt?.value,
    };
  });

  // Score, Key Insights and the SHAP screen only ever reflect the 11 model features (not regular_exercise,
  // sleep_quality or pregnant — those are app-only questions, excluded from the model's feature set).
  const contributions = allContributions
    .filter((c) => MODEL_FEATURES.includes(c.feature))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));

  const raw = BASE_RISK + contributions.reduce((sum, c) => sum + c.value, 0);
  const score = Math.round(Math.min(0.97, Math.max(0.03, raw)) * 100);
  const band = score >= 60 ? 'Higher risk' : score >= 30 ? 'Moderate risk' : 'Lower risk'; // SRS BR-02 (final, Dec 2026)

  const input: ModelInput = {};
  allContributions.forEach((c) => {
    if (c.modelValue !== undefined) input[c.feature] = c.modelValue;
  });
  const shap: Shap = contributions.map((c) => ({ feature: c.feature, value: c.value }));

  return { score, band, contributions, input, shap, answers: { ...answers }, date: new Date().toISOString() };
}

/* ---------- Result storage (on this phone until a back-end is connected) ---------- */
const LATEST_KEY = 'pcos-latest-result';
const SAVED_KEY = 'pcos-saved-results';

let latest: RiskResult | null = null; // most recent assessment
let viewing: RiskResult | null = null; // result open on Results / SHAP (latest or one from history)

export function setLatestResult(result: RiskResult) {
  latest = result;
  viewing = result;
  AsyncStorage.setItem(LATEST_KEY, JSON.stringify(result)).catch(() => {});
}

/** Open a specific result (e.g. from Progress history) on the Results screen. */
export function viewResult(result: RiskResult) {
  viewing = result;
}

export function getViewingResult() {
  return viewing ?? latest;
}

export async function loadLatestResult(): Promise<RiskResult | null> {
  if (latest) return latest;
  try {
    const raw = await AsyncStorage.getItem(LATEST_KEY);
    latest = raw ? (JSON.parse(raw) as RiskResult) : null;
  } catch {
    latest = null;
  }
  return latest;
}

export async function readSavedResults(): Promise<RiskResult[]> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_KEY);
    return raw ? (JSON.parse(raw) as RiskResult[]) : [];
  } catch {
    return [];
  }
}

export async function saveResult(result: RiskResult): Promise<boolean> {
  try {
    const list = await readSavedResults();
    if (!list.some((r) => r.date === result.date)) list.unshift(result);
    await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, 50)));
    return true;
  } catch {
    return false;
  }
}

export async function isResultSaved(result: RiskResult): Promise<boolean> {
  return (await readSavedResults()).some((r) => r.date === result.date);
}

/** Latest result for screens like Home (null until an assessment is taken). */
export function useLatestResult() {
  const [result, setResult] = useState<RiskResult | null>(latest);
  // Re-check every time the screen comes into focus (e.g. back on Home after an assessment).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadLatestResult().then(async (r) => {
        const fallback = r ?? (await readSavedResults())[0] ?? null;
        if (alive) setResult(fallback);
      });
      return () => {
        alive = false;
      };
    }, []),
  );
  return result;
}

/** Privacy & Data → "Delete my data": forget results in memory (storage is cleared by the caller). */
export function forgetResults() {
  latest = null;
  viewing = null;
}
