/* eslint-disable */
// @ts-nocheck
// 자동 변환: docs/design/training-prototype/Alley.dc.html (scripts 없이 한 번 옮김). 시안을 고치면 이 파일도 같이 고친다.
import { DCLogic } from './dc';

export const AlleyDefaults = {"scene":"open","theme":"dark","lit":false,"flash":false};

export class AlleyLogic extends DCLogic {
  renderVals() {
    var scene = this.props.scene || 'open';
    var dark = this.props.theme !== 'light';
    var lit = this.props.lit === true || this.props.lit === 'true';
    var flash = this.props.flash === true || this.props.flash === 'true';
    var C = dark
      ? { wall: '#33363c', line: '#40434b', ground: '#2a2c31', glass: '#444c57', wood: '#7a6248', woodTop: '#8c7356', board: '#25272c', paper: '#e9e4da', ink: '#2b2d33', pot: '#8a5a44', leaf: '#5d8f58' }
      : { wall: '#ebe5dc', line: '#d9d1c5', ground: '#ddd5ca', glass: '#d2dde7', wood: '#b08d66', woodTop: '#c29f76', board: '#3a3c42', paper: '#ffffff', ink: '#2b2d33', pot: '#b9775a', leaf: '#6f9e66' };
    var POSE = {
      open: { m: 'translate(64 88)', arm: 'M71 70Q86 60 100 44' },
      hours: { m: 'translate(46 88)', arm: 'M53 70Q66 58 78 46' },
      photo: { m: 'translate(52 88)', arm: 'M59 70Q72 62 80 50' },
      review: { m: 'translate(52 78)', arm: 'M59 60Q64 58 68 56' },
      intro: { m: 'translate(78 88)', arm: 'M85 70Q96 60 104 52' },
      poster: { m: 'translate(80 88)', arm: 'M87 70Q98 46 106 22' },
      ads: { m: 'translate(52 88)', arm: 'M59 70Q66 60 70 52' },
      numbers: { m: 'translate(56 88)', arm: 'M63 70Q70 62 76 54' }
    };
    var ALT = {
      open: '마코가 가게 문에 OPEN 팻말을 거는 장면', hours: '마코가 영업시간 안내판을 정리하는 장면',
      photo: '마코가 창가에서 메뉴 접시를 들고 촬영 구도를 잡는 장면', review: '마코가 카운터에서 손님 리뷰를 읽고 답글을 쓰는 장면',
      intro: '마코가 입간판에 가게 한 줄 소개를 쓰는 장면', poster: '마코가 쇼윈도에 신메뉴 포스터를 붙이는 장면',
      ads: '마코가 동네 손님에게 줄 전단과 안내 표지를 준비하는 장면', numbers: '마코가 홍보 결과 그래프를 짚어 보는 장면'
    };
    var p = POSE[scene] || POSE.open;
    var s = {}; Object.keys(POSE).forEach(function (k) { s[k] = k === scene; });
    return {
      s: s, c: C, makoT: p.m, arm: p.arm, lit: lit, flashClass: flash ? 'alley-flash' : '',
      signFill: lit ? '#ffcf7a' : (dark ? '#d9d3c7' : '#f5efe4'),
      alt: (ALT[scene] || ALT.open) + (lit ? ', 간판에 불이 켜져 있어요' : '')
    };
  }
}
