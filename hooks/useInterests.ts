'use client';

import { useEffect, useState } from 'react';
import { INTERESTS_CHANGE_EVENT, readInterests } from '@/lib/interests';

/** 저장된 관심사. ready가 true가 되기 전에는 아직 기기 저장소를 읽지 않은 상태 */
export function useInterests() {
  const [interests, setInterests] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setInterests(readInterests());
      setReady(true);
    };
    sync();
    window.addEventListener(INTERESTS_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(INTERESTS_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return { interests, ready };
}
