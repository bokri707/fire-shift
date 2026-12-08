// 앱에서 근무 정보가 바뀌면 홈 화면 위젯도 바로 다시 그립니다.
import { requestWidgetUpdate } from 'react-native-android-widget';
import { AppState } from '../types';
import { WIDGET_NAME } from './DutyWidget';
import { renderDuty } from './render';

export function updateWidget(state: AppState): void {
  requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: (info) => renderDuty(state, info.width),
  }).catch(() => undefined);
}
