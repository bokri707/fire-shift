// 안드로이드가 위젯을 그려 달라고 할 때(추가·30분마다·크기 변경) 실행되는 백그라운드 작업입니다.
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { loadState, renderWidgetFor } from './render';

export function registerWidget(): void {
  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, renderWidget }) => {
    if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
    renderWidget(renderWidgetFor(widgetInfo.widgetName, await loadState(), widgetInfo.width, widgetInfo.height));
  });
}
