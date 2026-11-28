import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Trigger subtle success haptic vibration
 */
export const hapticSuccess = async () => {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (e) {
    // Graceful fallback on unsupported devices
  }
};

/**
 * Trigger warning haptic vibration
 */
export const hapticWarning = async () => {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch (e) {
    // Graceful fallback
  }
};

/**
 * Trigger error haptic vibration
 */
export const hapticError = async () => {
  if (Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch (e) {
    // Graceful fallback
  }
};

/**
 * Trigger light or medium impact tap vibration
 */
export const hapticImpact = async (style = 'medium') => {
  if (Platform.OS === 'web') return;
  try {
    const feedbackStyle =
      style === 'heavy'
        ? Haptics.ImpactFeedbackStyle.Heavy
        : style === 'light'
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Medium;
    await Haptics.impactAsync(feedbackStyle);
  } catch (e) {
    // Graceful fallback
  }
};
