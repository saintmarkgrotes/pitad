import Feather from '@expo/vector-icons/Feather';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { type ComponentProps, type ReactNode, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const color = {
  cloud: '#f4f5f7',
  cobalt: '#1f3fbf',
  sun: '#ffc83d',
  ink: '#111f4c',
  muted: '#5a6685',
  white: '#ffffff',
};

/** Rounded colored panel at the top of a screen. */
export function Header({ yellow, children }: { yellow?: boolean; children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  useFocusEffect(useCallback(() => setStatusBarStyle(yellow ? 'dark' : 'light'), [yellow]));
  return (
    <View style={[ui.header, { paddingTop: top + 16 }, yellow && { backgroundColor: color.sun }]}>
      {children}
    </View>
  );
}

export function PillButton(props: {
  label: string;
  icon: ComponentProps<typeof Feather>['name'];
  onPress: () => void;
  blue?: boolean;
}) {
  const ink = props.blue ? color.white : color.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      style={({ pressed }) => [
        ui.button,
        { backgroundColor: props.blue ? color.cobalt : color.sun, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Feather name={props.icon} size={18} color={ink} />
      <Text style={[ui.buttonText, { color: ink }]}>{props.label}</Text>
    </Pressable>
  );
}

export function ComingSoon({ title }: { title: string }) {
  return (
    <View style={ui.screen}>
      <Header>
        <Text style={[ui.title, { color: color.white }]}>{title}</Text>
      </Header>
      <View style={ui.body}>
        <Text style={ui.muted}>Coming soon.</Text>
      </View>
    </View>
  );
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.cloud },
  header: {
    backgroundColor: color.cobalt,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    gap: 12,
  },
  body: { flex: 1, padding: 20, paddingBottom: 110, gap: 16, justifyContent: 'flex-end' },
  title: { fontSize: 30, fontWeight: '700', color: color.ink },
  muted: { fontSize: 14, color: color.muted },
  button: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 18,
    borderRadius: 32,
    elevation: 3,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
});
