'use client';

import { useState, useEffect, useCallback } from 'react';
import { SEOUL_CITY_HALL, isInSeoulArea } from '@/lib/utils/geo';
import { SEOUL_DISTRICT_CENTERS } from '@/lib/constants';

export interface GeolocationState {
  lat: number;
  lng: number;
  isFallback: boolean;
  fallbackReason: string | null;
  loading: boolean;
  error: string | null;
  /** 사용자가 직접 고른 자치구 (없으면 GPS 기준) */
  manualDistrict: string | null;
}

const STORAGE_KEY = 'oneulmwohae_location';
const CHANGE_EVENT = 'oneulmwohae:location-change';

function readManualDistrict(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { district?: string };
    return parsed.district && parsed.district in SEOUL_DISTRICT_CENTERS ? parsed.district : null;
  } catch {
    return null;
  }
}

/**
 * 기준 위치를 직접 고른 자치구로 저장한다. null이면 다시 현재 위치(GPS)를 쓴다.
 * 같은 화면의 다른 useGeolocation 인스턴스에도 바로 반영된다.
 */
export function setManualLocation(district: string | null) {
  try {
    if (district) localStorage.setItem(STORAGE_KEY, JSON.stringify({ district }));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* 저장 실패해도 이번 화면에서는 이벤트로 반영 */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    lat: SEOUL_CITY_HALL.lat,
    lng: SEOUL_CITY_HALL.lng,
    isFallback: false,
    fallbackReason: null,
    loading: true,
    error: null,
    manualDistrict: null,
  });

  const requestLocation = useCallback(() => {
    // 1) 직접 고른 자치구가 있으면 GPS를 묻지 않고 그 좌표를 쓴다
    const manual = readManualDistrict();
    if (manual) {
      const c = SEOUL_DISTRICT_CENTERS[manual as keyof typeof SEOUL_DISTRICT_CENTERS];
      setState({
        lat: c.lat,
        lng: c.lng,
        isFallback: false,
        fallbackReason: null,
        loading: false,
        error: null,
        manualDistrict: manual,
      });
      return;
    }

    if (typeof window === 'undefined' || !navigator.geolocation) {
      setState({
        lat: SEOUL_CITY_HALL.lat,
        lng: SEOUL_CITY_HALL.lng,
        isFallback: true,
        fallbackReason: '브라우저에서 위치 서비스를 지원하지 않아요',
        loading: false,
        error: 'Geolocation unsupported',
        manualDistrict: null,
      });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, manualDistrict: null }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;

        if (!isInSeoulArea(userLat, userLng)) {
          setState({
            lat: SEOUL_CITY_HALL.lat,
            lng: SEOUL_CITY_HALL.lng,
            isFallback: true,
            fallbackReason: '현재 위치가 서울 밖이라 서울시청 기준으로 보여드려요',
            loading: false,
            error: null,
            manualDistrict: null,
          });
        } else {
          setState({
            lat: userLat,
            lng: userLng,
            isFallback: false,
            fallbackReason: null,
            loading: false,
            error: null,
            manualDistrict: null,
          });
        }
      },
      (err) => {
        let reason = '위치 권한이 꺼져 있어 서울시청 기준으로 보여드려요';
        if (err.code === err.PERMISSION_DENIED) {
          reason = '위치 접근이 거부되어 서울시청 기준으로 보여드려요';
        } else if (err.code === err.TIMEOUT) {
          reason = '위치 확인 시간이 초과되어 서울시청 기준으로 보여드려요';
        }

        setState({
          lat: SEOUL_CITY_HALL.lat,
          lng: SEOUL_CITY_HALL.lng,
          isFallback: true,
          fallbackReason: reason,
          loading: false,
          error: err.message,
          manualDistrict: null,
        });
      },
      {
        enableHighAccuracy: false,
        timeout: 5000,
        maximumAge: 60000,
      }
    );
  }, []);

  useEffect(() => {
    requestLocation();
    window.addEventListener(CHANGE_EVENT, requestLocation);
    return () => window.removeEventListener(CHANGE_EVENT, requestLocation);
  }, [requestLocation]);

  /** 표시용 이름: "마포구" / "내 주변" / "서울시청" */
  const label = state.manualDistrict ?? (state.isFallback ? '서울시청' : '내 주변');

  return { ...state, label, retry: requestLocation };
}
