import React, { useCallback, useContext, useState } from 'react';
import { View, Text, TextInput, Image, Pressable, ScrollView, Alert, Share, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { supabase, Auth, C, CATS, pub, SUPABASE_URL, SUPABASE_KEY } from './lib';
import { S, Btn, CatPick } from './ui';

export function Player({ route, navigation }) {
  const { clip } = route.params; const url = pub(clip.video_path); const [busy, setBusy] = useState(false);
  const player = useVideoPlayer(url, (p) => { p.loop = true; p.play(); });
  React.useEffect(() => { supabase.rpc('bump', { cid: clip.id, kind: 'view' }); }, []);
  const download = async () => {
    try {
      setBusy(true);
      const perm = await MediaLibrary.requestPermissionsAsync(true);
      if (!perm.granted) throw new Error('Permissão negada para salvar na galeria.');
      const file = FileSystem.cacheDirectory + `clip_${clip.id}.mp4`;
      const r = await FileSystem.downloadAsync(url, file);
      await MediaLibrary.saveToLibraryAsync(r.uri);
      supabase.rpc('bump', { cid: clip.id, kind: 'download' });
      Alert.alert('Pronto!', 'Clip salvo na galeria do celular.');
    } catch (e) { Alert.alert('Erro ao baixar', String(e.message || e)); } finally { setBusy(false); }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <Pressable onPress={() => navigation.goBack()} style={{ padding: 14 }}><Ionicons name="chevron-back" size={26} color="#fff" /></Pressable>
      <VideoView player={player} style={{ width: '100%', flex: 1 }} contentFit="contain" nativeControls allowsFullscreen />
      <View style={{ padding: 16 }}>
        <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{clip.caption}</Text>
        <Text style={{ color: C.purple, marginTop: 4, fontWeight: '700' }}>{clip.category}</Text>
        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <Btn t="BAIXAR" busy={busy} onPress={download} style={{ flex: 1, marginRight: 8 }} />
          <Btn t="COMPARTILHAR" outline onPress={() => Share.share({ message: `${clip.caption}\n${url}` })} style={{ flex: 1 }} />
        </View>
      </View>
    </SafeAreaView>
  );
}

async function upload(path, uri, type, token) {
  const r = await FileSystem.uploadAsync(`${SUPABASE_URL}/storage/v1/object/clips/${path}`, uri, {
    httpMethod: 'POST', uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY, 'Content-Type': type, 'x-upsert': 'true' },
  });
  if (r.status >= 300) throw new Error(r.body);
}

export function Admin({ navigation }) {
  const { profile } = useContext(Auth);
  const [clips, setClips] = useState([]); const [drafts, setDrafts] = useState([]);
  const [edit, setEdit] = useState(null); const [busy, setBusy] = useState(false);
  const load = () => supabase.from('clips').select('*').order('created_at', { ascending: false }).then(({ data }) => setClips(data || []));
  useFocusEffect(useCallback(() => { load(); }, []));
  if (!profile?.is_admin) return <SafeAreaView style={S.screen}><Text style={{ color: C.mut, marginTop: 60, textAlign: 'center' }}>Acesso restrito.</Text></SafeAreaView>;

  const pick = async () => {
    const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!p.granted) return Alert.alert('Permissão necessária', 'Libere o acesso à galeria.');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: true, quality: 1 });
    if (r.canceled) return;
    const ds = await Promise.all(r.assets.map(async (a) => {
      let thumb = null; try { thumb = (await VideoThumbnails.getThumbnailAsync(a.uri, { time: 1000 })).uri; } catch {}
      return { uri: a.uri, thumb, caption: '', category: CATS[0] };
    }));
    setDrafts(ds);
  };
  const upd = (i, patch) => setDrafts((d) => d.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const publish = async () => {
    if (drafts.some((d) => !d.caption.trim())) return Alert.alert('Legenda', 'Escreva a legenda de todos os vídeos.');
    setBusy(true);
    try {
      const token = (await supabase.auth.getSession()).data.session.access_token;
      for (const d of drafts) {
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        await upload(`videos/${id}.mp4`, d.uri, 'video/mp4', token);
        if (d.thumb) await upload(`thumbs/${id}.jpg`, d.thumb, 'image/jpeg', token);
        const { error } = await supabase.from('clips').insert({ caption: d.caption.trim(), category: d.category, video_path: `videos/${id}.mp4`, thumb_path: d.thumb ? `thumbs/${id}.jpg` : null });
        if (error) throw error;
      }
      setDrafts([]); load(); Alert.alert('Publicado!', 'Os clips já estão disponíveis para todos.');
    } catch (e) { Alert.alert('Erro ao publicar', String(e.message || e)); } finally { setBusy(false); }
  };
  const save = async () => {
    const { error } = await supabase.from('clips').update({ caption: edit.caption, category: edit.category }).eq('id', edit.id);
    if (error) return Alert.alert('Erro', error.message);
    setEdit(null); load();
  };
  const del = () => Alert.alert('Excluir clip?', 'Essa ação não pode ser desfeita.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => {
      await supabase.storage.from('clips').remove([edit.video_path, edit.thumb_path].filter(Boolean));
      await supabase.from('clips').delete().eq('id', edit.id); setEdit(null); load();
    } }]);

  const totalV = clips.reduce((s, c) => s + c.views, 0), totalD = clips.reduce((s, c) => s + c.downloads, 0);
  return (
    <SafeAreaView style={S.screen}>
      <Pressable onPress={() => navigation.goBack()} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
        <Ionicons name="chevron-back" size={24} color={C.text} /><Text style={[S.h2, { margin: 0 }]}>Painel ADM</Text>
      </Pressable>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', marginBottom: 12 }}>
          {[['Clips', clips.length], ['Views', totalV], ['Downloads', totalD]].map(([l, v]) => (
            <View key={l} style={[S.card, { flex: 1, margin: 4, padding: 12, alignItems: 'center' }]}>
              <Text style={{ color: C.blue, fontSize: 20, fontWeight: '900' }}>{v}</Text><Text style={{ color: C.mut, fontSize: 11 }}>{l}</Text>
            </View>))}
        </View>
        {drafts.length === 0 ? <Btn t="ADICIONAR CLIPS" onPress={pick} /> : (
          <View>
            {drafts.map((d, i) => (
              <View key={i} style={[S.card, { padding: 12, marginBottom: 12 }]}>
                {d.thumb && <Image source={{ uri: d.thumb }} style={{ width: '100%', height: 180, borderRadius: 10, marginBottom: 10 }} resizeMode="cover" />}
                <TextInput style={S.input} placeholder="Legenda (ex: Neymar edit clip)" placeholderTextColor={C.mut} value={d.caption} onChangeText={(t) => upd(i, { caption: t })} />
                <CatPick v={d.category} set={(c) => upd(i, { category: c })} />
              </View>))}
            <Btn t="PUBLICAR" busy={busy} onPress={publish} />
            <Btn t="CANCELAR" outline onPress={() => setDrafts([])} style={{ marginTop: 10 }} />
          </View>)}
        <Text style={S.h2}>Gerenciar clips</Text>
        {clips.map((c) => (
          <Pressable key={c.id} onPress={() => setEdit(c)} style={[S.card, { flexDirection: 'row', marginBottom: 10 }]}>
            <Image source={{ uri: pub(c.thumb_path) }} style={{ width: 70, height: 90, backgroundColor: '#1d1a2b' }} />
            <View style={{ flex: 1, padding: 10 }}>
              <Text style={{ color: '#fff', fontWeight: '700' }} numberOfLines={2}>{c.caption}</Text>
              <Text style={{ color: C.purple, fontSize: 12, marginTop: 2 }}>{c.category}</Text>
              <Text style={{ color: C.mut, fontSize: 12, marginTop: 4 }}>▶ {c.views}   ⬇ {c.downloads}</Text>
            </View>
          </Pressable>))}
        <View style={{ height: 30 }} />
      </ScrollView>
      <Modal visible={!!edit} transparent animationType="slide" onRequestClose={() => setEdit(null)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#000a' }}>
          <View style={{ backgroundColor: '#0f0d1a', padding: 18, borderTopLeftRadius: 22, borderTopRightRadius: 22 }}>
            <Text style={[S.h2, { marginTop: 0 }]}>Editar clip</Text>
            <TextInput style={S.input} value={edit?.caption} onChangeText={(t) => setEdit({ ...edit, caption: t })} placeholderTextColor={C.mut} />
            {edit && <CatPick v={edit.category} set={(c) => setEdit({ ...edit, category: c })} />}
            <Btn t="SALVAR" onPress={save} />
            <Btn t="EXCLUIR" outline onPress={del} style={{ marginTop: 10, borderColor: '#ef4444' }} />
            <Btn t="FECHAR" outline onPress={() => setEdit(null)} style={{ marginTop: 10 }} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
  }
