import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Path } from 'react-native-svg';

import { FlowHeader, cardShadow, useAppColors } from '@/components/pcos/AppParts';
import Icon from '@/components/pcos/Icon';
import { getViewingResult } from '@/data/assessment';
import { SAMPLE_USERS } from '@/data/planMock';
import { getRecommendations } from '@/data/recommendations';
import { useAppTheme } from '@/theme/theme-context';
import { Font } from '@/theme/tokens';

/** Your Plan — knowledge-base recommendations. Advice lives in src/data/recommendations.js. */

const TABS = [
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'exercise', label: 'Exercise' },
  { id: 'lifestyle', label: 'Lifestyle' },
] as const;
const SHOW_FIRST = 3;

const ICONS = {
  nutrition: 'M12 8c-1.2-1.4-3-1.9-4.6-1.4C5 7.3 4 9.6 4.5 12.4 5.1 16 7.4 20 9.6 20c1 0 1.5-.6 2.4-.6s1.4.6 2.4.6c2.2 0 4.5-4 5.1-7.6.5-2.8-.5-5.1-2.9-5.8-1.6-.5-3.4 0-4.6 1.4ZM12 8c0-2 .8-3.6 2.6-4.4',
  exercise: 'M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11',
  lifestyle: 'M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10Z',
  safety: 'M12 4 3 19h18L12 4ZM12 10v4M12 17h.01',
};

type Rec = ReturnType<typeof getRecommendations>['nutrition'][number];

/* One recommendation: title + text + why; tap to see how-to, caution and sources */
function PlanItem({ rec, first }: { rec: Rec; first: boolean }) {
  const c = useAppColors();
  const [open, setOpen] = useState(false);
  return (
    <View style={!first && { borderTopWidth: 1, borderTopColor: c.optionBorder }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.item}>
        <View style={[styles.itemIcon, { backgroundColor: c.track }]}>
          <Icon size={18} color={c.flMaroon} strokeWidth={1.8}>
            <Path d={ICONS[rec.category as keyof typeof ICONS]} />
          </Icon>
        </View>
        <View style={styles.itemBody}>
          <Text style={[styles.itemTitle, { color: c.text }]}>{rec.title}</Text>
          <Text style={[styles.itemText, { color: c.text }]}>{rec.text}</Text>
          <Text style={[styles.why, { color: c.flMaroon }]}>Why: {rec.reason}</Text>
        </View>
        <Icon size={18} color={c.text2} strokeWidth={2}>
          <Path d={open ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} />
        </Icon>
      </Pressable>
      {open && (
        <View style={styles.more}>
          {!!rec.how && (
            <Text style={[styles.moreText, { color: c.text2 }]}>
              <Text style={[styles.strong, { color: c.text }]}>How to do it: </Text>
              {rec.how}
            </Text>
          )}
          {!!rec.caution && <Text style={[styles.moreText, styles.caution, { color: c.text2, borderLeftColor: c.flMaroon }]}>{rec.caution}</Text>}
          {rec.learn && (
            <Pressable onPress={() => Linking.openURL(rec.learn!.url)} accessibilityRole="link" style={[styles.learn, { backgroundColor: c.chip }]}>
              <Text style={[styles.learnText, { color: c.chipText }]}>{rec.learn.label} ↗</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

function Chip({ label, on, onPress, role = 'button', fill }: { label: string; on: boolean; onPress: () => void; role?: 'button' | 'tab'; fill?: boolean }) {
  const c = useAppColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ selected: on }}
      style={[styles.chip, fill && styles.chipFill, { backgroundColor: on ? c.periwinkle : c.chip }]}>
      <Text style={[styles.chipText, { color: on ? '#FFFFFF' : c.chipText }]}>{label}</Text>
    </Pressable>
  );
}

export default function PlanScreen() {
  const c = useAppColors();
  const { scheme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [quiz] = useState(getViewingResult);

  // Until the model is connected: the user's quiz result (if any) plus demo users
  const options = useMemo(
    () => [...(quiz ? [{ id: 'mine', label: 'Your result', note: 'From your assessment', data: quiz }] : []), ...SAMPLE_USERS],
    [quiz],
  );
  const [selected, setSelected] = useState(options[0].id);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('nutrition');
  const [showAll, setShowAll] = useState(false);

  const current = options.find((o) => o.id === selected) ?? options[0];
  const plan = useMemo(() => getRecommendations(current.data), [current]);

  const items = plan[tab]; // already ordered by importance
  const visible = showAll ? items : items.slice(0, SHOW_FIRST);

  const card = [styles.card, { backgroundColor: c.card }, cardShadow(c)];

  return (
    <View style={[styles.screen, { backgroundColor: c.page }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <FlowHeader title="Your Personal Plan" />

      <ScrollView contentContainerStyle={[styles.main, { paddingBottom: insets.bottom + 32 }]}>
        <Text style={[styles.small, { color: c.text2 }]}>Demo data until the prediction model is connected</Text>
        <View style={styles.chips}>
          {options.map((o) => (
            <Chip
              key={o.id}
              label={o.label}
              on={o.id === current.id}
              onPress={() => {
                setSelected(o.id);
                setShowAll(false);
              }}
            />
          ))}
        </View>
        <Text style={[styles.summary, { color: c.text2 }]}>
          {current.note} · Risk score {current.data.score}% ({plan.band})
        </Text>

        {plan.safety.length > 0 && (
          <View style={[card, styles.safety, { borderLeftColor: c.flMaroon }]}>
            <View style={styles.safetyTitleRow}>
              <Icon size={18} color={c.flMaroon} strokeWidth={1.8}>
                <Path d={ICONS.safety} />
              </Icon>
              <Text accessibilityRole="header" style={[styles.safetyTitle, { color: c.flMaroon }]}>
                Important
              </Text>
            </View>
            {plan.safety.map((r, i) => (
              <PlanItem key={r.id} rec={r} first={i === 0} />
            ))}
          </View>
        )}

        <View style={[styles.chips, styles.tabs]}>
          {TABS.map((t) => (
            <Chip
              key={t.id}
              role="tab"
              fill
              label={t.label}
              on={tab === t.id}
              onPress={() => {
                setTab(t.id);
                setShowAll(false);
              }}
            />
          ))}
        </View>

        <View style={card}>
          {visible.map((r, i) => (
            <PlanItem key={r.id} rec={r} first={i === 0} />
          ))}
          {items.length > SHOW_FIRST && (
            <Pressable onPress={() => setShowAll(!showAll)} accessibilityRole="button" style={styles.moreBtn}>
              <Text style={[styles.moreBtnText, { color: c.periwinkle }]}>{showAll ? 'Show less' : `Show ${items.length - SHOW_FIRST} more`}</Text>
            </Pressable>
          )}
        </View>

        <Text style={[styles.disclaimer, { color: c.text2 }]}>
          This plan supports, but does not replace, advice from your doctor. Tap any tip to see how to do it.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { paddingHorizontal: 24, paddingTop: 8 },
  small: { fontFamily: Font.regular, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  tabs: { marginTop: 20 },
  chip: { height: 38, paddingHorizontal: 16, borderRadius: 19, justifyContent: 'center' },
  chipFill: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  chipText: { fontFamily: Font.medium, fontSize: 14 },
  summary: { marginTop: 8, fontFamily: Font.regular, fontSize: 13, lineHeight: 19 },

  card: { marginTop: 18, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 8, borderRadius: 22 },
  safety: { borderLeftWidth: 4, borderRadius: 18 },
  safetyTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  safetyTitle: { fontFamily: Font.semibold, fontSize: 16 },

  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12 },
  itemIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  itemBody: { flex: 1, gap: 3 },
  itemTitle: { fontFamily: Font.semibold, fontSize: 15 },
  itemText: { fontFamily: Font.regular, fontSize: 14, lineHeight: 20 },
  why: { fontFamily: Font.regular, fontSize: 12, lineHeight: 17 },
  more: { marginLeft: 42, marginBottom: 12, gap: 6 },
  moreText: { fontFamily: Font.regular, fontSize: 13, lineHeight: 19 },
  strong: { fontFamily: Font.semibold },
  caution: { paddingLeft: 10, borderLeftWidth: 2 },
  learn: { alignSelf: 'flex-start', minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center' },
  learnText: { fontFamily: Font.semibold, fontSize: 13 },

  moreBtn: { alignSelf: 'flex-start', paddingVertical: 8 },
  moreBtnText: { fontFamily: Font.semibold, fontSize: 14 },
  disclaimer: { marginTop: 14, textAlign: 'center', fontFamily: Font.regular, fontSize: 14, lineHeight: 21 },
});
