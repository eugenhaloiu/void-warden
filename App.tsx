import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEFAULT_PROFILE } from './src/data/items';
import VoidWardenGame from './src/game/VoidWardenGame';
import { loadPlayerProfile, savePlayerProfile } from './src/services/storage';
import type { HapticKind, PlayerProfile } from './src/types/game';

function GameShell() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [loadedProfile, setLoadedProfile] = useState<PlayerProfile | null>(null);

  useEffect(() => {
    void loadPlayerProfile().then((p) => {
      setLoadedProfile(p);
    });
  }, []);

  const handleHaptic = useCallback(async (kind: HapticKind) => {
    try {
      if (kind === 'light') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else if (kind === 'medium' || kind === 'crit') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      } else if (kind === 'heavy' || kind === 'damage') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      } else if (kind === 'levelup' || kind === 'loot') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {
      // Haptics unavailable on web or simulator
    }
  }, []);

  const handleSaveProfile = useCallback(async (next: PlayerProfile) => {
    await savePlayerProfile(next);
  }, []);

  if (!loadedProfile) {
    return <View style={styles.root} />;
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <VoidWardenGame
        initialProfile={loadedProfile || DEFAULT_PROFILE}
        safeTop={insets.top}
        safeBottom={insets.bottom}
        onHaptic={handleHaptic}
        onSaveProfile={handleSaveProfile}
        dom={{
          style: { width, height, flex: 1, backgroundColor: '#061b18' },
          scrollEnabled: false,
          bounces: false,
          overScrollMode: 'never',
          contentInsetAdjustmentBehavior: 'never',
          showsHorizontalScrollIndicator: false,
          showsVerticalScrollIndicator: false,
        }}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <GameShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#061b18',
  },
});
