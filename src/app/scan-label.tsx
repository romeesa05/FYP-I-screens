import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Circle, Path, Rect } from 'react-native-svg';

import { FlowHeader, cardShadow, useAppColors } from '@/components/pcos/AppParts';
import FoodArt from '@/components/pcos/FoodArt';
import Icon from '@/components/pcos/Icon';
import ThemeToggle from '@/components/pcos/ThemeToggle';
import { LABEL_READING_AVAILABLE, readLabelText } from '@/data/labelReader';
import { type Food, findFood, matchFoods } from '@/data/nutrition';
import { useAppTheme } from '@/theme/theme-context';
import { Font } from '@/theme/tokens';

/*
 * Scan a Label (SRS UC-USER-14, FR-048/049; design decision DD-15).
 * Camera → read the label text on the phone → top 3 matches → user confirms → GI, GL and a lower-GI option.
 * Fallbacks: camera denied → manual search; no match → manual search. Photos are never stored.
 */

type Step = 'camera' | 'identify' | 'result';

const glBand = (gl: number) => (gl <= 10 ? 'Low' : gl < 20 ? 'Medium' : 'High');
const VERDICT = { good: 'Good choice', moderate: 'In moderation', limit: 'Limit' } as const;

const openFoodChecker = (q?: string) => router.navigate({ pathname: '/nutrition', params: q ? { q } : {} });

export default function ScanLabelScreen() {
  const c = useAppColors();
  const { scheme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [step, setStep] = useState<Step>('camera');
  const [text, setText] = useState('');
  const [readFailed, setReadFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [food, setFood] = useState<Food | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const askedOnOpen = useRef(false);

  // Show the phone's own "Allow camera?" prompt as soon as the scanner opens,
  // so the camera starts straight away instead of stopping on our explanation card.
  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain && !askedOnOpen.current) {
      askedOnOpen.current = true;
      requestPermission();
    }
  }, [permission, requestPermission]);

  const allowCamera = async () => {
    if (!permission?.canAskAgain) {
      Linking.openSettings();
      return;
    }
    const result = await requestPermission();
    // Android stops showing the prompt after it's been declined; send the user to Settings instead.
    if (!result.granted && !result.canAskAgain) Linking.openSettings();
  };

  const statusBar = <StatusBar style={step === 'camera' || scheme === 'dark' ? 'light' : 'dark'} />;
  const matches = text.trim().length >= 2 ? matchFoods(text) : [];

  const capture = async () => {
    if (!camera.current || !ready || capturing) return;
    setCapturing(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.5, skipProcessing: true });
      // Read on the phone, then let the photo go: nothing is uploaded or saved.
      const read = photo?.uri ? await readLabelText(photo.uri) : null;
      setText(read ?? '');
      setReadFailed(LABEL_READING_AVAILABLE && !read);
      setSelected(null);
      setStep('identify');
    } catch {
      setReadFailed(true);
      setStep('identify');
    } finally {
      setCapturing(false);
    }
  };

  const typeInstead = () => {
    setText('');
    setReadFailed(false);
    setSelected(null);
    setStep('identify');
  };

  const confirm = () => {
    const f = selected ? findFood(selected) : undefined;
    if (!f) return;
    setFood(f);
    setStep('result');
  };

  /* ---------- Waiting for the permission check ---------- */
  if (!permission) {
    return <View style={[styles.screen, { backgroundColor: c.page }]}>{statusBar}</View>;
  }

  /* ---------- Camera not allowed (UC-USER-14, 1a) ---------- */
  if (!permission.granted && step === 'camera') {
    return (
      <View style={[styles.screen, { backgroundColor: c.page }]}>
        {statusBar}
        <FlowHeader title="Scan a Label" />
        <View style={styles.main}>
          <View style={[styles.card, styles.center, { backgroundColor: c.card }, cardShadow(c)]}>
            <View style={[styles.bigIcon, { backgroundColor: c.tileIconBg }]}>
              <Icon size={30} color={c.tileIcon}>
                <Path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5Z" />
                <Circle cx={12} cy={12.5} r={3.5} />
              </Icon>
            </View>
            <Text style={[styles.cardTitle, styles.textCenter, { color: c.text }]}>Allow camera access</Text>
            <Text style={[styles.body, styles.textCenter, { color: c.text2 }]}>
              PCOS Care uses the camera only to read food labels. Photos are read on your phone and never saved.
            </Text>
            {!permission.canAskAgain && (
              <Text style={[styles.body, styles.textCenter, { color: c.text }]}>
                Camera access is turned off for this app. Open Settings, tap Permissions, then allow Camera.
              </Text>
            )}
            <Pressable
              onPress={allowCamera}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primary, styles.stretch, { backgroundColor: c.periwinkle }, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>{permission.canAskAgain ? 'Allow camera' : 'Open Settings'}</Text>
            </Pressable>
            <Pressable onPress={typeInstead} accessibilityRole="button" style={[styles.outline, styles.stretch, { borderColor: c.optionBorder }]}>
              <Text style={[styles.outlineText, { color: c.text }]}>Type the label instead</Text>
            </Pressable>
            <Pressable onPress={() => openFoodChecker()} accessibilityRole="button" hitSlop={8} style={styles.textLink}>
              <Text style={[styles.linkText, { color: c.text2 }]}>Search the food checker manually</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  /* ---------- Camera couldn't start ---------- */
  if (step === 'camera' && cameraError) {
    return (
      <View style={[styles.screen, { backgroundColor: c.page }]}>
        {statusBar}
        <FlowHeader title="Scan a Label" />
        <View style={styles.main}>
          <View style={[styles.card, styles.center, { backgroundColor: c.card }, cardShadow(c)]}>
            <Text style={[styles.cardTitle, styles.textCenter, { color: c.text }]}>The camera couldn’t start</Text>
            <Text style={[styles.body, styles.textCenter, { color: c.text2 }]}>
              Close any other app using the camera, then try again. You can also type the label instead.
            </Text>
            <Pressable
              onPress={() => {
                setCameraError(null);
                setReady(false);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primary, styles.stretch, { backgroundColor: c.periwinkle }, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>Try again</Text>
            </Pressable>
            <Pressable onPress={typeInstead} accessibilityRole="button" style={[styles.outline, styles.stretch, { borderColor: c.optionBorder }]}>
              <Text style={[styles.outlineText, { color: c.text }]}>Type the label instead</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  /* ---------- Camera ---------- */
  if (step === 'camera') {
    return (
      <View style={styles.cameraScreen}>
        {statusBar}
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          onCameraReady={() => setReady(true)}
          onMountError={(e) => setCameraError(e.message || 'Camera unavailable')}
        />

        <View style={[styles.camTop, { paddingTop: insets.top + 10 }]}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : openFoodChecker())}
            accessibilityRole="button"
            accessibilityLabel="Close camera"
            hitSlop={8}
            style={styles.camIconBtn}>
            <Icon color="#FFFFFF" strokeWidth={2}>
              <Path d="M6 6l12 12M18 6 6 18" />
            </Icon>
          </Pressable>
          <Text style={styles.camTitle}>Scan a Label</Text>
          <ThemeToggle variant="glass" />
        </View>

        <View style={styles.frameArea} pointerEvents="none">
          <View style={styles.frame}>
            {(['tl', 'tr', 'bl', 'br'] as const).map((k) => (
              <View key={k} style={[styles.corner, styles[k]]} />
            ))}
          </View>
          <Text style={styles.camHint}>Fit the product name and ingredients inside the frame</Text>
        </View>

        <View style={[styles.camBottom, { paddingBottom: insets.bottom + 24 }]}>
          <Pressable onPress={typeInstead} accessibilityRole="button" hitSlop={8} style={styles.camSide}>
            <Text style={styles.camSideText}>Type instead</Text>
          </Pressable>
          <Pressable
            onPress={capture}
            disabled={!ready || capturing}
            accessibilityRole="button"
            accessibilityLabel="Take photo of label"
            style={({ pressed }) => [styles.shutter, pressed && styles.pressed, !ready && styles.dim]}>
            {capturing ? <ActivityIndicator color="#5A1F37" /> : <View style={styles.shutterInner} />}
          </Pressable>
          <View style={styles.camSide} />
        </View>
      </View>
    );
  }

  /* ---------- Result: GI, GL and a lower-GI option ---------- */
  if (step === 'result' && food) {
    const alt = food.alt ? findFood(food.alt) : undefined;
    const tone =
      food.verdict === 'good'
        ? { bg: c.goodBg, fg: c.good }
        : food.verdict === 'limit'
          ? { bg: c.limitBg, fg: c.limit }
          : { bg: c.modBg, fg: c.mod };
    return (
      <View style={[styles.screen, { backgroundColor: c.page }]}>
        {statusBar}
        <FlowHeader title="Scan Result" onBack={() => setStep('identify')} />
        <ScrollView contentContainerStyle={[styles.main, { paddingBottom: insets.bottom + 32 }]}>
          <View style={[styles.card, { backgroundColor: c.card }, cardShadow(c, 'lg')]}>
            <View style={styles.foodRow}>
              <View style={[styles.art, { backgroundColor: c.artBg }]}>
                <FoodArt id={food.id} />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.foodName, { color: c.text }]}>{food.name}</Text>
                <Text style={[styles.small, { color: c.text2 }]}>{food.serving}</Text>
                <View style={[styles.verdict, { backgroundColor: tone.bg }]}>
                  <Text style={[styles.verdictText, { color: tone.fg }]}>{VERDICT[food.verdict]}</Text>
                </View>
              </View>
            </View>

            <View style={styles.giRow}>
              <View style={[styles.giBox, { backgroundColor: c.estSim }]}>
                <Text style={[styles.small, { color: c.text2 }]}>Glycemic index</Text>
                <Text style={[styles.giValue, { color: c.text }]}>{food.gi}</Text>
              </View>
              <View style={[styles.giBox, { backgroundColor: c.estSim }]}>
                <Text style={[styles.small, { color: c.text2 }]}>Glycemic load</Text>
                <Text style={[styles.giValue, { color: c.text }]}>
                  {food.gl} <Text style={[styles.small, { color: c.text2 }]}>{glBand(food.gl)}</Text>
                </Text>
              </View>
            </View>
            <Text style={[styles.body, { color: c.text2 }]}>{food.note}</Text>
          </View>

          {alt && (
            <View style={[styles.card, styles.altCard, { backgroundColor: c.card, borderColor: c.optionBorder }]}>
              <Text style={[styles.altTitle, { color: c.text }]}>Lower-GI option</Text>
              <View style={styles.foodRow}>
                <View style={[styles.art, styles.artSm, { backgroundColor: c.artBg }]}>
                  <FoodArt id={alt.id} size={56} />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.altName, { color: c.text }]}>{alt.name}</Text>
                  <Text style={[styles.small, { color: c.text2 }]}>
                    GI {alt.gi}, GL {alt.gl} ({glBand(alt.gl).toLowerCase()})
                  </Text>
                </View>
              </View>
            </View>
          )}

          <Pressable
            onPress={() => {
              setFood(null);
              setText('');
              setStep('camera');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primary, { backgroundColor: c.periwinkle }, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>Scan another label</Text>
          </Pressable>
          <Pressable onPress={() => openFoodChecker(food.name)} accessibilityRole="button" style={[styles.outline, { borderColor: c.optionBorder, backgroundColor: c.card }]}>
            <Text style={[styles.outlineText, { color: c.text }]}>Open in Food Checker</Text>
          </Pressable>
          <Text style={[styles.footnote, { color: c.muted }]}>GI and GL are approximate per serving.</Text>
        </ScrollView>
      </View>
    );
  }

  /* ---------- Identify: confirm the match (never auto-accepted) ---------- */
  return (
    <View style={[styles.screen, { backgroundColor: c.page }]}>
      {statusBar}
      <FlowHeader title="Find the Food" onBack={() => setStep('camera')} />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.main, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
          {readFailed ? (
            <View style={[styles.notice, { backgroundColor: c.modBg }]}>
              <Text style={[styles.noticeText, { color: c.mod }]}>
                The label wasn’t clear enough to read. Retake the photo in good light, or type the name below.
              </Text>
            </View>
          ) : (
            !LABEL_READING_AVAILABLE && (
              <View style={[styles.notice, { backgroundColor: c.estSim }]}>
                <Text style={[styles.noticeText, { color: c.text }]}>
                  Type the product name as it’s printed on the label, for example “Rolled Oats” or “Masoor Dal”. Automatic label reading
                  arrives with the full app build.
                </Text>
              </View>
            )
          )}

          <Text style={[styles.label, { color: c.text }]}>{LABEL_READING_AVAILABLE ? 'Text found on the label' : 'Name on the label'}</Text>
          <View style={[styles.inputWrap, { backgroundColor: c.card, borderColor: c.optionBorder }]}>
            <Icon size={18} color={c.text2} strokeWidth={2}>
              <Circle cx={11} cy={11} r={6.5} />
              <Path d="m16 16 4 4" />
            </Icon>
            <TextInput
              value={text}
              onChangeText={(v) => {
                setText(v);
                setSelected(null);
              }}
              placeholder="e.g. Rolled Oats"
              placeholderTextColor={c.muted}
              autoFocus={!LABEL_READING_AVAILABLE}
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Name on the label"
              selectionColor={c.periwinkle}
              style={[styles.input, { color: c.text }]}
            />
          </View>

          {matches.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: c.text }]}>Is it one of these?</Text>
              <View style={styles.matches} accessibilityRole="radiogroup">
                {matches.map(({ food: f }) => {
                  const on = selected === f.id;
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => setSelected(f.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      style={[
                        styles.match,
                        cardShadow(c),
                        on ? { backgroundColor: c.selected, borderColor: c.selectedBorder } : { backgroundColor: c.card, borderColor: c.optionBorder },
                      ]}>
                      <View style={[styles.art, styles.artXs, { backgroundColor: c.artBg }]}>
                        <FoodArt id={f.id} size={44} />
                      </View>
                      <View style={styles.flex1}>
                        <Text style={[styles.matchName, { color: c.text }]}>{f.name}</Text>
                        <Text style={[styles.small, { color: c.text2 }]}>{f.serving}</Text>
                      </View>
                      <View style={[styles.radio, { borderColor: on ? c.radioOn : c.radio }]}>
                        {on && <View style={[styles.radioDot, { backgroundColor: c.radioOn }]} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable
                onPress={confirm}
                disabled={!selected}
                accessibilityRole="button"
                accessibilityState={{ disabled: !selected }}
                style={({ pressed }) => [styles.primary, { backgroundColor: c.periwinkle }, !selected && styles.dim, pressed && styles.pressed]}>
                <Text style={styles.primaryText}>Confirm match</Text>
              </Pressable>
            </>
          )}

          {text.trim().length >= 2 && matches.length === 0 && (
            <View style={[styles.card, styles.center, { backgroundColor: c.card }, cardShadow(c)]}>
              <Text style={[styles.cardTitle, styles.textCenter, { color: c.text }]}>No matching food found</Text>
              <Text style={[styles.body, styles.textCenter, { color: c.text2 }]}>
                Try a shorter name, like “oats” or “yogurt”, or search the full food checker.
              </Text>
            </View>
          )}

          <View style={styles.bottomLinks}>
            <Pressable onPress={() => setStep('camera')} accessibilityRole="button" hitSlop={8} style={styles.inlineLink}>
              <Icon size={16} color={c.text} strokeWidth={1.8}>
                <Rect x={4} y={6} width={16} height={13} rx={2.5} />
                <Circle cx={12} cy={12.5} r={3} />
              </Icon>
              <Text style={[styles.linkText, { color: c.text }]}>Retake photo</Text>
            </Pressable>
            <Pressable onPress={() => openFoodChecker(text.trim() || undefined)} accessibilityRole="button" hitSlop={8}>
              <Text style={[styles.linkText, { color: c.text }]}>None of these? Search manually</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const FRAME_CORNER = 26;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex1: { flex: 1 },
  main: { paddingHorizontal: 24, paddingTop: 6 },
  center: { alignItems: 'center' },
  textCenter: { textAlign: 'center' },
  stretch: { alignSelf: 'stretch' },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.95 },
  dim: { opacity: 0.5 },

  card: { padding: 20, borderRadius: 24 },
  bigIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  cardTitle: { fontFamily: Font.semibold, fontSize: 18 },
  body: { marginTop: 8, fontFamily: Font.regular, fontSize: 14, lineHeight: 21 },
  small: { fontFamily: Font.regular, fontSize: 12.5 },

  primary: { height: 52, marginTop: 20, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: Font.medium, fontSize: 16, color: '#FFFFFF' },
  outline: { height: 52, marginTop: 12, borderRadius: 26, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  outlineText: { fontFamily: Font.medium, fontSize: 15 },
  textLink: { marginTop: 16 },
  linkText: { fontFamily: Font.semibold, fontSize: 14 },

  /* camera */
  cameraScreen: { flex: 1, backgroundColor: '#000000' },
  camTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 12,
    backgroundColor: 'rgba(20, 8, 14, 0.45)',
  },
  camIconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  camTitle: { flex: 1, fontFamily: Font.semibold, fontSize: 17, color: '#FFFFFF' },
  frameArea: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 },
  frame: { width: '100%', aspectRatio: 0.82, borderRadius: 24 },
  corner: { position: 'absolute', width: FRAME_CORNER, height: FRAME_CORNER, borderColor: '#FFFFFF' },
  tl: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 20 },
  tr: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 20 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 20 },
  br: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 20 },
  camHint: {
    marginTop: 18,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    overflow: 'hidden',
    textAlign: 'center',
    fontFamily: Font.medium,
    fontSize: 13.5,
    color: '#FFFFFF',
    backgroundColor: 'rgba(20, 8, 14, 0.55)',
  },
  camBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingTop: 18,
    backgroundColor: 'rgba(20, 8, 14, 0.45)',
  },
  camSide: { width: 96 },
  camSideText: { fontFamily: Font.semibold, fontSize: 14, color: '#FFFFFF' },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFFFFF' },

  /* identify */
  notice: { padding: 14, borderRadius: 16 },
  noticeText: { fontFamily: Font.regular, fontSize: 13.5, lineHeight: 20 },
  label: { marginTop: 20, marginBottom: 8, fontFamily: Font.semibold, fontSize: 14 },
  inputWrap: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1.5 },
  input: { flex: 1, height: '100%', padding: 0, fontFamily: Font.regular, fontSize: 15 },
  sectionTitle: { marginTop: 22, marginBottom: 10, fontFamily: Font.semibold, fontSize: 16 },
  matches: { gap: 10 },
  match: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1.5 },
  matchName: { fontFamily: Font.semibold, fontSize: 15 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  bottomLinks: { marginTop: 24, gap: 16, alignItems: 'center' },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 6 },

  /* result */
  foodRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  art: { width: 84, height: 84, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  artSm: { width: 64, height: 64, borderRadius: 16 },
  artXs: { width: 52, height: 52, borderRadius: 14 },
  foodName: { fontFamily: Font.semibold, fontSize: 19 },
  verdict: { alignSelf: 'flex-start', marginTop: 8, paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999 },
  verdictText: { fontFamily: Font.semibold, fontSize: 12 },
  giRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  giBox: { flex: 1, padding: 12, borderRadius: 14 },
  giValue: { marginTop: 3, fontFamily: Font.semibold, fontSize: 18 },
  altCard: { marginTop: 14, borderWidth: 1, paddingVertical: 16 },
  altTitle: { marginBottom: 10, fontFamily: Font.semibold, fontSize: 15 },
  altName: { fontFamily: Font.semibold, fontSize: 15 },
  footnote: { marginTop: 16, textAlign: 'center', fontFamily: Font.regular, fontSize: 12 },
});
