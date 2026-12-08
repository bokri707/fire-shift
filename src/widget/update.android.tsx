// 앱에서 근무 정보가 바뀌면 홈 화면 위젯(세 가지 크기 모두)도 바로 다시 그립니다.
import { requestWidgetUpdate } from 'react-native-android-widget';
import { AppState } from '../types';
import { WIDGET_NAMES } from './DutyWidget';
import { renderWidgetFor } from './render';

export function updateWidget(state: AppState): void {
  WIDGET_NAMES.forEach((name) => {
    requestWidgetUpdate({
      widgetName: name,
      renderWidget: (info) => renderWidgetFor(name, state, info.width, info.height),
    }).catch(() => undefined);
  });
}
