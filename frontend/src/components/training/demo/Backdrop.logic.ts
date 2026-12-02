/* eslint-disable */
// @ts-nocheck
// 자동 변환: docs/design/training-prototype/Backdrop.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { DCLogic } from './dc';

export const BackdropDefaults = {"sec":1,"lit":false,"sil":"#292c32","sil2":"#30333a"};

export class BackdropLogic extends DCLogic {
  renderVals() {
    var sec = +this.props.sec || 1;
    var lit = this.props.lit === true || this.props.lit === 'true';
    var sil = this.props.sil || '#292c32';
    var sil2 = this.props.sil2 || '#30333a';
    var light = parseInt(sil.slice(1, 3), 16) > 128;
    var glow = light ? '#ffd8a6' : '#7a4a22';
    var p = {}; for (var i = 1; i <= 7; i++) p['s' + i] = i === sec;
    var ARM = { 1: 'M-10-18Q-22-30-26-52', 2: 'M-10-18Q-24-22-30-34', 3: 'M-10-18Q-22-14-30-20', 4: 'M-10-18Q-24-24-34-36', 5: 'M-10-18Q-24-36-28-58', 6: 'M-10-18Q-22-26-30-30', 7: 'M-10-18Q-24-28-36-40' };
    return {
      p: p, sil: sil, sil2: sil2,
      cat: light ? '#d9d2c6' : '#363a41',
      windowFill: lit ? glow : sil2,
      glowOrSil: lit ? glow : sil,
      signLine: lit ? (light ? '#ffb86b' : '#c46a26') : sil2,
      armPath: ARM[sec] || ARM[1]
    };
  }
}
