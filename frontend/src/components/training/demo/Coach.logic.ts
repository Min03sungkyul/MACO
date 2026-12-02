/* eslint-disable */
// @ts-nocheck
// 자동 변환: docs/design/training-prototype/Coach.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { DCLogic } from './dc';

export const CoachDefaults = {"mood":"happy","tool":"memo"};

export class CoachLogic extends DCLogic {
  renderVals() {
    var mood = this.props.mood || 'happy';
    var t = this.props.tool || 'memo';
    var TOOLS = ['memo', 'pin', 'camera', 'bubble', 'sign', 'megaphone', 'target', 'chart'];
    var tool = {};
    TOOLS.forEach(function (k) { tool[k] = k === t; });
    if (TOOLS.indexOf(t) < 0) tool.memo = true;
    var NAMES = { memo: '주문 메모지', pin: '지도 핀', camera: '카메라', bubble: '말풍선 메모지', sign: '작은 간판', megaphone: '확성기', target: '과녁', chart: '막대그래프' };
    var ALT = {
      happy: '앞치마를 입고 주문 메모지를 든 치즈태비 고양이 코치 마코',
      perk: '정답에 귀를 쫑긋 세운 고양이 코치 마코',
      hint: '메모지를 내밀며 힌트를 주는 고양이 코치 마코',
      stamp: '앞발로 체크 도장을 찍는 고양이 코치 마코',
      peek: '키캡 모서리에 앞발을 걸치고 고개를 내민 치즈태비 고양이 마코',
      cheer: (NAMES[t] || NAMES.memo) + '를 들고 축하하는 고양이 코치 마코'
    };
    var cheer = mood === 'cheer';
    var peek = mood === 'peek';
    return {
      peek: peek, full: !peek,
      cheer: cheer, hint: mood === 'hint', stamp: mood === 'stamp', tool: tool,
      memoHold: mood === 'happy' || mood === 'perk',
      pawsDown: !cheer,
      eyesRound: mood === 'happy' || mood === 'hint' || mood === 'perk',
      eyesHappy: cheer || mood === 'stamp',
      mouthSmile: mood === 'happy' || mood === 'stamp',
      mouthOpen: cheer || mood === 'perk',
      mouthO: mood === 'hint',
      bodyClass: cheer ? 'mc-cheer' : 'mc-idle',
      earsClass: 'mc-ears' + (mood === 'perk' || cheer ? ' mc-ears-perk' : ''),
      alt: ALT[mood] || ALT.happy
    };
  }
}
