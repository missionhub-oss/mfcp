// SPDX-FileCopyrightText: Copyright (c) 2026 MissionHub Open Source Community
// SPDX-License-Identifier: Apache-2.0

// Type declarations for the 3D perspective-room MissionHub-chan pet runtime in missionhub-room-pet.mjs.

import type {PetFrameName, PetVariantName, PetVariantPreset} from './missionhub-pet';

export interface MissionHubRoomPetOptions {
  variant?: PetVariantName;
  atlasUrl?: string;
  accentColor?: string;
  size?: number;
  mobileSize?: number;
  mobileBreakpoint?: number;
  perspective?: number;
  backZ?: number;
  originYRatio?: number;
  initialDepth?: number;
  initialPose?: 'kneel' | 'idle';
  zIndex?: number;
  contained?: boolean;
  ariaLabel?: string | null;
}

export interface MissionHubRoomPetSnapshot {
  state: string;
  pose: PetFrameName;
  floorDepth: number;
}

export interface MissionHubRoomPetController {
  readonly element: HTMLDivElement;
  setVariant(name: PetVariantName, overrides?: {atlasUrl?: string; accentColor?: string}): void;
  setAriaLabel(label?: string | null): void;
  getState(): MissionHubRoomPetSnapshot;
  destroy(): void;
}

export declare const PET_FRAMES: Readonly<Record<PetFrameName, number>>;
export declare const PET_VARIANTS: Record<PetVariantName, PetVariantPreset>;

export declare function createMissionHubRoomPet(
  container: HTMLElement,
  options?: MissionHubRoomPetOptions,
): MissionHubRoomPetController;
