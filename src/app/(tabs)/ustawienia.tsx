import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { TabPage } from '@/components/page';
import { useNotice } from '@/components/notice';
import { Button, Icon, Txt } from '@/components/ui';
import { RADIUS, useTheme } from '@/constants/theme';
import { parseBackup, serialize } from '@/lib/backup';
import { pickBackup, saveBackup } from '@/lib/backup-file';
import type { Accent, Mode, State } from '@/lib/leitner';
import { cardsN } from '@/lib/text';
import { useApp } from '@/store/app-store';

const MODES: { value: Mode; label: string; help: string }[] = [
  { value: 'pl-en', label: 'Piszę po angielsku', help: 'Widzisz polskie znaczenie.' },
  { value: 'listen', label: 'Piszę ze słuchu', help: 'Słyszysz słowo i je zapisujesz.' },
  { value: 'en-pl', label: 'Piszę po polsku', help: 'Widzisz i słyszysz angielskie słowo.' },
];

export default function SettingsScreen() {
  const { state, changeSettings, restore } = useApp();
  const t = useTheme();
  const notice = useNotice();
  const [pending, setPending] = useState<State | null>(null);
  const s = state.settings;

  async function save() {
    try {
      await saveBackup(`leitnergo-${new Date().toLocaleDateString('sv')}.json`, serialize(state));
    } catch {
      notice('Nie udało się zapisać kopii. Spróbuj jeszcze raz.');
    }
  }
  async function pick() {
    try {
      const text = await pickBackup();
      if (text !== null) setPending(parseBackup(text));
    } catch (e) {
      notice(e instanceof Error ? e.message : 'Nie udało się wczytać pliku.');
    }
  }

  return (
    <TabPage title="Ustawienia">
      <Group title="Sposób odpowiadania">
        {MODES.map((m) => {
          const on = s.mode === m.value;
          return (
            <Pressable
              key={m.value}
              role="radio"
              aria-checked={on}
              onPress={() => changeSettings({ mode: m.value })}
              style={[styles.option, { backgroundColor: t.sheet, borderColor: on ? t.accent : 'transparent' }]}>
              <View style={styles.flex}>
                <Txt kind="strong">{m.label}</Txt>
                <Txt kind="small" soft>
                  {m.help}
                </Txt>
              </View>
              {on && <Icon name="check" color={t.accent} />}
            </Pressable>
          );
        })}
      </Group>

      <Group title="Nowe słowa dziennie" help="Tyle nowych fiszek wpada codziennie do przegródki 1. Zero oznacza same powtórki.">
        <Choice options={[0, 5, 10, 20, 30, 50, 100]} value={s.newPerDay} label={String} onChange={(newPerDay) => changeSettings({ newPerDay })} />
      </Group>

      <Group title="Kiedy pakiet jest zaliczony" help="Tyle słów z pakietu musi dojść do przegródki 5, żeby otworzył się następny.">
        <Choice options={[70, 80, 90, 95, 100]} value={s.passPercent} label={(n) => `${n}%`} onChange={(passPercent) => changeSettings({ passPercent })} />
      </Group>

      <Group title="Wymowa">
        <Choice<Accent>
          options={['en-GB', 'en-US']}
          value={s.accent}
          label={(a) => (a === 'en-GB' ? 'brytyjska' : 'amerykańska')}
          onChange={(accent) => changeSettings({ accent })}
        />
        <View style={styles.switch}>
          <Txt style={styles.flex} nativeID="autoplay">
            Czytaj słowo po odpowiedzi
          </Txt>
          <Switch
            aria-labelledby="autoplay"
            value={s.autoplay}
            onValueChange={(autoplay) => changeSettings({ autoplay })}
            trackColor={{ true: t.accent, false: t.line }}
          />
        </View>
      </Group>

      <Group title="Kopia postępu" help="Postęp jest zapisany tylko na tym urządzeniu. Kopia przyda się przy zmianie telefonu.">
        {pending ? (
          <View style={[styles.confirm, { backgroundColor: t.sheet }]}>
            <Txt>
              W tej kopii {cardsN(Object.keys(pending.cards).length)}. Zastąpi obecny postęp na tym urządzeniu ({cardsN(Object.keys(state.cards).length)}).
            </Txt>
            <View style={styles.row}>
              <Button
                label="Zastąp postęp"
                onPress={() => {
                  restore(pending);
                  setPending(null);
                  notice('Kopia wczytana.');
                }}
              />
              <Button kind="plain" label="Anuluj" onPress={() => setPending(null)} />
            </View>
          </View>
        ) : (
          <View style={styles.row}>
            <Button label="Zrób kopię" onPress={save} />
            <Button kind="plain" label="Wczytaj kopię" onPress={pick} />
          </View>
        )}
      </Group>

      <Group title="Skąd są słowa">
        <Txt soft>
          Kolejność według częstości: wordfreq. Tłumaczenia: WikDict na podstawie Wikisłownika, z ręcznymi poprawkami.
          Zapis fonetyczny: ipa-dict. Baza słów jest na licencji CC BY-SA 4.0.
        </Txt>
      </Group>
    </TabPage>
  );
}

function Group({ title, help, children }: React.PropsWithChildren<{ title: string; help?: string }>) {
  return (
    <View style={styles.group}>
      <Txt kind="heading" role="heading">
        {title}
      </Txt>
      {help && (
        <Txt kind="small" soft style={styles.help}>
          {help}
        </Txt>
      )}
      {children}
    </View>
  );
}

type ChoiceProps<T> = { options: T[]; value: T; label: (x: T) => string; onChange: (x: T) => void };
function Choice<T extends string | number>({ options, value, label, onChange }: ChoiceProps<T>) {
  const t = useTheme();
  return (
    <View role="radiogroup" style={styles.choice}>
      {options.map((x) => {
        const on = x === value;
        return (
          <Pressable
            key={x}
            role="radio"
            aria-checked={on}
            onPress={() => onChange(x)}
            style={[styles.chip, { backgroundColor: on ? t.accent : t.sheet }]}>
            <Txt kind="strong" color={on ? t.onAccent : t.ink}>
              {label(x)}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: 10, marginTop: 18, maxWidth: 560 },
  help: { marginTop: -4 },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: RADIUS.control, borderWidth: 2,
    paddingHorizontal: 16, paddingVertical: 12,
  },
  choice: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minWidth: 52, minHeight: 48, paddingHorizontal: 15, borderRadius: RADIUS.control, alignItems: 'center', justifyContent: 'center' },
  switch: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  confirm: { borderRadius: RADIUS.control, padding: 16, gap: 14 },
});
