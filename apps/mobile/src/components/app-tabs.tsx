import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';

import { color } from '@/features/ui';

const TABS = [
  ['index', 'Home', 'home'],
  ['explore', 'Explore', 'compass'],
  ['record', 'Record', 'disc'],
  ['training', 'Training', 'calendar'],
  ['profile', 'Profile', 'user'],
] as const;

export default function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.cobalt,
        tabBarInactiveTintColor: color.ink,
        tabBarStyle: {
          position: 'absolute',
          marginHorizontal: 12,
          marginBottom: 16,
          height: 68,
          paddingTop: 6,
          borderRadius: 34,
          borderTopWidth: 0,
          backgroundColor: color.white,
          elevation: 8,
        },
      }}
    >
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color: tint }) => <Feather name={icon} size={22} color={String(tint)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
