'use client';

import { useEffect, useState } from 'react';
import { INTERESTS_CHANGE_EVENT, readInterests, syncInterestsWithAccount } from '@/lib/interests';
import { useAuth } from '@/components/auth/AuthContext';

/** 저장된 관심사. ready가 true가 되기 전에는 아직 기기 저장소를 읽지 않은 상태 */
export function useInterests() {
  const [interests, setInterests] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const { user } = useAuth();
  const userId = user?.id;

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

  // 로그인하면 계정에 저장된 관심사로 맞춘다 (바뀌면 change 이벤트로 위 sync가 반영)
  useEffect(() => {
    if (userId) void syncInterestsWithAccount();
  }, [userId]);

  return { interests, ready };
}
