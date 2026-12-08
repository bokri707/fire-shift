// 홈 화면 위젯(안드로이드)의 모양입니다. 세 가지 크기가 있습니다.
//  - Small(2×2): 오늘 근무와 다음 근무
//  - Duty(4×2): 오늘 근무를 크게, 앞으로 며칠을 작게
//  - Month(4×4): 이번 달 전체
// 위젯은 앱이 꺼져 있어도 그려져야 하므로 폰 안 저장값(AsyncStorage)만 보고 계산합니다. 서버는 부르지 않습니다.
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { WD, daysInMonth, firstWd, fromIdx, idx, iso, parse, wdOf } from '../lib/date';
import { holName } from '../lib/holidays';
import { eff, nextDuty } from '../lib/shift';
import { Theme, kindColors } from '../theme';
import { AppState } from '../types';

export const WIDGET_SMALL = 'Small';
export const WIDGET_NAME = 'Duty';
export const WIDGET_MONTH = 'Month';
export const WIDGET_NAMES = [WIDGET_SMALL, WIDGET_NAME, WIDGET_MONTH];

type Hex = `#${string}`;
const hx = (c: string): Hex => c as Hex;

/** 칸에 들어갈 짧은 이름 (맞교대 → 맞교) */
const short = (l: string): string => (l.length > 2 ? l.slice(0, 2) : l);
/** 크게 보여줄 이름 (주 → 주간, 야 → 야간 ...) */
const BIG: Record<string, string> = { 주: '주간', 야: '야간', 근: '근무', 휴: '휴무', 저: '저녁' };
const big = (l: string): string => BIG[l] || l;

interface Props { state: AppState | null; today: string; t: Theme; width: number; height?: number }

const boxStyle = (t: Theme) => ({
  height: 'match_parent' as const, width: 'match_parent' as const,
  backgroundColor: hx(t.surface), borderRadius: 18, padding: 12,
});

function NotSet({ t }: { t: Theme }): React.JSX.Element {
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...boxStyle(t), justifyContent: 'center', alignItems: 'center' }}>
      <TextWidget text="소방 교대달력" style={{ fontSize: 15, fontWeight: 'bold', color: hx(t.accent) }} />
      <TextWidget text="앱에서 근무 형태를 먼저 설정해 주세요" style={{ fontSize: 12, color: hx(t.ink2), marginTop: 4, textAlign: 'center' }} />
    </FlexWidget>
  );
}

/** 다음 근무까지 남은 날 (오늘 쉬는 날일 때) */
function nextText(state: AppState, today: string): string {
  const nd = nextDuty(state, today);
  if (!nd) return '';
  return nd.days === 1 ? '내일 근무' : nd.days + '일 뒤 근무';
}

function Pill({ t, label, kind, size }: { t: Theme; label: string; kind: Parameters<typeof kindColors>[1]; size: number }): React.JSX.Element {
  const c = kindColors(t, kind);
  return (
    <FlexWidget style={{ backgroundColor: hx(c.fg), borderRadius: 12, paddingHorizontal: Math.round(size * 0.7), paddingVertical: Math.round(size * 0.3) }}>
      <TextWidget text={label} style={{ fontSize: size, fontWeight: 'bold', color: hx(t.surface) }} maxLines={1} />
    </FlexWidget>
  );
}

/** 2×2: 날짜, 오늘 근무, 내일(또는 다음 근무) */
export function SmallWidget({ state, today, t }: Props): React.JSX.Element {
  if (!state || !state.configured) return <NotSet t={t} />;
  const td = eff(state, today);
  const tm = eff(state, fromIdx(idx(today) + 1));
  const [, m, d] = parse(today);
  const foot = '내일 ' + big(tm.label) + (td.works ? '' : (tm.works ? '' : ' · ' + nextText(state, today)));
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...boxStyle(t), flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center' }}>
      <TextWidget text={m + '월 ' + d + '일(' + WD[wdOf(today)] + ')'} style={{ fontSize: 13, color: hx(t.ink2) }} maxLines={1} />
      <Pill t={t} label={big(td.label)} kind={td.kind} size={24} />
      <TextWidget text={td.sub || foot} style={{ fontSize: 11, color: hx(t.ink2), textAlign: 'center' }} maxLines={1} truncate="END" />
    </FlexWidget>
  );
}

/** 4×2: 오늘 근무를 크게, 오늘부터 며칠을 작게 */
export function DutyWidget({ state, today, t, width }: Props): React.JSX.Element {
  if (!state || !state.configured) return <NotSet t={t} />;

  const ti = idx(today);
  const td = eff(state, today);
  const [, m, d] = parse(today);
  const hol = holName(today);
  const nextTxt = td.works ? '' : nextText(state, today);
  const subTxt = [td.sub, hol || ''].filter(Boolean).join(' · ');

  // 폭에 맞춰 3~7일을 보여줍니다. (칸 하나 약 44dp)
  const n = Math.max(3, Math.min(7, Math.floor((width - 24) / 44)));
  const days = Array.from({ length: n }, (_, i) => fromIdx(ti + i));

  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...boxStyle(t), flexDirection: 'column', justifyContent: 'space-between' }}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
          <TextWidget text={'오늘 ' + m + '월 ' + d + '일(' + WD[wdOf(today)] + ')'} style={{ fontSize: 13, color: hx(t.ink2) }} maxLines={1} />
          <TextWidget text={subTxt || nextTxt || ' '} style={{ fontSize: 11, color: hx(t.ink2), marginTop: 2 }} maxLines={1} truncate="END" />
        </FlexWidget>
        <Pill t={t} label={big(td.label)} kind={td.kind} size={20} />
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

/** 4×4: 이번 달 달력. 칸마다 날짜와 근무를 보여주고 오늘은 테두리로 표시합니다. */
export function MonthWidget({ state, today, t, height }: Props): React.JSX.Element {
  if (!state || !state.configured) return <NotSet t={t} />;
  const [y, m] = parse(today);
  const td = eff(state, today);
  const first = firstWd(y, m);
  const dim = daysInMonth(y, m);
  const weeks = Math.ceil((first + dim) / 7);
  // 낮은 위젯에서는 글자를 조금 줄입니다.
  const tight = (height || 300) < 260;
  const numSize = tight ? 10 : 12;
  const chipSize = tight ? 9 : 11;

  const rows: (string | null)[][] = [];
  for (let w = 0; w < weeks; w++) {
    const row: (string | null)[] = [];
    for (let c = 0; c < 7; c++) {
      const day = w * 7 + c - first + 1;
      row.push(day >= 1 && day <= dim ? iso(y, m, day) : null);
    }
    rows.push(row);
  }

  return (
    <FlexWidget clickAction="OPEN_APP" style={{ ...boxStyle(t), flexDirection: 'column', padding: 10 }}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget text={y + '년 ' + m + '월'} style={{ fontSize: 15, fontWeight: 'bold', color: hx(t.accent) }} maxLines={1} />
        </FlexWidget>
        <TextWidget text={'오늘 '} style={{ fontSize: 12, color: hx(t.ink2) }} />
        <Pill t={t} label={big(td.label)} kind={td.kind} size={12} />
      </FlexWidget>

      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', marginBottom: 2 }}>
        {WD.map((w, i) => (
          <FlexWidget key={w} style={{ flex: 1, alignItems: 'center' }}>
            <TextWidget text={w} style={{ fontSize: 10, color: hx(i === 0 ? t.sun : i === 6 ? t.sat : t.ink2) }} />
          </FlexWidget>
        ))}
      </FlexWidget>

      {rows.map((row, ri) => (
        <FlexWidget key={'w' + ri} style={{ width: 'match_parent', flex: 1, flexDirection: 'row' }}>
          {row.map((s, ci) => {
            if (!s) return <FlexWidget key={'e' + ri + ci} style={{ flex: 1 }} />;
            const e = eff(state, s);
            const c = kindColors(t, e.kind);
            const isToday = s === today;
            const red = ci === 0 || !!holName(s);
            const dayColor = red ? t.sun : ci === 6 ? t.sat : t.ink;
            return (
              <FlexWidget
                key={s}
                style={{
                  flex: 1, height: 'match_parent', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 8, margin: 1,
                  ...(isToday ? { borderWidth: 2, borderColor: hx(t.accent) } : {}),
                }}
              >
                <TextWidget text={String(parse(s)[2])} style={{ fontSize: numSize, color: hx(dayColor), fontWeight: isToday ? 'bold' : 'normal' }} />
                <FlexWidget style={{ backgroundColor: hx(c.bg), borderRadius: 6, paddingHorizontal: 3, paddingVertical: 1, marginTop: 1 }}>
                  <TextWidget text={short(e.label)} style={{ fontSize: chipSize, fontWeight: 'bold', color: hx(c.fg) }} maxLines={1} />
                </FlexWidget>
              </FlexWidget>
            );
          })}
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}
