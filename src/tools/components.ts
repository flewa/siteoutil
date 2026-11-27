/**
 * Composant d'interface de chaque outil « live », par id du registre.
 * Chaque composant embarque son propre <script> : Astro ne l'insère que sur la page qui l'affiche
 * (vérifié après chaque build par scripts/check-build.mjs).
 */
import QrCodeTool from './qr-code/QrCodeTool.astro';

export const TOOL_COMPONENTS: Record<string, (props: any) => any> = {
  'qr-code-generator': QrCodeTool,
};
