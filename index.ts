import { registerRootComponent } from 'expo';
import App from './App';
import { registerWidget } from './src/widget/task';

registerRootComponent(App);
registerWidget(); // 안드로이드 홈 화면 위젯
