import type { Core } from '@strapi/strapi';
import { grantPublicRead, seedCity } from './seed';

export default {
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicRead(strapi);
    if (process.env.SEED_DISABLED !== 'true') await seedCity(strapi);
  },
};
