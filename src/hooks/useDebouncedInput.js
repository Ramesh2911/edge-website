import { useEffect, useRef, useState } from "react";

// ============================================================
// useDebouncedInput — local text/number input state that commits
// to the parent after `delay` ms of quiet.
//
// - typing stays instant (local state)
// - parent (URL) only updates once typing pauses → no fetch per keystroke
// - external changes (Clear All, browser back, shared link) sync back in,
//   but never clobber keystrokes typed after the last committed value
// ============================================================

export default function useDebouncedInput(value, onCommit, delay = 400) {
    const [local, setLocal] = useState(value);
    const timerRef = useRef(null);
    const lastEmittedRef = useRef(value);
    const commitRef = useRef(onCommit);

    // Always call the freshest commit closure (filters come from props/URL).
    commitRef.current = onCommit;

    // Sync external value changes (reset / URL navigation) without
    // overwriting in-progress typing after our own commit round-trip.
    useEffect(() => {
        if (value !== lastEmittedRef.current) {
            lastEmittedRef.current = value;
            setLocal(value);
        }
    }, [value]);

    useEffect(() => () => clearTimeout(timerRef.current), []);

    const setValue = (next) => {
        setLocal(next);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            lastEmittedRef.current = next;
            commitRef.current(next);
        }, delay);
    };

    return [local, setValue];
}
