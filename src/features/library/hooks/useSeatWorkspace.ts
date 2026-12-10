import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import axios from "axios";
import {useUnToast} from "@/components/un-ui/UnToast.tsx";
import {LibraryApiError} from "../api/client.ts";
import {librarySeatApi} from "../api/seatWorkspaceApi.ts";
import type {
    SeatBookView,
    SeatChoice,
    SeatItem,
    SeatReserveResult,
    SeatView,
} from "../api/types.ts";
import type {SelectedSeatTarget} from "../components/SeatReserveModal.tsx";

export const WORKSPACE_VIEW_TABS: {value: SeatView; label: string}[] = [
    {value: "self", label: "自选座位"},
    {value: "map", label: "布局选座"},
    {value: "favorites", label: "常用座位"},
    {value: "reservations", label: "我的预约"},
    {value: "violations", label: "违约记录"},
];

export const WORKSPACE_FILTER_LABELS: Record<string, string> = {
    onDate: "日期",
    building: "场馆",
    room: "房间",
    floor: "楼层",
    hour: "时长",
    startMin: "开始时间",
    endMin: "结束时间",
    power: "电源",
    window: "靠窗",
};

interface UseSeatWorkspaceOptions {
    session: string;
    onSessionExpired: () => void;
    onSignedOut: () => void;
}

export function useSeatWorkspace({
    session,
    onSessionExpired,
    onSignedOut,
}: UseSeatWorkspaceOptions) {
    const {createToast} = useUnToast();

    const [view, setView] = useState<SeatView>("self");
    const [filtersConfig, setFiltersConfig] = useState<Record<string, SeatChoice[]>>({});
    const [values, setValues] = useState<Record<string, string>>({});
    const [seatNumber, setSeatNumber] = useState("");
    const [onlyFree, setOnlyFree] = useState(false);

    const [seats, setSeats] = useState<SeatItem[]>([]);
    const [roomChoices, setRoomChoices] = useState<SeatChoice[]>([]);
    const [selectedRoom, setSelectedRoom] = useState("");
    const [layout, setLayout] = useState<(SeatItem | null)[][]>([]);
    const [records, setRecords] = useState<string[][]>([]);

    const [notice, setNotice] = useState("");
    const [noticeConfirmed, setNoticeConfirmed] = useState(false);
    const [next, setNext] = useState<string | null>(null);
    const [queried, setQueried] = useState(false);
    const [resultsDate, setResultsDate] = useState("");
    const [loading, setLoading] = useState(true);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState("");
    const [reserveTarget, setReserveTarget] = useState<SelectedSeatTarget | null>(null);

    const snapshotRef = useRef<Record<string, string> | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const requestIdRef = useRef(0);

    const isRecords = view === "reservations" || view === "violations";

    const handleApiError = useCallback(
        (err: unknown) => {
            if (axios.isCancel(err)) return;
            if (err instanceof LibraryApiError && err.isSessionExpired) {
                onSessionExpired();
                return;
            }
            setError(err instanceof Error ? err.message : "馆方座位系统暂不可用");
        },
        [onSessionExpired],
    );

    const clearQuery = useCallback(() => {
        setSeats([]);
        setRoomChoices([]);
        setSelectedRoom("");
        setLayout([]);
        setNext(null);
        setQueried(false);
        setResultsDate("");
        snapshotRef.current = null;
    }, []);

    const loadView = useCallback(
        async (targetView: SeatView) => {
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;
            const currentId = ++requestIdRef.current;

            setReserveTarget(null);
            clearQuery();
            setRecords([]);
            setFiltersConfig({});
            setValues({});
            setSeatNumber("");
            setNotice("");
            setNoticeConfirmed(false);
            setError("");
            setLoading(true);
            setWorking(false);
            try {
                const data = await librarySeatApi.getView(session, targetView, controller.signal);
                if (currentId !== requestIdRef.current) return;
                const nextFilters = data.filters ?? {};
                setFiltersConfig(nextFilters);
                setValues({onDate: nextFilters.onDate?.[0]?.value ?? ""});
                if (targetView === "favorites") setSeats(data.seats ?? []);
                setRecords(data.records ?? []);
                setNotice(data.notice ?? "");
                setNext(data.next ?? null);
            } catch (err) {
                if (currentId === requestIdRef.current) handleApiError(err);
            } finally {
                if (currentId === requestIdRef.current) setLoading(false);
            }
        },
        [session, clearQuery, handleApiError],
    );

    useEffect(() => {
        loadView(view);
        return () => abortRef.current?.abort();
    }, [view, loadView]);

    const runAction = useCallback(
        async <T,>(
            task: (signal?: AbortSignal) => Promise<T>,
            onSuccess: (res: T) => void,
        ) => {
            if (working) return;
            const currentId = requestIdRef.current;
            const signal = abortRef.current?.signal;
            setWorking(true);
            setError("");
            try {
                const res = await task(signal);
                if (currentId === requestIdRef.current) onSuccess(res);
            } catch (err) {
                if (currentId === requestIdRef.current) handleApiError(err);
            } finally {
                if (currentId === requestIdRef.current) setWorking(false);
            }
        },
        [working, handleApiError],
    );

    const selectFilter = useCallback(
        (key: string, value: string) => {
            setValues(prev => {
                const nextVal = {...prev, [key]: value};
                if (key === "building") {
                    const dependent = view === "map" ? "floor" : "room";
                    nextVal[dependent] = "";
                }
                return nextVal;
            });

            if ((key === "onDate" && view === "map") || key === "floor") {
                clearQuery();
            }
            if (key !== "building") return;

            const dependent = view === "map" ? "floor" : "room";
            if (view === "map") clearQuery();

            const parent = value && value !== "null" ? value : "null";
            if (view === "map" && parent === "null") {
                setFiltersConfig(prev => ({...prev, [dependent]: []}));
                return;
            }

            const bookView: SeatBookView = view === "map" ? "map" : "self";
            runAction(
                signal => librarySeatApi.getOptions(session, bookView, parent, signal),
                items => {
                    setFiltersConfig(prev => ({
                        ...prev,
                        [dependent]:
                            view === "self" ? [{value: "null", label: "不限房间"}, ...items] : items,
                    }));
                },
            );
        },
        [view, session, clearQuery, runAction],
    );

    const searchSeats = useCallback(
        (byNumber = false, more = false) => {
            const date = values.onDate;
            if (!date && !more) {
                setError("请选择日期。");
                return;
            }
            if (byNumber && !seatNumber.trim() && !more) {
                setError("请输入座位号。");
                return;
            }
            const params: Record<string, string> =
                more && snapshotRef.current ? {...snapshotRef.current} : {...values};
            if (byNumber && !more) params.name = seatNumber.trim();
            const offset = more ? (next ?? "") : "";

            runAction(
                signal => librarySeatApi.searchSeats(session, {...params, offset}, signal),
                res => {
                    setSeats(prev => {
                        if (!more) return res.seats;
                        const merged = new Map<string, SeatItem>();
                        for (const s of [...prev, ...res.seats]) merged.set(s.id, s);
                        return Array.from(merged.values());
                    });
                    setNext(res.next);
                    snapshotRef.current = params;
                    setResultsDate(params.onDate ?? "");
                    setQueried(true);
                },
            );
        },
        [values, seatNumber, next, session, runAction],
    );

    const findRooms = useCallback(() => {
        const {onDate, building, floor} = values;
        if (!onDate || !building || !floor) {
            setError("请选择日期、场馆和楼层。");
            return;
        }
        runAction(
            signal => librarySeatApi.getMapRooms(session, {onDate, building, floor}, signal),
            rooms => {
                setRoomChoices(rooms);
                setSelectedRoom("");
                setLayout([]);
                setResultsDate(onDate);
                setQueried(true);
            },
        );
    }, [values, session, runAction]);

    const openLayout = useCallback(
        (room: SeatChoice) => {
            runAction(
                signal => librarySeatApi.getMapLayout(session, room.value, resultsDate, signal),
                board => {
                    setSelectedRoom(room.label);
                    setLayout(board);
                },
            );
        },
        [session, resultsDate, runAction],
    );

    const loadMoreRecords = useCallback(() => {
        if (!next || (view !== "reservations" && view !== "violations")) return;
        runAction(
            signal => librarySeatApi.getMoreRecords(session, view, next, signal),
            res => {
                setRecords(prev => [...prev, ...res.records]);
                setNext(res.next);
            },
        );
    }, [next, view, session, runAction]);

    const openSeat = useCallback(
        (seat: SeatItem) => {
            const date = view === "favorites" ? values.onDate : resultsDate;
            if (seat.disabled || !date || isRecords) return;
            setReserveTarget({seat, date, view});
        },
        [view, values.onDate, resultsDate, isRecords],
    );

    const handleReserved = useCallback(
        (result: SeatReserveResult) => {
            setReserveTarget(null);
            setNotice(result.message);
            setNoticeConfirmed(result.confirmed);
            if (result.confirmed) {
                const toast = createToast(result.message, undefined, "success");
                toast.close(2500);
            }
        },
        [createToast],
    );

    const logout = useCallback(async () => {
        try {
            await librarySeatApi.logout(session);
        } catch {
            // 馆方不可用时本地直接退出
        } finally {
            const toast = createToast("已退出馆方座位登录", undefined, "primary");
            toast.close(2000);
            onSignedOut();
        }
    }, [session, createToast, onSignedOut]);

    const filterKeys = useMemo(
        () =>
            Object.keys(WORKSPACE_FILTER_LABELS).filter(
                key => (filtersConfig[key]?.length ?? 0) > 0,
            ),
        [filtersConfig],
    );

    return {
        view,
        setView,
        isRecords,
        filtersConfig,
        filterKeys,
        values,
        seatNumber,
        setSeatNumber,
        onlyFree,
        toggleOnlyFree: () => setOnlyFree(v => !v),
        seats,
        roomChoices,
        selectedRoom,
        layout,
        records,
        notice,
        noticeConfirmed,
        next,
        queried,
        loading,
        working,
        error,
        reserveTarget,
        closeReserve: () => setReserveTarget(null),
        refreshView: () => loadView(view),
        selectFilter,
        searchSeats,
        findRooms,
        openLayout,
        loadMoreRecords,
        openSeat,
        handleReserved,
        logout,
    };
}
