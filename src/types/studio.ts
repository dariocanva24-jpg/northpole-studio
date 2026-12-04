export type Lang = 'es' | 'en';

export type EntityId = 'santa' | 'reyes';

export type ModuleId = 'certificate' | 'radar' | 'proof' | 'vault';

export type AccessMode = 'locked' | 'demo' | 'unlocked';

export type AccessTier = 'uno' | 'familiar' | 'casa';

export type VerifyReason =
  | 'ok'
  | 'missing'
  | 'invalid'
  | 'refunded'
  | 'retry'
  | 'not_configured';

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
  id: string;
  firstName: string;
  entity: EntityId;
  lang: Lang;
  status: 'valid' | 'retired' | 'demo';
}
