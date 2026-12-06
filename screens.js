import React, { useCallback, useContext, useState } from 'react';
import { View, Text, TextInput, FlatList, Pressable, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { supabase, Auth, C, CATS, emailOf } from './lib';
import { S, Btn, Logo, Grid, Row } from './ui';

export { Player, Admin } from './screens2';

export function Login() {
  const [name, setName] = useState(''); const [pass, setPass] = useState(''); const [code, setCode] = useState('');
  const [adm, setAdm] = useState(false); const [busy, setBusy] = useState(false);

  const go = async (create) => {
    const clean = name.trim();
    if (clean.replace(/[^a-zA-Z0-9]/g, '').length < 3) return Alert.alert('Nome inválido', 'Use pelo menos 3 letras ou números.');
    if (pass.length < 6) return Alert.alert('Senha curta', 'Use pelo menos 6 caracteres.');
    setBusy(true);
    const email = emailOf(clean);
    const { error } = create
      ? await supabase.auth.signUp({ email, password: pass, options: { data: { name: clean } } })
      : await supabase.auth.signInWithPassword({ email, password: pass });
    if (error) { setBusy(false); return Alert.alert('Erro', error.message); }
    if (create) { const r = await supabase.auth.signInWithPassword({ email, password: pass }); if (r.error) { setBusy(false); return Alert.alert('Erro', r.error.message); } }
    if (adm && code) {
      const { data, error: e2 } = await supabase.functions.invoke('admin-claim', { body: { code } });
      if (e2 || !data?.ok) Alert.alert('Acesso ADM negado', data?.error || 'Código inválido ou bloqueado.');
    }
    setBusy(false);
  };
  return (
    <SafeAreaView style={[S.screen, { justifyContent: 'center' }]}>
      <View style={{ alignItems: 'center', marginBottom: 36 }}><Logo /><Text style={{ color: C.mut, marginTop: 6 }}>Clips de futebol para seus edits</Text></View>
      <TextInput style={S.input} placeholder="Nome" placeholderTextColor={C.mut} value={name} onChangeText={setName} autoCapitalize="none" />
      <TextInput style={S.input} placeholder="Senha" placeholderTextColor={C.mut} value={pass} onChangeText={setPass} secureTextEntry />
      {adm && <TextInput style={[S.input, { borderColor: C.blue }]} placeholder="Código do administrador" placeholderTextColor={C.mut} value={code} onChangeText={setCode} secureTextEntry keyboardType="number-pad" />}
      <Btn t="ENTRAR" onPress={() => go(false)} busy={busy} />
      <Btn t="CRIAR CONTA" outline onPress={() => go(true)} busy={busy} style={{ marginTop: 12 }} />
      <Pressable onPress={() => setAdm(!adm)} style={{ alignItems: 'center', padding: 18 }}>
        <Text style={{ color: C.blue, fontWeight: '700' }}>{adm ? 'Ocultar acesso ADM' : 'Acesso do administrador'}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

export function Home({ navigation }) {
  const [recent, setRecent] = useState([]); const [pop, setPop] = useState([]); const [rec, setRec] = useState([]);
  const [loading, setLoading] = useState(true);
  useFocusEffect(useCallback(() => {
    (async () => {
      const { data } = await supabase.from('clips').select('*').order('created_at', { ascending: false }).limit(60);
      const all = data || [];
      setRecent(all.slice(0, 10));
      setPop([...all].sort((a, b) => b.views - a.views).slice(0, 10));
      setRec([...all].sort(() => Math.random() - 0.5).slice(0, 10));
      setLoading(false);
    })();
  }, []));
  return (
    <SafeAreaView style={S.screen} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: 12 }}><Logo /></View>
        <Pressable onPress={() => navigation.navigate('PESQUISAR')} style={[S.input, { flexDirection: 'row', alignItems: 'center', marginTop: 16 }]}>
          <Ionicons name="search" size={18} color={C.mut} /><Text style={{ color: C.mut, marginLeft: 10 }}>Buscar clips, edits...</Text>
        </Pressable>
        <Text style={S.h2}>Categorias</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATS.map((c, i) => (
            <Pressable key={c} onPress={() => navigation.navigate('Category', { cat: c })}
              style={{ width: 130, height: 76, borderRadius: 14, marginRight: 10, padding: 12, justifyContent: 'flex-end', backgroundColor: i % 2 ? '#1b2a5c' : '#2e1b5c', borderWidth: 1, borderColor: i % 2 ? C.blue : C.purple }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{c}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {loading ? <ActivityIndicator color={C.purple} style={{ marginTop: 40 }} /> : recent.length === 0
          ? <Text style={{ color: C.mut, textAlign: 'center', marginTop: 50 }}>Ainda não há clips publicados.</Text> : (
          <>
            <Row title="🆕 Clips recentes" data={recent} nav={navigation} />
            <Row title="🔥 Clips populares" data={pop} nav={navigation} />
            <Row title="⭐ Recomendados" data={rec} nav={navigation} />
          </>)}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

export function Search({ navigation }) {
  const [q, setQ] = useState(''); const [res, setRes] = useState([]); const [done, setDone] = useState(false);
  const run = async (text) => {
    setQ(text);
    if (text.trim().length < 2) { setRes([]); setDone(false); return; }
    const { data } = await supabase.rpc('search_clips', { q: text.trim() });
    setRes(data || []); setDone(true);
  };
  return (
    <SafeAreaView style={S.screen} edges={['top']}>
      <TextInput style={[S.input, { marginTop: 12 }]} placeholder="Ex: Neymar edit, Messi clip..." placeholderTextColor={C.mut} value={q} onChangeText={run} autoCorrect={false} />
      <Grid data={res} nav={navigation} empty={done ? 'Nada encontrado. Tente outras palavras.' : 'Pesquise por legenda ou categoria.'} />
    </SafeAreaView>
  );
}

export function Categories({ navigation }) {
  return (
    <SafeAreaView style={S.screen} edges={['top']}>
      <Text style={[S.h2, { marginTop: 14 }]}>Categorias</Text>
      <FlatList data={CATS} numColumns={2} keyExtractor={(c) => c} renderItem={({ item, index }) => (
        <Pressable onPress={() => navigation.navigate('Category', { cat: item })}
          style={{ flex: 1, margin: 5, height: 110, borderRadius: 16, padding: 14, justifyContent: 'flex-end', backgroundColor: index % 2 ? '#1b2a5c' : '#2e1b5c', borderWidth: 1, borderColor: index % 2 ? C.blue : C.purple }}>
          <Text style={{ color: '#fff', fontWeight: '900' }}>{item}</Text>
        </Pressable>
      )} />
    </SafeAreaView>
  );
}

export function Category({ route, navigation }) {
  const cat = route.params.cat; const [d, setD] = useState([]);
  useFocusEffect(useCallback(() => { supabase.from('clips').select('*').eq('category', cat).order('created_at', { ascending: false }).then(({ data }) => setD(data || [])); }, [cat]));
  return (
    <SafeAreaView style={S.screen}>
      <Pressable onPress={() => navigation.goBack()} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
        <Ionicons name="chevron-back" size={24} color={C.text} /><Text style={[S.h2, { margin: 0 }]}>{cat}</Text>
      </Pressable>
      <Grid data={d} nav={navigation} />
    </SafeAreaView>
  );
}

export function Profile({ navigation }) {
  const { profile, session } = useContext(Auth);
  return (
    <SafeAreaView style={S.screen} edges={['top']}>
      <View style={{ alignItems: 'center', marginTop: 40 }}>
        <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 38, fontWeight: '900' }}>{(profile?.name || '?')[0].toUpperCase()}</Text>
        </View>
        <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', marginTop: 14 }}>{profile?.name}</Text>
        <Text style={{ color: profile?.is_admin ? C.blue : C.mut, marginTop: 4 }}>{profile?.is_admin ? 'Administrador' : 'Usuário'}</Text>
        <Text style={{ color: C.mut, fontSize: 12, marginTop: 4 }}>{session?.user?.email}</Text>
      </View>
      <View style={{ marginTop: 40 }}>
        {profile?.is_admin && <Btn t="PAINEL ADM" onPress={() => navigation.navigate('Admin')} style={{ marginBottom: 12 }} />}
        <Btn t="SAIR" outline onPress={() => supabase.auth.signOut()} />
      </View>
    </SafeAreaView>
  );
    }
