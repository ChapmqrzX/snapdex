import React, {useMemo, useState} from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {Pressable} from 'react-native-gesture-handler';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import {Button, Header, MemoryCard, SoftBackground} from '../components';
import {scoreForCard} from '../data/mockData';
import {useAppStore} from '../store/useAppStore';
import {borderRadius, colors, spacing, typography} from '../theme';
import type {CatCard} from '../types';
import type {RootStackParamList} from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

const PODIUM_LAYOUT: {
  slot: 0 | 1 | 2;
  rank: string;
  heightBoost: number;
}[] = [
  {slot: 0, rank: '2', heightBoost: 12},
  {slot: 1, rank: '1', heightBoost: 0},
  {slot: 2, rank: '3', heightBoost: 20},
];

function memoryLocation(card: CatCard): string {
  const label = card.locationLabel?.trim();
  if (!label) {
    return 'Unknown';
  }
  if (label.length <= 18 && !label.includes('—')) {
    return label;
  }
  return label.split(/[\s,.—–-]/)[0] || 'Memory';
}

export function ProfileScreen({navigation}: Props) {
  const {width} = useWindowDimensions();
  const userName = useAppStore(s => s.userName);
  const avatarUri = useAppStore(s => s.avatarUri);
  const cards = useAppStore(s => s.cards);
  const podiumCardIds = useAppStore(s => s.podiumCardIds);
  const setUserName = useAppStore(s => s.setUserName);
  const setAvatarUri = useAppStore(s => s.setAvatarUri);
  const setPodiumCard = useAppStore(s => s.setPodiumCard);

  const [draftName, setDraftName] = useState(userName);
  const [pickerSlot, setPickerSlot] = useState<0 | 1 | 2 | null>(null);

  const podiumDisplay = useMemo(
    () =>
      PODIUM_LAYOUT.map(s => {
        const id = podiumCardIds[s.slot];
        return {
          ...s,
          card: id ? cards.find(c => c.id === id) : undefined,
        };
      }),
    [cards, podiumCardIds],
  );

  const cardWidth = Math.min((width - spacing.screen * 2 - 24) / 3, 110);

  const pickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to set a profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const saveName = () => {
    const result = setUserName(draftName);
    if (!result.ok) {
      Alert.alert('SnapDex', result.message);
      return;
    }
    Alert.alert('SnapDex', result.message);
  };

  return (
    <SoftBackground>
      <Header
        title="Profile"
        left={
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Pressable onPress={pickAvatar} style={styles.avatarWrap}>
          {avatarUri ? (
            <Image source={{uri: avatarUri}} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarLetter}>
                {userName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.changePhoto}>Change photo</Text>
        </Pressable>

        {avatarUri ? (
          <Pressable
            onPress={() => setAvatarUri(null)}
            style={styles.removePhoto}>
            <Text style={styles.removePhotoText}>Remove photo</Text>
          </Pressable>
        ) : null}

        <Text style={styles.label}>Display name</Text>
        <TextInput
          value={draftName}
          onChangeText={setDraftName}
          placeholder="Your name"
          placeholderTextColor={colors.textMuted}
          maxLength={24}
          style={styles.input}
        />
        <Button title="Save name" onPress={saveName} style={styles.saveBtn} />

        <Text style={styles.sectionTitle}>Podium</Text>
        <Text style={styles.sectionHint}>
          Showcase up to 3 memories. Tap a slot to choose a card.
        </Text>

        <View style={styles.podiumRow}>
          {podiumDisplay.map(item => (
            <View
              key={item.slot}
              style={[styles.podiumCol, {paddingTop: item.heightBoost}]}>
              <Text style={styles.rankBadge}>#{item.rank}</Text>
              <Pressable
                onPress={() => setPickerSlot(item.slot)}
                onLongPress={() => {
                  if (item.card) {
                    setPodiumCard(item.slot, null);
                  }
                }}
                style={[
                  styles.slot,
                  item.slot === 1 && styles.slotCenter,
                  {width: cardWidth},
                ]}>
                {item.card ? (
                  <MemoryCard
                    rarity={item.card.rarity}
                    imageUri={
                      item.card.imageUri ??
                      'https://vm-memory-photo-collectibles.vusercontent.net/memories/santorini.png'
                    }
                    title={item.card.name}
                    location={memoryLocation(item.card)}
                    score={scoreForCard(item.card)}
                    width={cardWidth}
                    showStats={false}
                    enableSpin={false}
                  />
                ) : (
                  <View style={[styles.emptySlot, {width: cardWidth, height: cardWidth / (3 / 4.3)}]}>
                    <Text style={styles.emptyPlus}>+</Text>
                    <Text style={styles.emptyLabel}>Add</Text>
                  </View>
                )}
              </Pressable>
            </View>
          ))}
        </View>
        <Text style={styles.longPressHint}>Long-press a slot to clear it</Text>
      </ScrollView>

      <Modal
        visible={pickerSlot !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerSlot(null)}>
        <View style={styles.pickerBackdrop}>
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>Choose a memory</Text>
            <ScrollView style={styles.pickerList}>
              {cards.length === 0 ? (
                <Text style={styles.pickerEmpty}>
                  No memories yet — capture one first.
                </Text>
              ) : (
                cards.map(card => (
                  <Pressable
                    key={card.id}
                    style={styles.pickerRow}
                    onPress={() => {
                      if (pickerSlot !== null) {
                        setPodiumCard(pickerSlot, card.id);
                      }
                      setPickerSlot(null);
                    }}>
                    {card.imageUri ? (
                      <Image
                        source={{uri: card.imageUri}}
                        style={styles.pickerThumb}
                      />
                    ) : (
                      <View style={styles.pickerThumbFallback}>
                        <Text>{card.emoji}</Text>
                      </View>
                    )}
                    <View style={styles.pickerMeta}>
                      <Text style={styles.pickerName}>{card.name}</Text>
                      <Text style={styles.pickerRarity}>
                        {card.rarity} · {scoreForCard(card)}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>
            <Button
              title="Cancel"
              variant="ghost"
              onPress={() => setPickerSlot(null)}
            />
          </View>
        </View>
      </Modal>
    </SoftBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.screen,
    paddingBottom: 40,
    alignItems: 'center',
  },
  back: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
  },
  avatarWrap: {alignItems: 'center', marginTop: spacing.md, gap: spacing.sm},
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: borderRadius.full,
    borderWidth: 3,
    borderColor: colors.primaryContainer,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: typography.size.hero,
    fontWeight: typography.weight.bold,
    color: colors.onPrimary,
  },
  changePhoto: {
    color: colors.secondary,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm,
  },
  removePhoto: {marginTop: spacing.xs},
  removePhotoText: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
  },
  label: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
  },
  input: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.size.md,
    color: colors.text,
    backgroundColor: colors.surfaceLowest,
  },
  saveBtn: {marginTop: spacing.sm, alignSelf: 'stretch'},
  sectionTitle: {
    alignSelf: 'stretch',
    marginTop: spacing.xl,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  sectionHint: {
    alignSelf: 'stretch',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: spacing.sm,
    width: '100%',
  },
  podiumCol: {alignItems: 'center', gap: spacing.xs},
  rankBadge: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.extrabold,
    color: colors.primary,
  },
  slot: {alignItems: 'center'},
  slotCenter: {transform: [{scale: 1.06}]},
  emptySlot: {
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceLowest,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  emptyPlus: {
    fontSize: 28,
    color: colors.textMuted,
    fontWeight: typography.weight.bold,
  },
  emptyLabel: {
    fontSize: typography.size.xs,
    color: colors.textMuted,
    fontWeight: typography.weight.semibold,
  },
  longPressHint: {
    marginTop: spacing.md,
    fontSize: typography.size.xs,
    color: colors.textMuted,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    maxHeight: '70%',
    backgroundColor: colors.surfaceLowest,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  pickerTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  pickerList: {maxHeight: 360},
  pickerEmpty: {
    textAlign: 'center',
    color: colors.textSecondary,
    paddingVertical: spacing.xl,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.surfaceVariant,
  },
  pickerThumb: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
  },
  pickerThumbFallback: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerMeta: {flex: 1},
  pickerName: {
    fontWeight: typography.weight.semibold,
    color: colors.text,
  },
  pickerRarity: {
    fontSize: typography.size.xs,
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
});

export default ProfileScreen;
