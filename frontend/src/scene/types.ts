export interface CityPlanSpot {
  id: string;
  name: string;
  left: string;
  top: string;
  size: string;
}

export interface CityPlan {
  src: string;
  spots: CityPlanSpot[];
}

export interface CitySceneElement extends HTMLElement {
  ready?: boolean;
  plan?: CityPlan;
  goTo(id: string): void;
  setYear(year: number, snap?: boolean): void;
  setNight(on: boolean): void;
  setInstant(on: boolean): void;
  resetView(): void;
  setCockpit(on: boolean): void;
  setTalking(on: boolean): void;
  introView(): void;
  introEnd(): void;
  avatarScreen(): { x: number; y: number; visible: boolean };
  skipDrive(): void;
  buildingsOf(district: string): string[];
  focusBuilding(name: string): boolean;
  closeUp(): void;
}

export interface CityDriveDetail {
  on: boolean;
  to?: string;
  name?: string;
}

export interface CityStatusDetail {
  text: string;
  arrived?: string;
}

export interface CitySelectDetail {
  district: string;
}
