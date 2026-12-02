/* eslint-disable */
// @ts-nocheck
// 자동 변환: docs/design/training-prototype/Photo.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { DCLogic } from './dc';

export const PhotoDefaults = {"kind":"clean"};

export class PhotoLogic extends DCLogic {
  renderVals() {
    var kind = this.props.kind || 'clean';
    var T = {
      clean: 'translate(-48,-52) scale(1.3)',
      dark: 'translate(-48,-52) scale(1.3)',
      busy: 'translate(196,124) scale(0.42)',
      spot: 'translate(-6,8) scale(0.82)',
      blur: 'translate(-48,-52) scale(1.3)',
      interior: 'translate(-48,-52) scale(1.3)'
    };
    var ALT = {
      clean: '무화과 케이크가 가운데에 크게 보이는 밝은 사진',
      dark: '무화과 케이크가 크게 보이지만 조명이 어두운 사진',
      busy: '케이크가 오른쪽 아래에 작게 있고 선반·컵·영수증이 많이 보이는 사진',
      spot: '케이크 오른쪽 위에 컵과 영수증이 놓인 사진',
      blur: '무화과 케이크가 크게 보이지만 흔들려서 흐린 사진',
      interior: '창가 자리와 테이블, 조명이 보이는 밝은 매장 사진'
    };
    return {
      cakeTransform: T[kind] || T.clean,
      busy: kind === 'busy',
      clutter: kind === 'busy' || kind === 'spot',
      dark: kind === 'dark',
      interior: kind === 'interior',
      filter: kind === 'blur' ? 'url(#macoBlur)' : 'none',
      alt: ALT[kind] || ALT.clean
    };
  }
}
