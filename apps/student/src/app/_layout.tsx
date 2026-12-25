import {useEffect} from 'react';
import {Platform, View} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {usePathname} from 'expo-router';
import {useFonts} from 'expo-font';
import {COLORS as C, DUSK} from '../model';
import {AppProvider} from '../state';
import {AppShell} from '../components/AppShell';
import {Loading} from '../ui';

const DUSK_ROUTES = ['/afterhours', '/tuckshop', '/merchant'];

export default function RootLayout() {
  const pathname = usePathname();
  const isDusk = DUSK_ROUTES.some(r => pathname.startsWith(r));
  const bg = isDusk ? DUSK.canvas : C.canvas;

  const [fontsLoaded] = useFonts({
    DMSans: require('../../assets/fonts/PlusJakartaSans-Regular.ttf'),
    DMSansMedium: require('../../assets/fonts/PlusJakartaSans-Medium.ttf'),
    DMSansSemiBold: require('../../assets/fonts/PlusJakartaSans-Bold.ttf'),
    JakartaExtraBold: require('../../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
    DMSansBold: require('../../assets/fonts/PlusJakartaSans-Bold.ttf'),
    ManropeBold: require('../../assets/fonts/PlusJakartaSans-ExtraBold.ttf'),
    SpaceGroteskMedium: require('../../assets/fonts/SpaceGrotesk-Medium.ttf'),
    SpaceGroteskBold: require('../../assets/fonts/SpaceGrotesk-Bold.ttf'),
    InstrumentSerif: require('../../assets/fonts/InstrumentSerif-Regular.ttf'),
    IBMPlexMonoMedium: require('../../assets/fonts/IBMPlexMono-Medium.ttf'),
    IBMPlexMonoBold: require('../../assets/fonts/IBMPlexMono-Bold.ttf'),
  });

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = bg;
      document.body.style.color = isDusk ? DUSK.ink : C.ink;
    }
  }, [bg, isDusk]);

  return (
    <SafeAreaProvider style={{flex: 1, backgroundColor: bg}}>
      <StatusBar style={isDusk ? 'light' : 'dark'} />
      <AppProvider>
        <View style={{flex: 1, backgroundColor: bg}}>
          {fontsLoaded ? <AppShell /> : <Loading label="Launching HostelXpress…" />}
        </View>
      </AppProvider>
    </SafeAreaProvider>
  );
}
