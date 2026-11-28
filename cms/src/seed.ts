import fs from 'node:fs';
import path from 'node:path';
import type { Core } from '@strapi/strapi';

interface SeedData {
  profile: Record<string, unknown> & { cvFile?: string };
  districts: (Record<string, unknown> & { slug: string; items: { label: string; meta: string }[] })[];
  tours: { slug: string; name: string; order: number; stops: string[] }[];
  milestones: { year: number; text: string }[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const PUBLIC_READ: Record<string, string[]> = {
  'api::district.district': ['find', 'findOne'],
  'api::tour.tour': ['find', 'findOne'],
  'api::milestone.milestone': ['find', 'findOne'],
  'api::profile.profile': ['find'],
};

/** Lets the Public role read the city content so the frontend needs no token. Idempotent. */
export async function grantPublicRead(strapi: Core.Strapi) {
  const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  if (!role) return;
  for (const [uid, actions] of Object.entries(PUBLIC_READ)) {
    for (const a of actions) {
      const action = `${uid}.${a}`;
      const exists = await strapi.db.query('plugin::users-permissions.permission').findOne({ where: { action, role: role.id } });
      if (!exists) await strapi.db.query('plugin::users-permissions.permission').create({ data: { action, role: role.id } });
    }
  }
}

async function uploadCv(strapi: Core.Strapi, fileName: string) {
  const filepath = path.join(DATA_DIR, fileName);
  if (!fs.existsSync(filepath)) return null;
  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name: fileName } });
  if (existing) return existing;
  const [file] = await strapi.plugin('upload').service('upload').upload({
    data: { fileInfo: { name: fileName, alternativeText: 'Taleh Muzaffarov CV' } },
    files: { filepath, originalFilename: fileName, mimetype: 'application/pdf', size: fs.statSync(filepath).size },
  });
  return file;
}

/**
 * Fills an empty CMS with the CV content from the design (data/seed.json).
 * Runs only when there are no districts yet, so edits made in the admin are never overwritten.
 * Set SEED_FORCE=true to wipe the city content and seed again.
 */
export async function seedCity(strapi: Core.Strapi) {
  const force = process.env.SEED_FORCE === 'true';
  const count = await strapi.documents('api::district.district').count({});
  if (count > 0 && !force) return;

  const seed: SeedData = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'seed.json'), 'utf8'));
  strapi.log.info(`[seed] seeding Taleh City content${force ? ' (forced)' : ''}…`);

  if (force) {
    for (const uid of ['api::tour.tour', 'api::district.district', 'api::milestone.milestone'] as const) {
      const docs = await strapi.documents(uid).findMany({ limit: 1000 });
      for (const d of docs) await strapi.documents(uid).delete({ documentId: d.documentId });
    }
  }

  const ids: Record<string, string> = {};
  for (const d of seed.districts) {
    const doc = await strapi.documents('api::district.district').create({ data: d as never });
    ids[d.slug] = doc.documentId;
  }

  for (const t of seed.tours) {
    await strapi.documents('api::tour.tour').create({
      data: {
        slug: t.slug,
        name: t.name,
        order: t.order,
        stops: t.stops.filter(s => ids[s]).map(s => ({ district: ids[s] })),
      } as never,
    });
  }

  for (const m of seed.milestones) await strapi.documents('api::milestone.milestone').create({ data: m as never });

  const { cvFile, ...profile } = seed.profile;
  const cv = cvFile ? await uploadCv(strapi, cvFile) : null;
  const existingProfile = await strapi.documents('api::profile.profile').findFirst({});
  const data = { ...profile, ...(cv ? { cv: cv.id } : {}) } as never;
  if (existingProfile) await strapi.documents('api::profile.profile').update({ documentId: existingProfile.documentId, data });
  else await strapi.documents('api::profile.profile').create({ data });

  strapi.log.info(`[seed] done: ${seed.districts.length} districts, ${seed.tours.length} tours, ${seed.milestones.length} milestones`);
}
