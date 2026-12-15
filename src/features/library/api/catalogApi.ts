import {libraryGet} from "./client.ts";
import type {
    LibraryBookDetail,
    LibrarySearchResult,
    LiveSeatStatus,
    RankedBook,
    SearchField,
    SeatAreasResponse,
} from "./types.ts";

export const libraryCatalogApi = {
    getSeats(signal?: AbortSignal) {
        return libraryGet<LiveSeatStatus>("/seats", {signal});
    },

    getSeatAreas(signal?: AbortSignal) {
        return libraryGet<SeatAreasResponse>("/seats/areas", {signal});
    },

    getRanking(signal?: AbortSignal) {
        return libraryGet<RankedBook[]>("/ranking", {signal});
    },

    searchBooks(keyword: string, field: SearchField = "TEXTALL", page = 1, signal?: AbortSignal) {
        return libraryGet<LibrarySearchResult>("/search", {
            params: {keyword, field, page},
            signal,
        });
    },

    getBookDetail(id: string, signal?: AbortSignal) {
        return libraryGet<LibraryBookDetail>(`/books/${encodeURIComponent(id)}`, {signal});
    },
};
