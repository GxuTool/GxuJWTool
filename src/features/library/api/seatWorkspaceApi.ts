import {libraryGet, libraryPost} from "./client.ts";
import type {
    SeatBookView,
    SeatCancelResult,
    SeatChallenge,
    SeatChoice,
    SeatItem,
    SeatRecordsResult,
    SeatReserveResult,
    SeatSearchResult,
    SeatTimesResult,
    SeatView,
    SeatViewData,
} from "./types.ts";

const WORKSPACE_TIMEOUT = 32000;

function sessionConfig(session: string, params?: Record<string, unknown>, signal?: AbortSignal) {
    return {
        headers: {"x-library-seat-session": session},
        params,
        signal,
        timeout: WORKSPACE_TIMEOUT,
    };
}

export const librarySeatApi = {
    getChallenge(signal?: AbortSignal) {
        return libraryPost<SeatChallenge>("/seats/challenge", {}, {
            timeout: 28000,
            signal,
        });
    },

    signIn(
        payload: {challenge: string; account: string; password: string; answer: string},
        signal?: AbortSignal,
    ) {
        return libraryPost<{session: string}>("/seats/login", payload, {
            timeout: 45000,
            signal,
        });
    },

    getView(session: string, view: SeatView, signal?: AbortSignal) {
        return libraryGet<SeatViewData>(
            `/seats/workspace/view/${view}`,
            sessionConfig(session, undefined, signal),
        );
    },

    getOptions(session: string, view: SeatBookView, building: string, signal?: AbortSignal) {
        return libraryGet<SeatChoice[]>(
            "/seats/workspace/options",
            sessionConfig(session, {view, building}, signal),
        );
    },

    searchSeats(session: string, params: Record<string, string>, signal?: AbortSignal) {
        return libraryGet<SeatSearchResult>(
            "/seats/workspace/search",
            sessionConfig(session, params, signal),
        );
    },

    getMapRooms(
        session: string,
        params: {onDate: string; building: string; floor: string},
        signal?: AbortSignal,
    ) {
        return libraryGet<SeatChoice[]>(
            "/seats/workspace/map/rooms",
            sessionConfig(session, params, signal),
        );
    },

    getMapLayout(session: string, room: string, date: string, signal?: AbortSignal) {
        return libraryGet<(SeatItem | null)[][]>(
            "/seats/workspace/map/layout",
            sessionConfig(session, {room, date}, signal),
        );
    },

    getTimes(
        session: string,
        params: {seat: string; date: string; view: SeatBookView; start?: string},
        signal?: AbortSignal,
    ) {
        return libraryGet<SeatTimesResult>(
            "/seats/workspace/times",
            sessionConfig(session, params, signal),
        );
    },

    getMoreRecords(
        session: string,
        view: "reservations" | "violations",
        offset: string,
        signal?: AbortSignal,
    ) {
        return libraryGet<SeatRecordsResult>(
            `/seats/workspace/records/${view}`,
            sessionConfig(session, {offset}, signal),
        );
    },

    reserve(
        session: string,
        payload: {seat: string; date: string; view: SeatBookView; start: string; end: string},
        signal?: AbortSignal,
    ) {
        return libraryPost<SeatReserveResult>(
            "/seats/workspace/reserve",
            payload,
            sessionConfig(session, undefined, signal),
        );
    },

    cancel(session: string, id: string, signal?: AbortSignal) {
        return libraryPost<SeatCancelResult>(
            "/seats/workspace/cancel",
            {id},
            sessionConfig(session, undefined, signal),
        );
    },

    logout(session: string) {
        return libraryPost<void>(
            "/seats/workspace/logout",
            {},
            sessionConfig(session),
        );
    },
};
