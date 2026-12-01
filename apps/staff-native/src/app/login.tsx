import { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, View, type TextInputInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, ErrorBox, Field, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { color, maxWidth, space } from "@/lib/theme";

export default function LoginScreen() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<TextInputInstance>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!username.trim() || !password) {
      setError("အမည် နဲ့ စကားဝှက် ထည့်ပါ");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(username.trim(), password);
    } catch (e) {
      setError((e as { status?: number }).status === 401 ? "အမည် သို့မဟုတ် စကားဝှက် မှားနေပါတယ်" : errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    // The screen shrinks above the keyboard and scrolls, so the login button
    // stays reachable while typing — no need to close the keyboard first.
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingTop: insets.top, paddingBottom: insets.bottom + space.l }}
      >
        <View style={{ width: "100%", maxWidth, alignSelf: "center", padding: space.xl, gap: space.l }}>
          <View style={{ alignItems: "center", gap: space.s, marginBottom: space.l }}>
            <View
              style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: color.accent, alignItems: "center", justifyContent: "center" }}
            >
              <T size="title" tone="white">
                LGY
              </T>
            </View>
            <T size="title">LGY ဆိုင်</T>
            <T tone="muted">ဝန်ထမ်း အကောင့်ဖြင့် ဝင်ပါ</T>
          </View>
          <Field
            label="အမည်"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <Field
            ref={passwordRef}
            label="စကားဝှက်"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          <ErrorBox message={error} />
          <Button label="ဝင်မယ်" onPress={submit} loading={busy} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
