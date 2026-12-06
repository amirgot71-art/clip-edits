import React from 'react';
import { View, Text, Image, Pressable, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
import { C, CATS, pub } from './lib';

export const S = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 16 },
  logo: { color: C.text, fontSize: 28, fontWeight: '900', letterSpacing: 2 },
  logoA: { color: C.purple },
  h2: { color: C.text, fontSize: 18, fontWeight: '800', marginTop: 22, marginBottom: 10 },
  input: { backgroundColor: C.card, color: C.text, borderRadius: 14, paddingHorizontal: 16, height: 52, marginBottom: 12, borderWidth: 1, borderColor: C.line },
  btn: { backgroundColor: C.purple, borderRadius: 14, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  btn2: { borderColor: C.blue, borderWidth: 1.5, backgroundColor: 'transparent' },
  btnT: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 1 },
  card: { backgroundColor: C.card, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  thumb: { width: '100%', aspectRatio: 9 / 12, backgroundColor: '#1d1a2b' },
  cap: { color: C.text, fontSize: 13, fontWeight: '600', padding: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: C.line, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: C.purple, borderColor: C.purple },
  chipT: { color: C.text, fontSize: 12, fontWeight: '700' },
});

export const Btn = ({ t, onPress, outline, busy, style }) => (
  <Pressable onPress={onPress} disabled={busy} style={({ pressed }) => [S.btn, outline && S.btn2, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }, style]}>
    {busy ? <ActivityIndicator color="#fff" /> : <Text style={S.btnT}>{t}</Text>}
  </Pressable>
);

export const Logo = () => <Text style={S.logo}>CLIP <Text style={S.logoA}>EDITS</Text></Text>;

export function ClipCard({ clip, nav, style }) {
  return (
    <Pressable style={[{ flex: 1, margin: 5 }, style]} onPress={() => nav.navigate('Player', { clip })}>
      <View style={S.card}>
        <Image source={{ uri: pub(clip.thumb_path) }} style={S.thumb} />
        <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: '#000a', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 }}>
          <Text style={{ color: '#fff', fontSize: 11 }}>▶ {clip.views}</Text>
        </View>
        <Text style={S.cap} numberOfLines={2}>{clip.caption}</Text>
      </View>
    </Pressable>
  );
}

export const Grid = ({ data, nav, header, empty }) => (
  <FlatList data={data} numColumns={2} keyExtractor={(i) => i.id} contentContainerStyle={{ paddingBottom: 24 }}
    ListHeaderComponent={header} renderItem={({ item }) => <ClipCard clip={item} nav={nav} />}
    ListEmptyComponent={<Text style={{ color: C.mut, textAlign: 'center', marginTop: 40 }}>{empty || 'Nenhum clip encontrado.'}</Text>} />
);

export const Row = ({ title, data, nav }) => data.length === 0 ? null : (
  <View>
    <Text style={S.h2}>{title}</Text>
    <FlatList horizontal data={data} showsHorizontalScrollIndicator={false} keyExtractor={(i) => i.id}
      renderItem={({ item }) => <ClipCard clip={item} nav={nav} style={{ width: 140, flex: 0 }} />} />
  </View>
);

export const CatPick = ({ v, set }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
    {CATS.map((c) => <Pressable key={c} onPress={() => set(c)} style={[S.chip, v === c && S.chipOn]}><Text style={S.chipT}>{c}</Text></Pressable>)}
  </View>
);
