'use client';

import { useState, useEffect, useCallback } from 'react';
import { SEOUL_CITY_HALL, isInSeoulArea } from '@/lib/utils/geo';

export interface GeolocationState {
  lat: number;
  lng: number;
  isFallback: boolean;
  fallbackReason: string | null;
  loading: boolean;
  error: string | null;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    lat: SEOUL_CITY_HALL.lat,
    lng: SEOUL_CITY_HALL.lng,
    isFallback: false,
    fallbackReason: null,
    loading: true,
    error: null,
  });

  const requestLocation = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setState({
        lat: SEOUL_CITY_HALL.lat,
        lng: SEOUL_CITY_HALL.lng,
        isFallback: true,
        fallbackReason: '브라우저에서 위치 서비스를 지원하지 않아요',
        loading: false,
        error: 'Geolocation unsupported',
      });
      return;
    }

    setState((prev) => ({ ...prev, loading: true }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;

        if (!isInSeoulArea(userLat, userLng)) {
          setState({
            lat: SEOUL_CITY_HALL.lat,
            lng: SEOUL_CITY_HALL.lng,
            isFallback: true,
            fallbackReason: '현재 위치가 서울 외 지역이어서 서울시청 기준으로 보여드려요',
            loading: false,
            error: null,
          });
        } else {
          setState({
            lat: userLat,
            lng: userLng,
            isFallback: false,
            fallbackReason: null,
            loading: false,
            error: null,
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
  }, [requestLocation]);

  return { ...state, retry: requestLocation };
}
