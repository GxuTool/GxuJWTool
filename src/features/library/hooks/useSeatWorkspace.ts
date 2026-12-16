import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import axios from "axios";
import {useUnToast} from "@/components/un-ui/UnToast.tsx";
import {LibraryApiError, libraryErrorMessage} from "../api/client.ts";
import {librarySeatApi} from "../api/seatWorkspaceApi.ts";
import type {
    SeatBookView,
    SeatChoice,
    SeatItem,
    SeatReserveResult,
    SeatView,
    SelectedSeatTarget,
} from "../api/types.ts";
import {WORKSPACE_FILTER_LABELS} from "../utils/libraryHelpers.ts";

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

    const [seats, setSeats] = useState<SeatItem[]>([]);
    const [roomChoices, setRoomChoices] = useState<SeatChoice[]>([]);
    const [selectedRoom, setSelectedRoom] = useState("");
    const [layout, setLayout] = useState<(SeatItem | null)[][]>([]);
    const [records, setRecords] = useState<string[][]>([]);
    const [cancelIds, setCancelIds] = useState<(string | null)[]>([]);
    const [cancellingId, setCancellingId] = useState<string | null>(null);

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
    const viewAbortRef = useRef<AbortController | null>(null);
    const actionAbortRef = useRef<AbortController | null>(null);

    const isRecords = view === "reservations" || view === "violations";

    const handleApiError = useCallback(
        (err: unknown) => {
            if (axios.isCancel(err)) return;
            if (err instanceof LibraryApiError && err.isSessionExpired) {
                onSessionExpired();
                return;
            }
            setError(libraryErrorMessage(err));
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
            viewAbortRef.current?.abort();
            actionAbortRef.current?.abort();
            const controller = new AbortController();
            viewAbortRef.current = controller;

            setReserveTarget(null);
            clearQuery();
            setRecords([]);
            setCancelIds([]);
            setCancellingId(null);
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
                if (controller.signal.aborted) return;
                const nextFilters = data.filters ?? {};
                setFiltersConfig(nextFilters);
                setValues({onDate: nextFilters.onDate?.[0]?.value ?? ""});
                if (targetView === "favorites") setSeats(data.seats ?? []);
                setRecords(data.records ?? []);
                setCancelIds(data.cancelIds ?? []);
                setNotice(data.notice ?? "");
                setNext(data.next ?? null);
            } catch (err) {
                if (!controller.signal.aborted) handleApiError(err);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        },
        [session, clearQuery, handleApiError],
    );

    useEffect(() => {
        loadView(view);
        return () => {
            viewAbortRef.current?.abort();
            actionAbortRef.current?.abort();
        };
    }, [view, loadView]);

    const runAction = useCallback(
        async <T,>(
            task: (signal: AbortSignal) => Promise<T>,
            onSuccess: (res: T) => void,
            cancelPrevious = true,
        ) => {
            if (!cancelPrevious && working) return;
            if (cancelPrevious) actionAbortRef.current?.abort();
            const controller = new AbortController();
            actionAbortRef.current = controller;

            setWorking(true);
            setError("");
            try {
                const res = await task(controller.signal);
                if (!controller.signal.aborted) onSuccess(res);
            } catch (err) {
                if (!controller.signal.aborted) handleApiError(err);
            } finally {
                if (!controller.signal.aborted) setWorking(false);
            }
        },
        [working, handleApiError],
    );

    const selectFilter = useCallback(
        (key: string, value: string) => {
            const dependent = view === "map" ? "floor" : "room";
            setValues(prev => {
                const nextVal = {...prev, [key]: value};
                if (key === "building") nextVal[dependent] = "";
                return nextVal;
            });

            if ((key === "onDate" && view === "map") || key === "floor") {
                clearQuery();
            }
            if (key !== "building") return;

            if (view === "map") clearQuery();

            const parent = value || "null";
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
        (byNumber: boolean) => {
            if (!values.onDate) {
                setError("请选择日期。");
                return;
            }
            if (byNumber && !seatNumber.trim()) {
                setError("请输入座位号。");
                return;
            }
            const params: Record<string, string> = {...values};
            if (byNumber) params.name = seatNumber.trim();

            runAction(
                signal => librarySeatApi.searchSeats(session, {...params, offset: ""}, signal),
                res => {
                    setSeats(res.seats);
                    setNext(res.next);
                    snapshotRef.current = params;
                    setResultsDate(params.onDate ?? "");
                    setQueried(true);
                },
            );
        },
        [values, seatNumber, session, runAction],
    );

    const loadMoreSeats = useCallback(() => {
        if (!next || !snapshotRef.current) return;
        const params = {...snapshotRef.current};
        runAction(
            signal => librarySeatApi.searchSeats(session, {...params, offset: next}, signal),
            res => {
                setSeats(prev => {
                    const merged = new Map<string, SeatItem>();
                    for (const s of [...prev, ...res.seats]) merged.set(s.id, s);
                    return Array.from(merged.values());
                });
                setNext(res.next);
            },
            false,
        );
    }, [next, session, runAction]);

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
                setCancelIds(prev => [
                    ...prev,
                    ...(res.cancelIds ?? res.records.map(() => null)),
                ]);
                setNext(res.next);
            },
            false,
        );
    }, [next, view, session, runAction]);

    const cancelReservation = useCallback(
        (id: string) => {
            if (working || cancellingId) return;
            setCancellingId(id);
            runAction(
                async signal => {
                    const result = await librarySeatApi.cancel(session, id, signal);
                    const refreshed = await librarySeatApi.getView(
                        session,
                        "reservations",
                        signal,
                    );
                    return {result, refreshed};
                },
                ({result, refreshed}) => {
                    setRecords(refreshed.records ?? []);
                    setCancelIds(refreshed.cancelIds ?? []);
                    setNext(refreshed.next ?? null);
                    setNotice(result.message);
                    setNoticeConfirmed(result.confirmed);
                    if (result.confirmed) {
                        const toast = createToast(result.message, undefined, "success");
                        toast.close(2500);
                    }
                },
                false,
            ).finally(() => setCancellingId(null));
        },
        [working, cancellingId, session, runAction, createToast],
    );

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
        loading,
        working,
        error,
        notice: {text: notice, confirmed: noticeConfirmed},
        filter: {
            keys: filterKeys,
            config: filtersConfig,
            values,
            seatNumber,
            setSeatNumber,
            select: selectFilter,
        },
        seats: {
            items: seats,
            queried,
            hasMore: view === "self" && Boolean(next),
            search: searchSeats,
            loadMore: loadMoreSeats,
        },
        map: {
            queried,
            roomChoices,
            selectedRoom,
            layout,
            findRooms,
            openLayout,
        },
        records: {
            items: records,
            cancelIds,
            cancellingId,
            hasMore: Boolean(next),
            loadMore: loadMoreRecords,
            cancel: cancelReservation,
        },
        reserve: {
            target: reserveTarget,
            open: openSeat,
            close: () => setReserveTarget(null),
            onReserved: handleReserved,
        },
        refreshView: () => loadView(view),
        logout,
    };
}
