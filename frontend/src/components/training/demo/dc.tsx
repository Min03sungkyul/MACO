'use client';

import { useEffect, useReducer, useState, type CSSProperties } from 'react';

/**
 * 시안(.dc.html)의 화면 로직을 React에서 그대로 돌리기 위한 작은 어댑터 (담당: 주승준).
 * 시안의 `class Component extends DCLogic` 코드를 고치지 않고 쓰려고 같은 모양(props·state·setState·생명주기)을 맞춘다.
 */
export class DCLogic<P = Record<string, unknown>, S = Record<string, unknown>> {
  props: P;
  state: S | null = null;
  /** React 다시 그리기 */
  _update?: () => void;

  constructor(props: P) {
    this.props = props;
  }

  setState(patch: Partial<S> | ((s: S | null) => Partial<S>)) {
    const next = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = Object.assign({}, this.state, next) as S;
    this._update?.();
  }

  componentDidMount?(): void;
  componentDidUpdate?(): void;

  private _mounted = false;

  /** 그릴 때마다 최신 props와 다시 그리기 함수를 넣는다 (로직 인스턴스는 React 상태 밖의 가변 객체) */
  _bind(props: P, update: () => void) {
    this.props = props;
    this._update = update;
  }

  /** 첫 그리기 뒤에는 componentDidMount, 그 뒤 다시 그릴 때마다 componentDidUpdate (시안 런타임과 같은 순서) */
  _afterRender() {
    if (!this._mounted) {
      this._mounted = true;
      this.componentDidMount?.();
      return;
    }
    this.componentDidUpdate?.();
  }
}

type LogicClass<T> = new (props: Record<string, unknown>) => T;

/** 로직 인스턴스를 한 번 만들고, setState 때마다 다시 그리며, 그린 뒤에는 componentDidUpdate를 부른다 */
export function useDc<T extends DCLogic>(Cls: LogicClass<T>, props: Record<string, unknown>, defaults: Record<string, unknown>): T {
  const [, force] = useReducer((x: number) => x + 1, 0);
  // 시안과 같이 정해 둔 기본값 위에 받은 값을 덮는다 (undefined는 기본값 유지)
  const merged: Record<string, unknown> = { ...defaults };
  for (const [k, v] of Object.entries(props)) if (v !== undefined) merged[k] = v;
  const [inst] = useState(() => new Cls(merged));
  inst._bind(merged, force);
  useEffect(() => inst._afterRender());
  return inst;
}

const cache = new Map<string, CSSProperties>();

/** 시안의 "a: b; c: d" 스타일 문자열을 React style 객체로 바꾼다 (괄호 안의 ;는 나누지 않음) */
export function css(text: unknown): CSSProperties | undefined {
  if (typeof text !== 'string' || !text.trim()) return undefined;
  const hit = cache.get(text);
  if (hit) return hit;
  const out: Record<string, string> = {};
  let depth = 0, start = 0;
  const parts: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ';' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  for (const part of parts) {
    const i = part.indexOf(':');
    if (i < 0) continue;
    const prop = part.slice(0, i).trim();
    const val = part.slice(i + 1).trim();
    if (!prop || !val) continue;
    const key = prop.startsWith('--') ? prop : prop.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    out[key] = val;
  }
  const style = out as CSSProperties;
  if (cache.size > 2000) cache.clear();
  cache.set(text, style);
  return style;
}
