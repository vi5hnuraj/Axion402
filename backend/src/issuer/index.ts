import type { Config } from '../config';
import type { Db } from '../db';
import { TestIssuer } from './test-issuer';
import type { Issuer } from './types';

export function createIssuer(cfg: Config, db: Db): Issuer {
  switch (cfg.ISSUER) {
    case 'test':
      return new TestIssuer(db);
    default:
      throw new Error(`Issuer "${cfg.ISSUER}" is not available in this build`);
  }
}

export type { Issuer } from './types';
