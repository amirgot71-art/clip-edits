import 'react-native-url-polyfill/auto';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'COLE_AQUI_A_URL_DO_PROJETO';
export const SUPABASE_KEY = 'COLE_AQUI_A_ANON_KEY';
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});
export const Auth = React.createContext(null);
export const CATS = ['W EDIT', 'CLIP NEYMAR', 'CLIP FOOTBALL', 'CLIP REVERSE', 'CLIPS PARA EDITS'];
export const C = { bg: '#000', card: '#14121c', purple: '#8b5cf6', blue: '#3b82f6', text: '#fff', mut: '#9a98a8', line: '#2a2640' };
export const emailOf = (n) => `${n.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}@clipedits.app`;
export const pub = (p) => (p ? supabase.storage.from('clips').getPublicUrl(p).data.publicUrl : null);
