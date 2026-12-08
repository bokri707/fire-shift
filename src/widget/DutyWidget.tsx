// 홈 화면 위젯(안드로이드)의 모양입니다. 오늘 근무를 크게, 앞으로 며칠을 작게 보여줍니다.
// 위젯은 앱이 꺼져 있어도 그려져야 하므로 폰 안 저장값(AsyncStorage)만 보고 계산합니다. 서버는 부르지 않습니다.
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { WD, fromIdx, idx, parse, wdOf } from '../lib/date';
import { holName } from '../lib/holidays';
import { eff, nextDuty } from '../lib/shift';
import { Theme, kindColors } from '../theme';
import { AppState } from '../types';

export const WIDGET_NAME = 'Duty';

type Hex = `#${string}`;
const hx = (c: string): Hex => c as Hex;

/** 칸에 들어갈 짧은 이름 (맞교대 → 맞교) */
const short = (l: string): string => (l.length > 2 ? l.slice(0, 2) : l);
/** 크게 보여줄 이름 (주 → 주간, 야 → 야간 ...) */
const BIG: Record<string, string> = { 주: '주간', 야: '야간', 근: '근무', 휴: '휴무', 저: '저녁' };
const big = (l: string): string => BIG[l] || l;

interface Props { state: AppState | null; today: string; t: Theme; width: number }

export function DutyWidget({ state, today, t, width }: Props): React.JSX.Element {
  const box = {
    height: 'match_parent' as const, width: 'match_parent' as const,
    backgroundColor: hx(t.surface), borderRadius: 18, padding: 12,
  };

  if (!state || !state.configured) {
    return (
      <FlexWidget clickAction="OPEN_APP" style={{ ...box, justifyContent: 'center', alignItems: 'center' }}>
        <TextWidget text="소방 교대달력" style={{ fontSize: 15, fontWeight: 'bold', color: hx(t.accent) }} />
        <TextWidget text="앱에서 근무 형태를 먼저 설정해 주세요" style={{ fontSize: 12, color: hx(t.ink2), marginTop: 4 }} />
      </FlexWidget>
    );
  }

  const ti = idx(today);
  const td = eff(state, today);
  const tc = kindColors(t, td.kind);
  const [, m, d] = parse(today);
  const hol = holName(today);
  const nd = td.works ? null : nextDuty(state, today);
  const nextTxt = nd ? (nd.days === 1 ? '내일 근무' : nd.days + '일 뒤 근무') : '';
  const subTxt = [td.sub, hol || ''].filter(Boolean).join(' · ');

  // 폭에 맞춰 3~7일을 보여줍니다. (칸 하나 약 44dp)
  const n = Math.max(3, Math.min(7, Math.floor((width - 24) / 44)));
  const days = Array.from({ length: n }, (_, i) => fromIdx(ti + i));

  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...box, flexDirection: 'column', justifyContent: 'space-between' }}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
          <TextWidget text={'오늘 ' + m + '월 ' + d + '일(' + WD[wdOf(today)] + ')'} style={{ fontSize: 13, color: hx(t.ink2) }} maxLines={1} />
          <TextWidget text={subTxt || nextTxt || ' '} style={{ fontSize: 11, color: hx(t.ink2), marginTop: 2 }} maxLines={1} truncate="END" />
        </FlexWidget>
        <FlexWidget style={{ backgroundColor: hx(tc.fg), borderRadius: 12, paddingHorizontal: 14, paddingVertical: 6 }}>
          <TextWidget text={big(td.label)} style={{ fontSize: 20, fontWeight: 'bold', color: hx(td.kind === 'duty' ? t.onDuty : t.surface) }} maxLines={1} />
        </FlexWidget>
      </FlexWidget>

      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', marginTop: 8 }}>
        {days.map((s, i) => {
          const e = eff(state, s);
          const c = kindColors(t, e.kind);
          const w = wdOf(s);
          const red = w === 0 || !!holName(s);
          const dayColor = red ? t.sun : w === 6 ? t.sat : t.ink;
          return (
            <FlexWidget key={s} style={{ flex: 1, flexDirection: 'column', alignItems: 'center' }}>
              <TextWidget text={i === 0 ? '오늘' : WD[w]} style={{ fontSize: 10, color: hx(i === 0 ? t.accent : dayColor) }} />
              <TextWidget text={String(parse(s)[2])} style={{ fontSize: 12, color: hx(dayColor), fontWeight: i === 0 ? 'bold' : 'normal' }} />
              <FlexWidget style={{ backgroundColor: hx(c.bg), borderRadius: 8, paddingHorizontal: 5, paddingVertical: 2, marginTop: 2 }}>
                <TextWidget text={short(e.label)} style={{ fontSize: 11, fontWeight: 'bold', color: hx(c.fg) }} maxLines={1} />
              </FlexWidget>
            </FlexWidget>
          );
        })}
      </FlexWidget>
    </FlexWidget>
  );
}
