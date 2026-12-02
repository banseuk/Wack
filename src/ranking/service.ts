import { createClient } from '@supabase/supabase-js';

export interface RankingRow {
  player_id: string;
  display_name: string;
  highest_wave: number;
  place: number;
}

export function createRankingService() {
  const env = import.meta.env;
  const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const client = createClient(url, key);
  let playerId = '';
  return {
    async connect() {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      let session = data.session;
      if (!session) {
        const signed = await client.auth.signInAnonymously();
        if (signed.error) throw signed.error;
        session = signed.data.session;
      }
      if (!session) throw new Error('로그인 실패');
      playerId = session.user.id;
    },
    async submit(name: string, wave: number) {
      const { error } = await client.rpc('submit_ranking', { p_name: name, p_wave: wave });
      if (error) throw error;
    },
    async list(): Promise<RankingRow[]> {
      const { data, error } = await client.rpc('read_ranking');
      if (error) throw error;
      return data as RankingRow[];
    },
    get playerId() {
      return playerId;
    },
    subscribe(refresh: () => void, status: (connected: boolean) => void) {
      const channel = client
        .channel('ranking')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rankings' }, refresh)
        .subscribe((state) => {
          status(state === 'SUBSCRIBED');
          if (state === 'SUBSCRIBED') refresh();
        });
      return () => void client.removeChannel(channel);
    },
  };
}
