import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { AuthHeader, AuthLayout, Field, useAuthColors } from '@/components/pcos/auth/AuthParts';
import { isValidEmail, maskEmail, sendPasswordReset } from '@/data/auth';
import { Font } from '@/theme/tokens';

/**
 * Reset Password (SRS UC-USER-03): asks for the email, then confirms a reset link was sent.
 * The confirmation never says whether the email is registered.
 */
const RESEND_SECONDS = 30;

export default function ForgotPasswordScreen() {
  const c = useAuthColors();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const send = async () => {
    const value = email.trim();
    if (!isValidEmail(value)) {
      setError('Enter a valid email address, like name@example.com');
      return;
    }
    setError(undefined);
    setSending(true);
    try {
      await sendPasswordReset(value);
      setSentTo(value);
      setCooldown(RESEND_SECONDS);
    } catch {
      setError('We couldn’t send the email. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  };

  const backToSignIn = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  /* ---------- Step 2: email sent ---------- */
  if (sentTo) {
    return (
      <AuthLayout>
        <View style={styles.sentIconWrap}>
          <View style={[styles.sentIcon, { backgroundColor: c.periwinkle }]}>
            <Svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              <Rect x={3} y={5} width={18} height={14} rx={2} />
              <Path d="m3 7 9 6 9-6" />
            </Svg>
          </View>
        </View>
        <Text style={[styles.sentTitle, { color: c.text }]} accessibilityRole="header">
          Check your email
        </Text>
        <Text style={[styles.sentText, { color: c.text2 }]}>
          If an account exists for <Text style={{ color: c.text, fontFamily: Font.semibold }}>{maskEmail(sentTo)}</Text>, we’ve sent a
          link to reset your password.
        </Text>

        <View style={[styles.tips, { backgroundColor: c.input, borderColor: c.inputBorder }]}>
          {['The link may take a few minutes to arrive.', 'Check your spam or promotions folder.', 'Open the link on this phone to choose a new password.'].map(
            (tip) => (
              <View key={tip} style={styles.tip}>
                <View style={[styles.bullet, { backgroundColor: c.periwinkle }]} />
                <Text style={[styles.tipText, { color: c.text2 }]}>{tip}</Text>
              </View>
            ),
          )}
        </View>

        <Pressable
          onPress={backToSignIn}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, { backgroundColor: c.periwinkle }, pressed && styles.pressed]}>
          <Text style={styles.primaryText}>Back to Sign In</Text>
        </Pressable>

        <View style={styles.linksRow}>
          <Pressable onPress={send} disabled={cooldown > 0 || sending} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.link, { color: cooldown > 0 ? c.muted : c.label }]}>
              {sending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend email'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setSentTo(null);
              setCooldown(0);
            }}
            accessibilityRole="button"
            hitSlop={8}>
            <Text style={[styles.link, { color: c.label }]}>Use a different email</Text>
          </Pressable>
        </View>
      </AuthLayout>
    );
  }

  /* ---------- Step 1: enter email ---------- */
  return (
    <AuthLayout>
      <AuthHeader title="Reset Password" subtitle="Enter the email you signed up with and we’ll send you a link to reset your password." />

      <View style={styles.form}>
        <Field
          label="Email address"
          value={email}
          onChangeText={(v) => {
            setEmail(v);
            if (error) setError(undefined);
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={send}
          error={error}
        />

        <Pressable
          onPress={send}
          disabled={sending}
          accessibilityRole="button"
          accessibilityState={{ busy: sending }}
          style={({ pressed }) => [styles.primary, { backgroundColor: c.periwinkle }, pressed && styles.pressed]}>
          {sending ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Send reset link</Text>}
        </Pressable>
      </View>

      <Pressable onPress={backToSignIn} accessibilityRole="button" hitSlop={8} style={styles.backLink}>
        <Text style={[styles.link, { color: c.label }]}>Back to Sign In</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: 4 },
  primary: {
    height: 52,
    marginTop: 10,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#808DBC',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  primaryText: { fontFamily: Font.medium, fontSize: 16, color: '#FFFFFF' },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.95 },
  backLink: { alignSelf: 'center', marginTop: 22 },
  link: { fontFamily: Font.semibold, fontSize: 14 },

  sentIconWrap: { alignItems: 'center', marginTop: 28 },
  sentIcon: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  sentTitle: { marginTop: 20, textAlign: 'center', fontFamily: Font.semibold, fontSize: 26, letterSpacing: -0.3 },
  sentText: { marginTop: 10, textAlign: 'center', fontFamily: Font.regular, fontSize: 15, lineHeight: 22 },
  tips: { marginTop: 22, padding: 16, borderRadius: 16, borderWidth: 1, gap: 10 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  tipText: { flex: 1, fontFamily: Font.regular, fontSize: 13.5, lineHeight: 19 },
  linksRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, paddingHorizontal: 4 },
});
