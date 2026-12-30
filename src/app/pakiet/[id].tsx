import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PAGE_WIDTH, PageHeader } from '@/components/page';
import { StackBar } from '@/components/stack-bar';
import { Icon, Txt } from '@/components/ui';
import { WordRow } from '@/components/word-row';
import { FONT, RADIUS, useTheme } from '@/constants/theme';
import { missingToPass, PACK_SIZE, packCount, packStats, packWords } from '@/lib/leitner';
import { num, wordsN } from '@/lib/text';
import { useApp } from '@/store/app-store';

const LIMIT = 100;

export default function PackScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { state, words } = useApp();
  const t = useTheme();
  const [query, setQuery] = useState('');
  if (!Number.isInteger(id) || id < 1 || id > packCount(words)) return <Redirect href="/pakiety" />;

  const q = query.trim().toLowerCase();
  // Szukanie obejmuje całą bazę, przeglądanie tylko ten pakiet.
  const list = q
    ? words.filter((w) => w.en.toLowerCase().startsWith(q) || w.pl.some((p) => p.toLowerCase().startsWith(q))).slice(0, LIMIT)
    : packWords(words, id);
  const stats = packStats(words, state.cards, id);
  const missing = missingToPass(stats, state.settings.passPercent);
  const status =
    id > state.unlocked
      ? `Zamknięty. Otworzy się po zaliczeniu pakietu ${id - 1}.`
      : missing === 0
        ? 'Zaliczony.'
        : `Do zaliczenia: jeszcze ${wordsN(missing)} w przegródce 5.`;

  return (
    <SafeAreaView style={styles.screen}>
      <FlatList
        data={list}
        keyExtractor={(w) => w.en}
        renderItem={({ item }) => <WordRow word={item} />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={16}
        ListHeaderComponent={
          <PageHeader title={`Pakiet ${id}`}>
            <Txt soft>
              Słowa {num((id - 1) * PACK_SIZE + 1)}–{num((id - 1) * PACK_SIZE + stats.size)} na liście najczęstszych. {status}
            </Txt>
            {id <= state.unlocked && <StackBar boxes={stats.boxes} />}
            <View style={[styles.search, { backgroundColor: t.sheet }]}>
              <Icon name="search" color={t.soft} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Szukaj po angielsku lub polsku"
                placeholderTextColor={t.soft}
                autoCapitalize="none"
                autoCorrect={false}
                aria-label="Szukaj słowa w całej bazie"
                style={[styles.input, { color: t.ink }]}
              />
            </View>
            {q !== '' && (
              <Txt kind="small" soft role="status">
                {list.length === LIMIT ? `Pierwsze ${LIMIT} wyników z całej bazy` : `W całej bazie: ${wordsN(list.length)}`}
              </Txt>
            )}
          </PageHeader>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: PAGE_WIDTH, alignSelf: 'center', paddingHorizontal: 22, paddingBottom: 40 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: RADIUS.control, paddingHorizontal: 14, height: 52 },
  input: { flex: 1, height: '100%', fontFamily: FONT.regular, fontSize: 17 },
});
