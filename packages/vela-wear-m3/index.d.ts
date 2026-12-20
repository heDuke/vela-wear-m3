// SPDX-License-Identifier: GPL-3.0-or-later
export type Device = 'round' | 'pro' | 'band10' | 'band9';
export type Animation = 'basic' | 'enhanced';
export interface GenerateOptions {
  input?: string;
  output?: string;
  device?: Device;
  animation?: Animation;
  /** 允许替换未标记的输出目录。不要用于存放手写文件的目录。 */
  replace?: boolean;
}
export interface GenerateResult {
  device: Device;
  animation: Animation;
  output: string;
  images: number;
}
export function generate(options?: GenerateOptions): GenerateResult;
export function componentSource(name: string, bindings?: Record<string, string>): string;
export const components: Record<string, {
  template: string;
  defaults: Record<string, string>;
  styles: string[];
}>;
export const devices: Record<Device, {
  name: string;
  W: number;
  H: number;
  shape: 'circle' | 'rect' | 'pill';
  k: number;
}>;
