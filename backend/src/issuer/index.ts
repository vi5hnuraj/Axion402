import type { Config } from '../config';
import type { Db } from '../db';
import { LithicIssuer } from './lithic';
import { TestIssuer } from './test-issuer';
import type { Issuer } from './types';

export function createIssuer(cfg: Config, db: Db): Issuer {
  switch (cfg.ISSUER) {
    case 'test':
      return new TestIssuer(db);
    case 'lithic':
      return new LithicIssuer({ apiKey: cfg.LITHIC_API_KEY!, baseUrl: cfg.LITHIC_BASE_URL });
  }
}

export type { Issuer } from './types';
