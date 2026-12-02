import { useEffect, useState } from "react";
import { Linking, Switch, View } from "react-native";
import { Bell, BellOff, Send } from "lucide-react-native";
import { Card, ErrorBox, ListRow, Notice, Section, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { registerPush, sendTest, setTopics, TOPICS, type PushState } from "@/lib/push";
import { color } from "@/lib/theme";

/** Admins choose which notifications this phone gets. */
export function PushSettings() {
  const [state, setState] = useState<PushState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    registerPush().then(setState, (e) => setError(errorText(e)));
  }, []);

  if (state?.status === "unsupported") return null;

  async function toggle(key: string, on: boolean) {
    if (state?.status !== "on") return;
    const next = on ? [...state.topics, key] : state.topics.filter((t) => t !== key);
    setState({ status: "on", topics: next }); // feels instant; put back on failure
    try {
      setState({ status: "on", topics: await setTopics(next) });
      setError(null);
    } catch (e) {
      setState(state);
      setError(errorText(e));
    }
  }

  async function test() {
    setNote(null);
    try {
      const r = await sendTest();
      setNote(r.sent > 0 ? "စမ်းသပ်စာ ပို့လိုက်ပါပြီ" : (r.error ?? "မပို့နိုင်ပါ"));
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <Section label="အသိပေးချက်">
      <ErrorBox message={error} />
      {state?.status === "denied" ? (
        <Card padded={false}>
          <ListRow
            icon={BellOff}
            iconTone="warn"
            title="အသိပေးချက် ပိတ်ထားပါတယ်"
            sub="ဖုန်း Settings မှာ LGY ကို ခွင့်ပြုပေးပါ"
            last
            onPress={() => Linking.openSettings()}
          />
        </Card>
      ) : (
        <Card padded={false}>
          {TOPICS.map((t) => {
            const on = state?.status === "on" && state.topics.includes(t.key);
            return (
              <ListRow
                key={t.key}
                icon={Bell}
                iconTone={on ? "accent" : "neutral"}
                title={t.label}
                sub={t.sub}
                onPress={state?.status === "on" ? () => toggle(t.key, !on) : undefined}
                right={
                  <Switch
                    value={on}
                    disabled={state?.status !== "on"}
                    onValueChange={(v) => toggle(t.key, v)}
                    trackColor={{ true: color.accent, false: color.line }}
                    thumbColor="#FFFFFF"
                  />
                }
              />
            );
          })}
          <ListRow icon={Send} iconTone="info" title="စမ်းသပ်စာ ပို့မယ်" last onPress={state?.status === "on" ? test : undefined} />
        </Card>
      )}
      {note && <Notice>{note}</Notice>}
      <View>
        <T size="small" tone="muted">
          ဝန်ထမ်းတွေ မှတ်လိုက်တာကို ဒီဖုန်းကို အသိပေးပါမယ်။ ကိုယ်တိုင် မှတ်တာကိုတော့ မပို့ပါ။
        </T>
      </View>
    </Section>
  );
}
