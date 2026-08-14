import React, {useCallback, useRef, useState} from 'react';
import {
  Alert,
  ImageBackground,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {CameraView, useCameraPermissions} from 'expo-camera';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Button, Header} from '../components';
import {CAMERA_PREVIEW_IMAGE, MAX_CARD_LEVEL, rarityForLevel, rollScoreForRarity} from '../data/mockData';
import {dayKey, isPlaceQuestKind, questsForDay, zoneById} from '../data/quests';
import {resolveCaptureZone} from '../data/locationZones';
import {useAppStore} from '../store/useAppStore';
import {borderRadius, colors, shadows, spacing, typography} from '../theme';
import type {CatCard} from '../types';

const MEMORY_EMOJIS = ['✨', '📸', '🌅', '💫', '🗺️', '🌟'];
const ZOOM_PRESETS = [
  {label: '1×', value: 0},
  {label: '2×', value: 0.35},
  {label: '3×', value: 0.7},
] as const;

function clampZoom(v: number) {
  return Math.min(1, Math.max(0, v));
}

export function CameraScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const prismBalance = useAppStore(s => s.prismBalance);
  const addCard = useAppStore(s => s.addCard);
  const selectCard = useAppStore(s => s.selectCard);
  const ensureDailyQuests = useAppStore(s => s.ensureDailyQuests);
  const applyCaptureToQuests = useAppStore(s => s.applyCaptureToQuests);

  const flash = useSharedValue(0);
  const ripple = useSharedValue(0);
  const reticlePulse = useSharedValue(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [flashMode, setFlashMode] = useState<'off' | 'on'>('off');
  const [namingUri, setNamingUri] = useState<string | undefined>();
  const [namingOpen, setNamingOpen] = useState(false);
  const [draftName, setDraftName] = useState('');

  const zoomRef = useRef(0);
  const pinchBaseRef = useRef(0);
  const lastZoomCommitRef = useRef(0);

  const commitZoom = useCallback((next: number) => {
    const value = clampZoom(next);
    zoomRef.current = value;
    const now = Date.now();
    if (now - lastZoomCommitRef.current < 40) {
      return;
    }
    lastZoomCommitRef.current = now;
    setZoom(value);
  }, []);

  const finishZoom = useCallback((next: number) => {
    const value = clampZoom(next);
    zoomRef.current = value;
    lastZoomCommitRef.current = Date.now();
    setZoom(value);
  }, []);

  React.useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  React.useEffect(() => {
    reticlePulse.value = withRepeat(
      withTiming(1, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
      -1,
      true,
    );
  }, [reticlePulse]);

  const flashStyle = useAnimatedStyle(() => ({opacity: flash.value}));
  const rippleStyle = useAnimatedStyle(() => ({
    transform: [{scale: 1 + ripple.value * 0.06}],
  }));
  const reticleStyle = useAnimatedStyle(() => ({
    borderColor:
      reticlePulse.value > 0.5
        ? 'rgba(255,107,107,0.85)'
        : 'rgba(255,255,255,0.6)',
  }));

  // Pinch overlay — never wrap CameraView (causes Expo Go crash on some devices)
  const pinchGesture = Gesture.Pinch()
    .runOnJS(true)
    .onBegin(() => {
      pinchBaseRef.current = zoomRef.current;
    })
    .onUpdate(e => {
      commitZoom(pinchBaseRef.current + (e.scale - 1) * 0.5);
    })
    .onEnd(e => {
      finishZoom(pinchBaseRef.current + (e.scale - 1) * 0.5);
    })
    .onFinalize(e => {
      finishZoom(pinchBaseRef.current + (e.scale - 1) * 0.5);
    });

  const finishCapture = useCallback((imageUri?: string) => {
    setNamingUri(imageUri);
    setDraftName('');
    setNamingOpen(true);
  }, []);

  const saveNamedMemory = useCallback(async () => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      Alert.alert('Name required', 'Give this memory a name.');
      return;
    }
    const emoji =
      MEMORY_EMOJIS[Math.floor(Math.random() * MEMORY_EMOJIS.length)];
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    let imageUri = namingUri;
    let localImageUri = namingUri;
    let imageDataUri: string | undefined;
    try {
      if (namingUri) {
        const {encodeMemoryPhoto} = await import('../api/media');
        const encoded = await encodeMemoryPhoto(namingUri, id);
        if (encoded) {
          imageUri = encoded.dataUri;
          localImageUri = encoded.fileUri;
          imageDataUri = encoded.dataUri;
        }
      }
    } catch {
      // keep camera uri
    }
    const card: CatCard = {
      id,
      name: trimmed,
      rarity: rarityForLevel(1),
      score: rollScoreForRarity('common'),
      emoji,
      imageUri,
      localImageUri,
      imageDataUri,
      level: 1,
      maxLevel: MAX_CARD_LEVEL,
      stats: {
        charm: Math.floor(Math.random() * 12 + 5),
        stealth: Math.floor(Math.random() * 12 + 5),
        luck: Math.floor(Math.random() * 12 + 5),
      },
      capturedAt: new Date().toISOString(),
      locationLabel: 'Captured memory — develop it in Uncharted.',
    };
    addCard(card);
    selectCard(card.id);
    setNamingOpen(false);
    setNamingUri(undefined);
    setDraftName('');

    ensureDailyQuests();
    const active = useAppStore.getState().activeQuestId;
    const daily = questsForDay(dayKey());
    const activeDef = daily.all.find(q => q.id === active) ?? null;

    const finishQuestEval = async (tag: 'historic' | 'park' | 'water' | null) => {
      const loc = await resolveCaptureZone();
      const questResult = applyCaptureToQuests({
        tag,
        cardId: card.id,
        zoneId: loc.zoneId,
      });
      const zoneLabel = zoneById(questResult.zoneId)?.label ?? 'Uncharted';
      const gpsNote = loc.fromGps ? '' : '\n(Konum izni yok — bölge tahmini)';
      if (questResult.completed.length > 0) {
        Alert.alert('Görev!', questResult.message);
      } else if (questResult.missed) {
        Alert.alert(
          'Memory captured',
          `${card.name} Uncharted’a eklendi.\n📍 ${zoneLabel}${gpsNote}\n\n${questResult.missed}`,
        );
      } else {
        Alert.alert(
          'Memory captured!',
          `${card.name} is now in Uncharted.\n📍 ${zoneLabel}${gpsNote}`,
        );
      }
    };

    // Place quests: user must confirm — wrong/no confirm = no XP/prisms for that quest
    if (activeDef && isPlaceQuestKind(activeDef.kind)) {
      const placeLabel =
        activeDef.kind === 'historic'
          ? 'tarihi bir yapı'
          : activeDef.kind === 'park'
            ? 'bir park / yeşil alan'
            : 'su kenarı';
      Alert.alert(
        `${activeDef.emoji} Görev kontrolü`,
        `Bu fotoğraf gerçekten ${placeLabel} mı?\n\n“Hayır” dersen bu görev için ödül yok.`,
        [
          {
            text: 'Hayır',
            style: 'cancel',
            onPress: () => {
              void finishQuestEval(null);
            },
          },
          {
            text: 'Evet ✓',
            onPress: () => {
              if (isPlaceQuestKind(activeDef.kind)) {
                void finishQuestEval(activeDef.kind);
              } else {
                void finishQuestEval(null);
              }
            },
          },
        ],
      );
      return;
    }

    void finishQuestEval(null);
  }, [
    addCard,
    applyCaptureToQuests,
    draftName,
    ensureDailyQuests,
    namingUri,
    selectCard,
  ]);

  const playCaptureFx = useCallback(
    (imageUri?: string) => {
      flash.value = withSequence(
        withTiming(0.85, {duration: 60}),
        withTiming(0, {duration: 220}),
      );
      ripple.value = withSequence(
        withTiming(1, {duration: 280}),
        withTiming(0, {duration: 1}, finished => {
          if (finished) {
            runOnJS(finishCapture)(imageUri);
          }
        }),
      );
    },
    [finishCapture, flash, ripple],
  );

  const onSnap = async () => {
    let imageUri: string | undefined;
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.6,
        shutterSound: false,
      });
      imageUri = photo?.uri;
    } catch {
      // Fallback still creates a memory card without a photo
    }
    playCaptureFx(imageUri);
  };

  const hasPermission = permission?.granted === true;
  const showCamera = hasPermission;
  const zoomLabel = `${(1 + zoom * 2).toFixed(1)}×`;

  const onEnableCamera = async () => {
    try {
      // Already permanently denied — must open system settings
      if (permission && permission.granted === false && permission.canAskAgain === false) {
        Alert.alert(
          'Camera permission',
          'Camera access is blocked. Open Settings and allow Camera for Expo Go / SnapDex.',
          [
            {text: 'Cancel', style: 'cancel'},
            {text: 'Open Settings', onPress: () => Linking.openSettings()},
          ],
        );
        return;
      }
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert(
          'Camera permission',
          result.canAskAgain
            ? 'Please allow camera access to capture memories.'
            : 'Camera access is blocked. Open Settings to enable it.',
          result.canAskAgain
            ? [{text: 'OK'}]
            : [
                {text: 'Cancel', style: 'cancel'},
                {text: 'Open Settings', onPress: () => Linking.openSettings()},
              ],
        );
      }
    } catch {
      Alert.alert('Camera', 'Could not request camera permission.');
    }
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.cameraLayer, rippleStyle]}>
        {showCamera ? (
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              zoom={zoom}
              flash={flashMode}
              onCameraReady={() => setCameraReady(true)}
            />
        ) : (
          <ImageBackground
            source={{uri: CAMERA_PREVIEW_IMAGE}}
            style={StyleSheet.absoluteFill}
            resizeMode="cover">
            <View style={styles.fallbackDim}>
              <Pressable onPress={onEnableCamera} style={styles.permBtn}>
                <Text style={styles.permText}>Enable Camera</Text>
              </Pressable>
            </View>
          </ImageBackground>
        )}
      </Animated.View>

      {hasPermission ? (
        <GestureDetector gesture={pinchGesture}>
          <View style={styles.pinchLayer} collapsable={false} />
        </GestureDetector>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.flash, flashStyle]}
      />

      <Header
        floating
        glass
        showProfile
        showPrisms
        prismBalance={prismBalance}
      />

      <View style={styles.reticleWrap} pointerEvents="none">
        <Animated.View style={[styles.reticle, reticleStyle]}>
          <View style={styles.crossV} />
          <View style={styles.crossH} />
          <View style={styles.dot} />
        </Animated.View>
      </View>

      <View style={[styles.controls, {bottom: insets.bottom + 108}]}>
        <View style={styles.zoomRow}>
          {ZOOM_PRESETS.map(preset => {
            const active = Math.abs(zoom - preset.value) < 0.08;
            return (
              <Pressable
                key={preset.label}
                onPress={() => {
                  zoomRef.current = preset.value;
                  setZoom(preset.value);
                }}
                style={[styles.zoomChip, active && styles.zoomChipActive]}>
                <Text
                  style={[
                    styles.zoomChipText,
                    active && styles.zoomChipTextActive,
                  ]}>
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() =>
              setFlashMode(prev => (prev === 'off' ? 'on' : 'off'))
            }
            style={[
              styles.zoomChip,
              flashMode === 'on' && styles.zoomChipActive,
            ]}>
            <Text
              style={[
                styles.zoomChipText,
                flashMode === 'on' && styles.zoomChipTextActive,
              ]}>
              {flashMode === 'on' ? 'Flash On' : 'Flash'}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.zoomHint}>Pinch to zoom · {zoomLabel}</Text>
        <Pressable onPress={onSnap} style={[styles.shutter, shadows.lg]}>
          <View style={styles.shutterInner} />
        </Pressable>
        {!cameraReady && hasPermission ? (
          <Text style={styles.hint}>Warming up lens…</Text>
        ) : null}
      </View>

      <Modal
        visible={namingOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setNamingOpen(false);
          setNamingUri(undefined);
          setDraftName('');
        }}>
        <View style={styles.nameBackdrop}>
          <View style={styles.nameCard}>
            <Text style={styles.nameTitle}>Name this memory</Text>
            <Text style={styles.nameHint}>You can rename it later anytime.</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="e.g. Rooftop Dusk"
              placeholderTextColor={colors.textMuted}
              autoFocus
              maxLength={32}
              style={styles.nameInput}
              returnKeyType="done"
              onSubmitEditing={saveNamedMemory}
            />
            <Button title="Save memory" onPress={saveNamedMemory} />
            <Pressable
              onPress={() => {
                setNamingOpen(false);
                setNamingUri(undefined);
                setDraftName('');
              }}
              style={styles.nameCancel}>
              <Text style={styles.nameCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#000'},
  cameraLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  pinchLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
  },
  flash: {backgroundColor: '#FFF', zIndex: 3},
  fallbackDim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
    zIndex: 5,
  },
  permBtn: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
    zIndex: 6,
  },
  permText: {
    color: colors.onPrimary,
    fontWeight: typography.weight.bold,
  },
  reticleWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  reticle: {
    width: 140,
    height: 140,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossV: {
    position: 'absolute',
    width: 2,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  crossH: {
    position: 'absolute',
    height: 2,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
  },
  controls: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    zIndex: 10,
  },
  zoomRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.35)',
    padding: spacing.xs,
    borderRadius: borderRadius.full,
  },
  zoomChip: {
    minWidth: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  zoomChipActive: {
    backgroundColor: colors.primaryContainer,
  },
  zoomChipText: {
    color: 'rgba(255,255,255,0.85)',
    fontWeight: typography.weight.bold,
    fontSize: typography.size.sm,
  },
  zoomChipTextActive: {
    color: colors.onPrimary,
  },
  zoomHint: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium,
  },
  shutter: {
    width: 78,
    height: 78,
    borderRadius: borderRadius.full,
    borderWidth: 4,
    borderColor: colors.surfaceLowest,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
  },
  hint: {
    marginTop: spacing.sm,
    color: 'rgba(255,255,255,0.8)',
    fontSize: typography.size.xs,
  },
  nameBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  nameCard: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  nameTitle: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  nameHint: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.size.md,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  nameCancel: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  nameCancelText: {
    color: colors.textSecondary,
    fontWeight: typography.weight.semibold,
  },
});

export default CameraScreen;
