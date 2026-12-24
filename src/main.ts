import Phaser from 'phaser';
import { PALETTE } from './config';
import { BootScene } from './scenes/BootScene';
import { BaseScene } from './scenes/BaseScene';
import { BattleScene } from './scenes/BattleScene';
import { EnemyBaseScene } from './scenes/EnemyBaseScene';
import { UIScene } from './scenes/UIScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: PALETTE.VOID_BLACK,
  pixelArt: false,
  antialias: true,
  roundPixels: false,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, BaseScene, BattleScene, EnemyBaseScene, UIScene],
};

export const game = new Phaser.Game(config);

// T13 PWA Service Worker 註冊（僅於生產環境或支援 SW 嘅瀏覽器啟用）
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => {
      // 忽略本機離線或非 HTTPS 環境錯誤
    });
  });
}
