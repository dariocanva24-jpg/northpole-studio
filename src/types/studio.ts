export type Lang = 'es' | 'en';

export type EntityId = 'santa' | 'reyes';

export type ModuleId = 'certificate' | 'radar' | 'proof' | 'vault';

export type AccessMode = 'locked' | 'demo' | 'unlocked';

export interface ChildProfile {
  id: string;
  name: string;
  age: string;
  city: string;
  cityLat?: number;
  cityLon?: number;
  achievement: string;
  gift: string;
  advice?: string;
  entity: EntityId;
}

export interface VerificationPayload {
  name: string;
  entity: EntityId;
  city: string;
  achievement: string;
  lang: Lang;
  code: string;
}
