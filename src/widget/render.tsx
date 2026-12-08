// 위젯에 그릴 내용을 만듭니다. 앱 안(저장할 때)과 위젯 백그라운드 작업이 같이 씁니다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import type { WidgetRepresentation } from 'react-native-android-widget';
import { todayISO } from '../lib/date';
import { THREE } from '../lib/shift';
import { darkTheme, lightTheme } from '../theme';
import { AppState } from '../types';
import { DutyWidget, MonthWidget, SmallWidget, WIDGET_MONTH, WIDGET_SMALL } from './DutyWidget';

const KEY = 'fire-shift-rn-v1'; // store.tsx와 같은 키

export async function loadState(): Promise<AppState | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as AppState;
    if (!p || !p.anchor || !p.ex || !p.team) return null;
    return { ...p, pattern: p.pattern || THREE, manual: p.manual || {} };
  } catch (e) {
    return null;
  }
}

/** 밝은 화면·어두운 화면 두 가지를 함께 넘기면 폰 설정에 맞는 쪽이 보입니다. */
export function renderWidgetFor(name: string, state: AppState | null, width: number, height: number): WidgetRepresentation {
  const today = todayISO();
  const W = name === WIDGET_SMALL ? SmallWidget : name === WIDGET_MONTH ? MonthWidget : DutyWidget;
  return {
    light: <W state={state} today={today} t={lightTheme} width={width} height={height} />,
    dark: <W state={state} today={today} t={darkTheme} width={width} height={height} />,
  };
}
