import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Choice } from './storage';

type Props = {
  ids: string[];
  choices: Record<string, Choice>;
  busy: boolean;
  onToggle: (id: string) => void;
  onDelete: () => void;
  onClose: () => void;
};

export function Review({ ids, choices, busy, onToggle, onDelete, onClose }: Props) {
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Choice>('delete');
  const size = (width - 4) / 3;
  const toDelete = ids.filter((id) => choices[id] === 'delete');
  const toKeep = ids.filter((id) => choices[id] === 'keep');

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Your swipes</Text>
        <Pressable onPress={onClose} hitSlop={12}>
          <Text style={styles.link}>Keep swiping</Text>
        </Pressable>
      </View>
      <View style={styles.tabs}>
        {(['delete', 'keep'] as Choice[]).map((value) => (
          <Pressable key={value} style={[styles.tab, tab === value && styles.tabActive]} onPress={() => setTab(value)}>
            <Text style={styles.tabText}>
              {value === 'delete' ? `Delete (${toDelete.length})` : `Keep (${toKeep.length})`}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.hint}>Tap a photo to move it to {tab === 'delete' ? 'Keep' : 'Delete'}.</Text>
      <FlatList
        data={tab === 'delete' ? toDelete : toKeep}
        keyExtractor={(id) => id}
        numColumns={3}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.grid}
        renderItem={({ item }) => (
          <Pressable onPress={() => onToggle(item)}>
            <Image source={{ uri: item }} style={{ width: size, height: size }} contentFit="cover" />
          </Pressable>
        )}
      />
      <Pressable
        style={[styles.button, (busy || toDelete.length === 0) && styles.disabled]}
        disabled={busy || toDelete.length === 0}
        onPress={onDelete}
      >
        <Text style={styles.buttonText}>
          {busy ? 'Deleting…' : `Delete ${toDelete.length} ${toDelete.length === 1 ? 'photo' : 'photos'}`}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { color: '#fff', fontSize: 24, fontWeight: '700' },
  link: { color: '#0a84ff', fontSize: 16 },
  tabs: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: '#1c1c1e', borderRadius: 10, padding: 3 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8 },
  tabActive: { backgroundColor: '#48484a' },
  tabText: { color: '#fff', fontWeight: '600' },
  hint: { color: '#8e8e93', textAlign: 'center', marginVertical: 10 },
  row: { gap: 2 },
  grid: { gap: 2 },
  button: { backgroundColor: '#ff453a', margin: 16, padding: 16, borderRadius: 14, alignItems: 'center' },
  disabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
