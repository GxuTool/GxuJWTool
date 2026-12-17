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

export interface SeatChallenge {
    challenge: string;
    image: string;
}

export type SeatView = "self" | "map" | "favorites" | "reservations" | "violations";
export type SeatBookView = "self" | "map" | "favorites";

export interface SeatChoice {
    value: string;
    label: string;
}

export interface SeatItem {
    id: string;
    label: string;
    room: string;
    status: string;
    state: "free" | "disabled" | "other";
    disabled: boolean;
}

export interface SeatViewData {
    filters?: Record<string, SeatChoice[]>;
    seats?: SeatItem[];
    records?: string[][];
    cancelIds?: (string | null)[];
    notice?: string;
    next?: string | null;
}

export interface SeatSearchResult {
    seats: SeatItem[];
    next: string | null;
}

export interface SeatRecordsResult {
    records: string[][];
    cancelIds?: (string | null)[];
    next: string | null;
}

export interface SeatTimesResult {
    options: SeatChoice[];
    room?: string;
    building?: string;
}

export interface SeatReserveResult {
    confirmed: boolean;
    message: string;
}

export type SeatCancelResult = SeatReserveResult;

export interface SelectedSeatTarget {
    seat: SeatItem;
    date: string;
    view: SeatBookView;
}
