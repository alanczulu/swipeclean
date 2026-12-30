import { Image } from 'expo-image';
import {
  Asset,
  AssetField,
  MediaType,
  presentPermissionsPicker,
  Query,
  requestPermissionsAsync,
} from 'expo-media-library';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Review } from './src/Review';
import { Choice, emptyProgress, loadProgress, Progress, saveProgress } from './src/storage';
import { SwipeCard, SwipeHandle } from './src/SwipeCard';

const ASK_EVERY = 100;

type Status = 'loading' | 'denied' | 'ready' | 'error';

function shuffle<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export default function App() {
  const [status, setStatus] = useState<Status>('loading');
  const [limited, setLimited] = useState(false);
  const [deck, setDeck] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const card = useRef<SwipeHandle>(null);

  const update = (next: Progress) => {
    setProgress(next);
    saveProgress(next);
  };

  const load = useCallback(async () => {
    try {
      setStatus('loading');
      const permission = await requestPermissionsAsync(false, ['photo']);
      if (!permission.granted) {
        setStatus('denied');
        return;
      }
      setLimited(permission.accessPrivileges === 'limited');
      const [assets, saved] = await Promise.all([
        new Query().eq(AssetField.MEDIA_TYPE, MediaType.IMAGE).exe(),
        loadProgress(),
      ]);
      const existing = new Set(assets.map((asset) => asset.id));
      setProgress({ ...saved, round: saved.round.filter((id) => existing.has(id)) });
      setDeck(shuffle(assets.map((asset) => asset.id).filter((id) => !saved.choices[id])));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const current = deck[0];
  const upcoming = deck[1];
  const marked = progress.round.filter((id) => progress.choices[id] === 'delete').length;

  const handleSwiped = (choice: Choice) => {
    const sinceAsk = progress.sinceAsk + 1;
    const ask = sinceAsk >= ASK_EVERY;
    update({
      choices: { ...progress.choices, [current]: choice },
      round: [...progress.round, current],
      sinceAsk: ask ? 0 : sinceAsk,
    });
    setDeck(deck.slice(1));
    if (ask) {
      Alert.alert(`${ASK_EVERY} swipes done`, 'Do you want to review your choices?', [
        { text: 'Keep swiping', style: 'cancel' },
        { text: 'Review', onPress: () => setReviewing(true) },
      ]);
    }
  };

  const undo = () => {
    const id = progress.round[progress.round.length - 1];
    if (!id) return;
    const choices = { ...progress.choices };
    delete choices[id];
    update({ choices, round: progress.round.slice(0, -1), sinceAsk: Math.max(0, progress.sinceAsk - 1) });
    setDeck([id, ...deck]);
  };

  const toggle = (id: string) => {
    const choice: Choice = progress.choices[id] === 'keep' ? 'delete' : 'keep';
    update({ ...progress, choices: { ...progress.choices, [id]: choice } });
  };

  const deleteMarked = async () => {
    const ids = progress.round.filter((id) => progress.choices[id] === 'delete');
    setBusy(true);
    try {
      await Asset.delete(ids.map((id) => new Asset(id)));
      const choices = { ...progress.choices };
      ids.forEach((id) => delete choices[id]);
      update({ choices, round: [], sinceAsk: 0 });
      setReviewing(false);
      Alert.alert(
        `${ids.length} deleted`,
        'To free the space now, open Photos, go to Recently Deleted and delete them there.'
      );
    } catch {
      Alert.alert('Nothing was deleted', 'Your choices are still saved.');
    } finally {
      setBusy(false);
    }
  };

  const startOver = () => {
    const choices = Object.fromEntries(Object.entries(progress.choices).filter(([, c]) => c === 'delete'));
    saveProgress({ ...progress, choices, round: progress.round.filter((id) => choices[id]) });
    setTimeout(load, 100);
  };

  const addPhotos = async () => {
    try {
      await presentPermissionsPicker(['photo']);
      await load();
    } catch {
      Linking.openSettings();
    }
  };

  const renderContent = () => {
    if (status === 'loading') return <ActivityIndicator style={styles.center} size="large" color="#fff" />;
    if (status === 'denied' || status === 'error') {
      return (
        <View style={styles.center}>
          <Text style={styles.message}>
            {status === 'denied' ? 'SwipeClean needs access to your photos.' : 'Your photos could not be loaded.'}
          </Text>
          <Pressable onPress={status === 'denied' ? () => Linking.openSettings() : load}>
            <Text style={styles.link}>{status === 'denied' ? 'Open Settings' : 'Try again'}</Text>
          </Pressable>
        </View>
      );
    }
    if (reviewing) {
      return (
        <Review
          ids={progress.round}
          choices={progress.choices}
          busy={busy}
          onToggle={toggle}
          onDelete={deleteMarked}
          onClose={() => setReviewing(false)}
        />
      );
    }
    return (
      <View style={styles.swipeScreen}>
        <View style={styles.header}>
          <Text style={styles.count}>{deck.length} left</Text>
          <Pressable onPress={() => setReviewing(true)} disabled={progress.round.length === 0} hitSlop={12}>
            <Text style={[styles.link, progress.round.length === 0 && styles.disabled]}>Review ({marked})</Text>
          </Pressable>
        </View>
        {limited && (
          <Pressable onPress={addPhotos}>
            <Text style={styles.banner}>Only some photos are shared. Tap to add more.</Text>
          </Pressable>
        )}
        <View style={styles.stack}>
          {upcoming && <Image source={{ uri: upcoming }} style={styles.preload} contentFit="contain" />}
          {current ? (
            <SwipeCard key={current} ref={card} uri={current} onSwiped={handleSwiped} />
          ) : (
            <View style={styles.center}>
              <Text style={styles.message}>You have gone through every photo.</Text>
              <Pressable onPress={startOver}>
                <Text style={styles.link}>Show kept photos again</Text>
              </Pressable>
            </View>
          )}
        </View>
        <View style={styles.buttons}>
          <Pressable style={styles.round} onPress={() => card.current?.swipe('delete')}>
            <Text style={[styles.icon, styles.red]}>✕</Text>
          </Pressable>
          <Pressable style={styles.round} onPress={undo}>
            <Text style={styles.icon}>↺</Text>
          </Pressable>
          <Pressable style={styles.round} onPress={() => card.current?.swipe('keep')}>
            <Text style={[styles.icon, styles.green]}>♥</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="light" />
        {renderContent()}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  message: { color: '#fff', fontSize: 18, textAlign: 'center' },
  link: { color: '#0a84ff', fontSize: 16 },
  disabled: { opacity: 0.4 },
  swipeScreen: { flex: 1, padding: 16, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  count: { color: '#8e8e93', fontSize: 16 },
  banner: { color: '#ffd60a', textAlign: 'center' },
  stack: { flex: 1 },
  preload: { position: 'absolute', width: '100%', height: '100%', opacity: 0 },
  buttons: { flexDirection: 'row', justifyContent: 'center', gap: 28 },
  round: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#1c1c1e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 28, color: '#fff' },
  red: { color: '#ff453a' },
  green: { color: '#32d74b' },
});
