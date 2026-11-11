import {useEffect, useRef} from "react";

export function useWhyUpdate(name: string, props: Record<string, any>): void {
    const prev = useRef<Record<string, any>>({});
    useEffect(() => {
        const changed: Record<string, {from: any; to: any}> = {};
        for (const key of Object.keys(props)) {
            if (!Object.is(prev.current[key], props[key])) {
                changed[key] = {from: prev.current[key], to: props[key]};
            }
        }
        if (Object.keys(changed).length > 0) {
            console.log(`[WhyUpdate] ${name} 重渲染原因:`, Object.keys(changed), changed);
        }
        prev.current = props;
    });
}
