import { create } from 'zustand';
import { WS_BASE } from '@/config/env';
import { fetchFeatureFlags } from '@/api/flags';
import type { FeatureFlagChangedEvent } from '@/api/types';

interface FlagsState {
  flags: Record<string, boolean>;
  wsConnected: boolean;
  load: () => Promise<void>;
  subscribe: () => () => void;
  /** Met à jour un flag localement (optimistic). Le WS écrasera avec la vraie valeur. */
  setFlag: (name: string, enabled: boolean) => void;
}

let wsInstance: WebSocket | null = null;

export const useFlagsStore = create<FlagsState>((set, get) => ({
  flags: {},
  wsConnected: false,

  load: async () => {
    const list = await fetchFeatureFlags();
    set({
      flags: Object.fromEntries(list.map((f) => [f.name, f.enabled])),
    });
  },

  setFlag: (name, enabled) => {
    set((state) => ({ flags: { ...state.flags, [name]: enabled } }));
  },

  subscribe: () => {
    if (wsInstance?.readyState === WebSocket.OPEN) {
      return () => wsInstance?.close();
    }

    const ws = new WebSocket(`${WS_BASE}/ws/v1/feature-flags`);
    wsInstance = ws;

    ws.onopen = () => set({ wsConnected: true });
    ws.onclose = () => set({ wsConnected: false });
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as {
          type: string;
          data: FeatureFlagChangedEvent;
        };
        if (msg.type === 'feature.flag.changed') {
          const current = get().flags;
          set({
            flags: { ...current, [msg.data.name]: msg.data.enabled },
          });
        }
      } catch {
        /* ignore malformed */
      }
    };

    return () => {
      ws.close();
      wsInstance = null;
    };
  },
}));
