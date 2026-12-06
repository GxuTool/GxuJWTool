import type {Reschedule} from "gxu-tool-adapters/jw";
import {create} from "zustand/react";

interface RescheduleStore {
    byClassId: Record<string, Reschedule[]>;
    setAll: (byClassId: Record<string, Reschedule[]>) => void;
}

export const useRescheduleStore = create<RescheduleStore>()(set => ({
    byClassId: {},
    setAll: byClassId => set({byClassId}),
}));
