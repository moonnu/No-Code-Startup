'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Event } from '@/lib/types';
import { EventMapProps } from './EventMap';
import { SEOUL_CITY_HALL, hasRealCoords } from '@/lib/utils/geo';

export default function LeafletMapInner({
  events,
  userLat,
  userLng,
  selectedEventId,
  onSelectEvent,
  className = '',
  center,
  zoom = 13,
  showZoomControl = true,
  focus = null,
}: EventMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // 지도 초기화
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const initialLat = center?.lat ?? userLat ?? SEOUL_CITY_HALL.lat;
    const initialLng = center?.lng ?? userLng ?? SEOUL_CITY_HALL.lng;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: zoom,
      zoomControl: false,
    });

    // OpenStreetMap 타일 레이어
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // 줌 컨트롤 우측 하단
    if (showZoomControl) L.control.zoom({ position: 'bottomright' }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // 마커 업데이트
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    // 1. 내 위치 마커 (userLat, userLng 제공 시)
    if (userLat && userLng) {
      const userIcon = L.divIcon({
        className: 'custom-user-marker',
        html: `
          <div style="position:relative; width:24px; height:24px; display:flex; align-items:center; justify-content:center;">
            <div style="position:absolute; width:24px; height:24px; border-radius:50%; background:#4f46e5; opacity:0.25; animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
            <div style="width:14px; height:14px; border-radius:50%; background:#4f46e5; border:2.5px solid #ffffff; box-shadow:0 2px 4px rgba(0,0,0,0.2);"></div>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      L.marker([userLat, userLng], { icon: userIcon, zIndexOffset: 1000 })
        .bindTooltip('내 위치', { permanent: false, direction: 'top' })
        .addTo(layer);
    }

    // 2. 행사 마커들 (유효한 위경도 행사만)
    // 좌표가 없어 시청 좌표로 채워진 행사는 시청에 겹쳐 찍히지 않도록 제외
    const validEvents = events.filter(
      (e) => typeof e.lat === 'number' && typeof e.lng === 'number' && hasRealCoords(e)
    );

    validEvents.forEach((ev) => {
      const isSelected = ev.id === selectedEventId;
      const bgColor = isSelected ? '#1a1c20' : '#ffffff';
      const fgColor = isSelected ? '#ffffff' : '#1a1c20';
      const scale = isSelected ? 'scale(1.15)' : 'scale(1)';

      const markerHtml = `
        <div style="transform: ${scale}; transition: transform 0.2s; cursor: pointer; display: flex; flex-direction: column; align-items: center;">
          <div style="
            background: ${bgColor};
            color: ${fgColor};
            font-size: 12px;
            font-weight: 700;
            padding: 5px 10px;
            border-radius: 999px;
            box-shadow: 0 2px 8px rgba(17,24,39,0.22);
            white-space: nowrap;
            max-width: 120px;
            overflow: hidden;
            text-overflow: ellipsis;
          ">
            ${ev.category}
          </div>
          <div style="
            width: 0;
            height: 0;
            border-left: 5px solid transparent;
            border-right: 5px solid transparent;
            border-top: 6px solid ${bgColor};
            margin-top: -1px;
          "></div>
        </div>
      `;

      const eventIcon = L.divIcon({
        className: 'custom-event-marker',
        html: markerHtml,
        iconSize: [60, 30],
        iconAnchor: [30, 30],
      });

      const marker = L.marker([ev.lat, ev.lng], { icon: eventIcon, zIndexOffset: isSelected ? 500 : 100 });

      marker.on('click', () => {
        onSelectEvent?.(ev);
      });

      marker.addTo(layer);
    });

    // 선택된 이벤트가 있으면 지도를 해당 위치로 부드럽게 이동
    if (selectedEventId) {
      const found = validEvents.find((e) => e.id === selectedEventId);
      if (found) {
        map.setView([found.lat, found.lng], 15, { animate: true });
      }
    }
  }, [events, userLat, userLng, selectedEventId, onSelectEvent]);

  // 외부에서 요청한 위치로 이동 (내 위치 버튼 등)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !focus) return;
    map.setView([focus.lat, focus.lng], focus.zoom ?? 15, { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key]);

  return (
    <div
      ref={mapContainerRef}
      className={`w-full h-full min-h-[300px] z-0 ${className}`}
      style={{ isolation: 'isolate' }}
    />
  );
}
