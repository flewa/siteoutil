import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Textes éditoriaux d'une page d'outil, un fichier par langue :
 * src/content/tools/{locale}/{toolId}.md → id « {locale}/{toolId} ».
 * Le corps Markdown est l'explication affichée sous l'outil.
 */
const tools = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tools' }),
  schema: z.object({
    /** Balise <title> complète. Viser 50–60 caractères. */
    title: z.string().min(20).max(70),
    /** Meta description. Viser 140–160 caractères. */
    description: z.string().min(70).max(170),
    h1: z.string(),
    /** Une ou deux phrases sous le H1, au-dessus de l'outil. Courtes : l'outil doit rester visible sans défiler. */
    intro: z.string().max(200),
    /** Fonctions principales (JSON-LD featureList). */
    features: z.array(z.string()).default([]),
    faq: z
      .array(z.object({ question: z.string(), answer: z.string() }))
      .default([]),
    updated: z.coerce.date(),
  }),
});

export const collections = { tools };
