import { createPhone, finishes, travel } from '../model.js'

export const handset = {
  id: '5300', brand: 'Nokia', model: '5300', series: 'XpressMusic',
  accent: '#df1026', pixels: [240, 320], finishes, createPhone,
  states: [
    { value: 1, label: '打开滑盖' },
    { value: 0, label: '合上滑盖', keypad: false, zoom: 1.178 },
  ],
  views: {
    lcd: { y: 7.79, z: 8.82, width: 51.5, height: 57, open: 0 },
    keypad: { y: -24.85 - travel / 2, z: 1.5, width: 54, height: 54, open: 1 },
    navigation: { y: -27.08, z: 10.4, width: 54, height: 54, open: 0 },
    top: { pitch: 1.494, roll: Math.PI, y: 44, z: 1.74, width: 57, height: 36, open: 0, label: '机顶接口' },
    jack: { pitch: .13, yaw: 1.527, roll: Math.PI / 2, x: -23, y: 32.6, z: 1.56, width: 31, height: 35, open: 0, label: '2.5 mm 耳机孔' },
    adapter: { pitch: .73, yaw: 1.503, roll: Math.PI / 2, x: -27, y: 42.1, z: 2.66, width: 51, height: 39, open: 0, label: '3.5 mm 转接头' },
  },
}
