export type SearchField = "TEXTALL" | "TITLE_ABS1" | "AUTHOR" | "ISN_SHOW";

export interface LibraryBookSummary {
    id: string;
    title: string;
    author: string;
    publisher: string;
    year: string;
    callNumber: string;
    copies: number | null;
    available: number | null;
}

export interface LibrarySearchResult {
    total: number;
    pages: number;
    books: LibraryBookSummary[];
}

export interface RankedBook {
    id: string;
    title: string;
    rank: number;
}

export interface BookField {
    label: string;
    value: string;
}

export interface BookHolding {
    location: string;
    callNumber: string;
    barcode: string;
    status: string;
}

export interface LibraryBookDetail {
    title: string;
    fields: BookField[];
    holdings: BookHolding[];
}

export interface LiveSeatStatus {
    available: number;
    inUse: number;
    awaitingCheckIn: number;
    checkedAt: string;
}

export interface SeatAreaRoom {
    id: number;
    name: string;
    floor: number | null;
    inUse: number | null;
    available: number | null;
}

export interface SeatAreasResponse {
    roomCount: number;
    inUse: number | null;
    available: number | null;
    rooms: SeatAreaRoom[];
    checkedAt: string;
}
