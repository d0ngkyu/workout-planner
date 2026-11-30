// 안드로이드 앱(Capacitor)일 때만 쓰는 기능. 웹에서는 아무것도 하지 않는다.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';
import { buildSchedule } from './schedule.js';

export const isNative = Capacitor.isNativePlatform();

export async function notifyStatus() {
  if (!isNative) return 'web';
  const p = await LocalNotifications.checkPermissions();
  if (p.display !== 'granted') return p.display === 'denied' ? 'denied' : 'prompt';
  try { const ex = await LocalNotifications.checkExactNotificationSetting(); if (ex.exact_alarm !== 'granted') return 'inexact'; } catch { /* 구형 안드로이드 */ }
  return 'granted';
}

export async function enableNotifications() {
  const p = await LocalNotifications.requestPermissions();
  if (p.display !== 'granted') return 'denied';
  try {
    const ex = await LocalNotifications.checkExactNotificationSetting();
    if (ex.exact_alarm !== 'granted') await LocalNotifications.changeExactNotificationSetting(); // 정확한 시간 알림 설정 화면
  } catch { /* 구형 안드로이드 */ }
  return notifyStatus();
}

// 앞으로 14일 알림을 전부 다시 예약 (앱 열 때, 운동 완료·건너뛰기·설정 변경 때)
export async function reschedule(state) {
  if (!isNative) return 0;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    if (!state.settings.notify) return 0;
    const list = buildSchedule(state).map((n) => ({
      id: n.id, title: n.title, body: n.body,
      schedule: { at: n.at, allowWhileIdle: true },
      smallIcon: 'ic_stat_workout', iconColor: '#ff7a3d', channelId: 'workout',
    }));
    if (list.length) await LocalNotifications.schedule({ notifications: list });
    return list.length;
  } catch { return -1; }
}

export async function setupNative(onResume) {
  if (!isNative) return;
  try {
    await LocalNotifications.createChannel({ id: 'workout', name: '운동 알림', description: '운동 시간·재알림', importance: 5, visibility: 1, vibration: true });
  } catch { /* 이미 있음 */ }
  App.addListener('resume', onResume);
  LocalNotifications.addListener('localNotificationActionPerformed', onResume);
}

export async function testNotification() {
  if (!isNative) return;
  await LocalNotifications.schedule({ notifications: [{ id: 1, title: '알림 테스트 💪', body: '이렇게 알려드릴게요.', schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true }, smallIcon: 'ic_stat_workout', iconColor: '#ff7a3d', channelId: 'workout' }] });
}

// 바탕화면 '키우기' 위젯에 상태 보내기 (안드로이드 앱 전용)
const GrowWidget = registerPlugin('GrowWidget');
export async function updateWidget(snapshot) {
  if (!isNative) return;
  try { await GrowWidget.update({ data: JSON.stringify(snapshot) }); } catch { /* 위젯 미지원 */ }
}
