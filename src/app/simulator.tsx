import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Circle, Path } from 'react-native-svg';

import { FlowHeader, cardShadow, useAppColors } from '@/components/pcos/AppParts';
import Icon from '@/components/pcos/Icon';
import { type Answers, type FeatureKey, type RiskResult, loadLatestResult, predictRisk, readSavedResults } from '@/data/assessment';
import { useAppTheme } from '@/theme/theme-context';
import { Font } from '@/theme/tokens';

/*
 * 7. What-If Lifestyle Simulator — matches screen 7 of the reference.
 * Sliders map back onto the assessment answers and re-run predictRisk(), so when the real model
 * replaces predictRisk the simulator uses it automatically.
 */
type SliderDef = {
  key: FeatureKey;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (v: number, answers: Answers) => string;
  parse: (answers: Answers) => number | undefined; // undefined = this result can't support the slider, so it is hidden
  toAnswer: (v: number, answers: Answers) => string;
};

/* Height and weight from the questionnaire's "height,weight" answer. */
const heightWeight = (answers: Answers) => {
  const [h, w] = (answers.bmi ?? '').split(',').map(Number);
  return h > 0 && w > 0 ? { h, w } : undefined;
};

// Only the fields the report marks as modifiable (Table 14): weight, which changes BMI, and fast-food intake.
const SLIDERS: SliderDef[] = [
  {
    key: 'bmi',
    label: 'Weight',
    min: 30,
    max: 200,
    step: 0.5,
    parse: (a) => heightWeight(a)?.w,
    format: (v, a) => `${v} kg · BMI ${(v / (heightWeight(a)!.h / 100) ** 2).toFixed(1)}`,
    toAnswer: (v, a) => `${heightWeight(a)!.h},${v}`,
  },
  {
    key: 'fast_food',
    label: 'Fried or fast food',
    min: 0,
    max: 1,
    step: 1,
    parse: (a) => (a.fast_food === 'often' ? 1 : a.fast_food === 'rarely' ? 0 : undefined),
    format: (v) => (v ? 'A few times a week or more' : 'Rarely or never'),
    toAnswer: (v) => (v ? 'often' : 'rarely'),
  },
];

const startValues = (answers: Answers) =>
  Object.fromEntries(SLIDERS.flatMap((s) => (s.parse(answers) === undefined ? [] : [[s.key, s.parse(answers)!]]))) as Record<string, number>;

export default function SimulatorScreen() {
  const c = useAppColors();
  const { scheme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [base, setBase] = useState<RiskResult | null | undefined>(undefined); // undefined = still loading
  const [values, setValues] = useState<Record<string, number>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [simulated, setSimulated] = useState<number | null>(null);

  useEffect(() => {
    loadLatestResult().then(async (r) => {
      const result = r ?? (await readSavedResults())[0] ?? null;
      setBase(result);
      if (result?.answers) setValues(startValues(result.answers));
    });
  }, []);

  const statusBar = <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;

  if (base === undefined) return <View style={[styles.screen, { backgroundColor: c.page }]}>{statusBar}</View>;

  if (!base?.answers) {
    return (
      <View style={[styles.screen, { backgroundColor: c.page }]}>
        {statusBar}
        <FlowHeader title="What-If Simulator" />
        <View style={styles.main}>
          <View style={[styles.card, { backgroundColor: c.card }, cardShadow(c)]}>
            <Text style={[styles.cardTitle, { color: c.text }]}>Take the assessment first</Text>
            <Text style={[styles.emptyText, { color: c.text2 }]}>
              The simulator starts from your latest risk estimate, so it needs one assessment before you can try changes.
            </Text>
            <Pressable
              onPress={() => router.replace('/assessment')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primary, { backgroundColor: c.periwinkle }, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>Start Assessment</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  const answers = base.answers;

  const change = (key: string, v: number) => {
    setValues((s) => ({ ...s, [key]: v }));
    setTouched((t) => ({ ...t, [key]: true }));
  };

  const simulate = () => {
    const next: Answers = { ...answers };
    SLIDERS.forEach((s) => {
      if (touched[s.key]) next[s.key] = s.toAnswer(values[s.key], answers);
    });
    setSimulated(predictRisk(next).score);
  };

  const reset = () => {
    setValues(startValues(answers));
    setTouched({});
    setSimulated(null);
  };

  const diff = simulated == null ? null : simulated - base.score;

  return (
    <View style={[styles.screen, { backgroundColor: c.page }]}>
      {statusBar}
      <FlowHeader title="What-If Simulator">
        <Text style={[styles.subtitle, { color: c.text2 }]}>See how lifestyle changes may affect your risk score.</Text>
      </FlowHeader>

      <ScrollView contentContainerStyle={[styles.main, { paddingBottom: insets.bottom + 32 }]}>
        <View style={[styles.divider, { backgroundColor: c.optionBorder }]} />
        <Text style={[styles.heading, { color: c.text }]} accessibilityRole="header">
          Adjust Your Lifestyle
        </Text>

        <View style={styles.sliders}>
          {SLIDERS.filter((def) => values[def.key] !== undefined).map((def) => (
            <View key={def.key}>
              <View style={styles.sliderTop}>
                <Text style={[styles.sliderLabel, { color: c.text }]}>{def.label}</Text>
                <Text style={[styles.sliderValue, { color: c.text2 }]}>{def.format(values[def.key], answers)}</Text>
              </View>
              <Slider
                value={values[def.key]}
                minimumValue={def.min}
                maximumValue={def.max}
                step={def.step}
                onValueChange={(v) => change(def.key, v)}
                minimumTrackTintColor={def.key === 'bmi' ? c.flMaroon : c.tlPlum}
                maximumTrackTintColor={c.track}
                thumbTintColor={c.periwinkle}
                accessibilityLabel={def.label}
                style={styles.slider}
              />
            </View>
          ))}
        </View>

        <Pressable
          onPress={simulate}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, { backgroundColor: c.periwinkle }, pressed && styles.pressed]}>
          <Text style={styles.primaryText}>Simulate Changes</Text>
        </Pressable>
        <Pressable
          onPress={reset}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.outline,
            { borderColor: scheme === 'dark' ? c.optionBorder : c.tlMaroon, backgroundColor: c.card },
            pressed && styles.pressed,
          ]}>
          <Text style={[styles.outlineText, { color: scheme === 'dark' ? c.text : c.tlMaroon }]}>Reset</Text>
        </Pressable>

        <View style={styles.estimates} accessibilityLiveRegion="polite">
          <View style={[styles.estimate, { backgroundColor: c.estCurrent }]}>
            <Text style={[styles.estimateLabel, { color: c.text2 }]}>Current Estimate</Text>
            <Text style={[styles.estimateValue, { color: c.text }]}>{base.score}%</Text>
          </View>
          <View style={[styles.estimate, { backgroundColor: c.estSim }]}>
            <Text style={[styles.estimateLabel, { color: c.text2 }]}>Simulated Estimate</Text>
            <Text style={[styles.estimateValue, { color: c.text }]}>{simulated == null ? '—' : `${simulated}%`}</Text>
            {diff != null && (
              <Text style={[styles.estimateDiff, { color: c.tlPlum }]}>
                {diff === 0 ? 'No change' : `${diff < 0 ? '−' : '+'}${Math.abs(diff)} points`}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.note}>
          <Icon size={16} color={c.text2} strokeWidth={1.8}>
            <Circle cx={12} cy={12} r={9} />
            <Path d="M12 11v5M12 8h.01" />
          </Icon>
          <Text style={[styles.noteText, { color: c.text2 }]}>
            This is a simulated estimate, not a guarantee of prevention or treatment. The model may not capture every relationship
            between lifestyle and PCOS.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { paddingHorizontal: 24, paddingTop: 4 },
  subtitle: { marginTop: 4, marginLeft: 40, maxWidth: 300, fontFamily: Font.regular, fontSize: 14, lineHeight: 20 },
  divider: { height: 1, marginTop: 6, marginBottom: 20 },
  heading: { fontFamily: Font.semibold, fontSize: 19 },

  sliders: { marginTop: 18, gap: 18 },
  sliderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 4 },
  sliderLabel: { fontFamily: Font.regular, fontSize: 15 },
  sliderValue: { fontFamily: Font.medium, fontSize: 13, fontVariant: ['tabular-nums'] },
  slider: { width: '100%', height: 36 },

  card: { padding: 20, borderRadius: 22 },
  cardTitle: { fontFamily: Font.semibold, fontSize: 18 },
  emptyText: { marginTop: 6, fontFamily: Font.regular, fontSize: 14, lineHeight: 21 },

  primary: {
    height: 52,
    marginTop: 26,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7E8CBB',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  primaryText: { fontFamily: Font.medium, fontSize: 16, color: '#FFFFFF' },
  pressed: { transform: [{ scale: 0.98 }] },
  outline: { height: 52, marginTop: 14, borderRadius: 26, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  outlineText: { fontFamily: Font.medium, fontSize: 15 },

  estimates: { flexDirection: 'row', gap: 12, marginTop: 24 },
  estimate: { flex: 1, minHeight: 108, padding: 16, borderRadius: 20 },
  estimateLabel: { fontFamily: Font.medium, fontSize: 13 },
  estimateValue: { marginTop: 10, fontFamily: Font.semibold, fontSize: 32, letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
  estimateDiff: { marginTop: 2, fontFamily: Font.medium, fontSize: 12.5 },

  note: { flexDirection: 'row', gap: 8, marginTop: 16 },
  noteText: { flex: 1, fontFamily: Font.regular, fontSize: 12.5, lineHeight: 19 },
});
