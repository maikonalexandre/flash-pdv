import debounce from 'lodash.debounce';
import { useEffect, useMemo, useRef } from 'react';

type DebounceOptions = {
	leading?: boolean;
	trailing?: boolean;
	maxWait?: number;
};

export const useDebounce = (
	callback: (arg?: any) => void,
	delay: number = 500,
	options?: DebounceOptions,
) => {
	const ref = useRef((_arg?: any) => {});

	useEffect(() => {
		ref.current = callback;
	}, [callback]);

	const debouncedCallback = useMemo(() => {
		return debounce(() => ref.current(), delay, options);
	}, [delay, options]);

	return debouncedCallback;
};
