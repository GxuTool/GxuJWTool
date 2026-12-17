import {create} from "zustand";
import {mmkv} from "@/store/mmkv.ts";

const ACCOUNT_KEY = "library_seat_account";
const PASSWORD_KEY = "library_seat_password";

interface SeatSessionState {
    session: string | null;
    savedAccount: string;
    savedPassword: string;
    setSession: (session: string | null) => void;
    clearSession: () => void;
    saveCredentials: (account: string, password: string) => void;
}

export const useSeatSessionStore = create<SeatSessionState>(set => ({
    session: null,
    savedAccount: mmkv.getString(ACCOUNT_KEY) ?? "",
    savedPassword: mmkv.getString(PASSWORD_KEY) ?? "",

    setSession: session => set({session}),
    clearSession: () => set({session: null}),

    saveCredentials: (account, password) => {
        const trimmed = account.trim();
        mmkv.set(ACCOUNT_KEY, trimmed);
        mmkv.set(PASSWORD_KEY, password);
        set({savedAccount: trimmed, savedPassword: password});
    },
}));
