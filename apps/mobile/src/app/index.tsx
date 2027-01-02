import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { color, Header, PillButton, ui } from '@/features/ui';

export default function HomeScreen() {
  return (
    <View style={ui.screen}>
      <Header>
        <Text style={[ui.title, { color: color.white, fontStyle: 'italic' }]}>pitad</Text>
        <Text style={[ui.title, { color: color.white }]}>Ready when you are</Text>
      </Header>
      <View style={ui.body}>
        <View style={{ flexDirection: 'row' }}>
          <PillButton label="Get ready" icon="play" onPress={() => router.navigate('/record')} />
        </View>
      </View>
    </View>
  );
}
