import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { supabase, Auth, C } from './lib';
import { Login, Home, Search, Categories, Category, Profile, Player, Admin } from './screens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: '#0a0914', border: C.line, primary: C.purple } };
const icons = { INÍCIO: 'home', PESQUISAR: 'search', CATEGORIAS: 'grid', PERFIL: 'person' };

function Tabs() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false, tabBarActiveTintColor: C.purple, tabBarInactiveTintColor: C.mut,
      tabBarStyle: { height: 62, paddingBottom: 8, paddingTop: 6, backgroundColor: '#0a0914', borderTopColor: C.line },
      tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      tabBarIcon: ({ color, size }) => <Ionicons name={icons[route.name]} size={size} color={color} />,
    })}>
      <Tab.Screen name="INÍCIO" component={Home} />
      <Tab.Screen name="PESQUISAR" component={Search} />
      <Tab.Screen name="CATEGORIAS" component={Categories} />
      <Tab.Screen name="PERFIL" component={Profile} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);

  const loadProfile = async (s) => {
    if (!s) return setProfile(null);
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).single();
    setProfile(data);
  };
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await loadProfile(data.session); setReady(true); });
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => l.subscription.unsubscribe();
  }, []);
  useEffect(() => { loadProfile(session); }, [session?.user?.id]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}><ActivityIndicator color={C.purple} size="large" /></View>;

  return (
    <SafeAreaProvider>
      <Auth.Provider value={{ session, profile, refresh: () => loadProfile(session) }}>
        <NavigationContainer theme={theme}>
          <StatusBar style="light" />
          <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}>
            {!session ? <Stack.Screen name="Login" component={Login} /> : (
              <>
                <Stack.Screen name="Tabs" component={Tabs} />
                <Stack.Screen name="Category" component={Category} />
                <Stack.Screen name="Player" component={Player} />
                <Stack.Screen name="Admin" component={Admin} />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </Auth.Provider>
    </SafeAreaProvider>
  );
}
