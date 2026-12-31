import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { job, profile, project, work } from './content/schema';

const source = (folder: string, pattern = '*.yaml') =>
  glob({ base: `./src/content${folder}`, pattern });

export const collections = {
  projects: defineCollection({ loader: source('/projects'), schema: project }),
  career: defineCollection({ loader: source('/career'), schema: job }),
  profile: defineCollection({ loader: source('', 'profile.yaml'), schema: profile }),
  work: defineCollection({ loader: source('', 'work.yaml'), schema: work }),
};
