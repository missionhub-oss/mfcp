// SPDX-FileCopyrightText: Copyright (c) 2026 MissionHub Open Source Community
// SPDX-License-Identifier: Apache-2.0

// Type declarations for the zero-dependency MissionHub-chan pet runtime in missionhub-pet.mjs.

export type PetFrameName =
  | 'idle'
  | 'idle_blink'
  | 'curious'
  | 'idle_wave'
  | 'happy'
  | 'happy2'
  | 'walk1'
  | 'walk_pass1'
  | 'walk2'
  | 'walk_pass2'
  | 'crouch'
  | 'jump'
  | 'fall'
  | 'swing_windup'
  | 'swing'
  | 'swing_follow'
  | 'dangling'
  | 'dangling2'
  | 'sleep'
  | 'sleep2';

export type PetVariantName = 'classic' | 'endfield';
export type PetTheme = 'light' | 'dark' | 'auto';
export type PetAgentState = 'idle' | 'thinking' | 'working' | 'tool_call' | 'success' | 'error' | 'waiting' | 'sleeping';
export type PetAction = 'jump' | 'strike' | 'wave' | 'happy';
export type PetFxEffect = 'click' | 'strike' | 'spin' | 'pat' | 'wave' | 'combo' | 'wake' | 'land';
export type PetFacing = 'left' | 'right' | -1 | 1;

export type PetFxSymbols = Record<PetFxEffect, string[]>;

export interface PetVariantPreset {
  atlasUrl: string;
  accentColor: string;
  fxPalette: string[];
  fxSymbols: PetFxSymbols;
  zzzColor: string;
  shadowColor: string;
}

export interface PetAppearanceOverrides {
  atlasUrl?: string;
  accentColor?: string;
  fxPalette?: string[];
  fxSymbols?: Partial<PetFxSymbols>;
  zzzColor?: string;
  shadowColor?: string;
  naturalFacing?: PetFacing;
}

export interface MissionHubPetOptions extends PetAppearanceOverrides {
  variant?: PetVariantName;
  theme?: PetTheme;
  size?: number;
  mobileSize?: number;
  floorOffset?: number;
  mobileFloorOffset?: number;
  contained?: boolean;
  zIndex?: number | string;
  ariaLabel?: string | null;
}

export interface MissionHubPetSnapshot {
  agentState: PetAgentState;
  state: string;
  pose: PetFrameName;
}

export interface MissionHubPetController {
  readonly element: HTMLDivElement;
  setAgentState(next: PetAgentState): void;
  trigger(action: PetAction): void;
  setVariant(name: PetVariantName, overrides?: PetAppearanceOverrides): void;
  setTheme(theme?: PetTheme): void;
  setAriaLabel(label?: string | null): void;
  getState(): MissionHubPetSnapshot;
  destroy(): void;
}

export declare const PET_FRAMES: Readonly<Record<PetFrameName, number>>;
export declare const PET_VARIANTS: Record<PetVariantName, PetVariantPreset>;

export declare function createMissionHubPet(container?: HTMLElement, options?: MissionHubPetOptions): MissionHubPetController;
export declare function initMissionHubPetElement(rootEl: HTMLElement, options?: MissionHubPetOptions): MissionHubPetController;
export declare function initMissionHubPetElement(rootEl: HTMLElement | null | undefined, options?: MissionHubPetOptions): MissionHubPetController | undefined;
