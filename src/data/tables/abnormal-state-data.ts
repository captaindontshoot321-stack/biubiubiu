// Auto-generated from data_excel/AbnormalState.xlsx (Sheet: AbnormalState) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.248Z

export interface AbnormalStateRow {
 /** ID */
  id: string;
 /** 名称 */
  name: string;
 /** 硬直持续时间(秒) */
  duration: number;
 /** 受伤倍率(1.0=无加成) */
  damageMultiplier: number;
 /** 是否禁止移动 */
  moveDisabled: boolean;
 /** 是否禁止攻击 */
  attackDisabled: boolean;
 /** 位移模式(none/hover/push) */
  displacementMode: string;
 /** 位移距离(px) */
  displacementDistance: number;
 /** 位移时长(秒) */
  displacementDuration: number;
 /** 姿态模式(none/airborne/hit/prone) */
  poseMode: string;
 /** 美术表现(blink/highlight) */
  visualEffect: string;
 /** 高亮颜色(hex) */
  highlightColor: string;
 /** BOSS触发率衰减(0.5=50%) */
  bossResistRate: number;
 /** BOSS持续时间衰减(0.5=50%) */
  bossResistDuration: number;
}

export const ABNORMAL_STATE_DATA: Record<string, AbnormalStateRow> = {
  "float": {
    "id": "float",
    "name": "浮空",
    "duration": 1,
    "damageMultiplier": 1.2,
    "moveDisabled": true,
    "attackDisabled": true,
    "displacementMode": "hover",
    "displacementDistance": 36,
    "displacementDuration": 1,
    "poseMode": "airborne",
    "visualEffect": "blink",
    "highlightColor": "f6ecff",
    "bossResistRate": 0.5,
    "bossResistDuration": 0.5
  },
  "knockback": {
    "id": "knockback",
    "name": "击退",
    "duration": 0.5,
    "damageMultiplier": 1,
    "moveDisabled": true,
    "attackDisabled": true,
    "displacementMode": "push",
    "displacementDistance": 72,
    "displacementDuration": 0.22,
    "poseMode": "hit",
    "visualEffect": "highlight",
    "highlightColor": "fff1a8",
    "bossResistRate": 0.5,
    "bossResistDuration": 0.5
  },
  "knockdown": {
    "id": "knockdown",
    "name": "倒地",
    "duration": 1.2,
    "damageMultiplier": 1.1,
    "moveDisabled": true,
    "attackDisabled": true,
    "displacementMode": "none",
    "displacementDistance": 0,
    "displacementDuration": 0,
    "poseMode": "prone",
    "visualEffect": "blink",
    "highlightColor": "d8d8d8",
    "bossResistRate": 0.5,
    "bossResistDuration": 0.5
  }
};
