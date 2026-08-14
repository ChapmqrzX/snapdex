import {Alert, Platform, Share} from 'react-native';
import * as Sharing from 'expo-sharing';
import type {CatCard} from '../types';
import {scoreForCard} from '../data/mockData';

function cardShareMessage(card: CatCard): string {
  const rarity =
    card.rarity.charAt(0).toUpperCase() + card.rarity.slice(1);
  return `SnapDex’te yakaladım: “${card.name}” · ${rarity} L${card.level} · skor ${scoreForCard(card)}\nhttps://snapdex.app/card/${encodeURIComponent(card.id)}`;
}

/** Native share sheet — photo when possible, otherwise text + deep-link style URL */
export async function shareMemoryCard(card: CatCard): Promise<void> {
  const message = cardShareMessage(card);
  const uri = card.imageUri?.trim();

  try {
    if (uri && (uri.startsWith('file:') || uri.startsWith('content:'))) {
      const can = await Sharing.isAvailableAsync();
      if (can) {
        await Sharing.shareAsync(uri, {
          dialogTitle: 'Share SnapDex card',
          mimeType: 'image/jpeg',
        });
        return;
      }
    }

    await Share.share(
      Platform.OS === 'ios'
        ? {message, url: uri && uri.startsWith('http') ? uri : undefined}
        : {message: uri && uri.startsWith('http') ? `${message}\n${uri}` : message},
    );
  } catch (e) {
    if (e instanceof Error && e.message.includes('User did not share')) {
      return;
    }
    Alert.alert('Share', e instanceof Error ? e.message : 'Could not share');
  }
}
