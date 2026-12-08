// Registry of Fix Kit templates, one file per tool. A new tool adds its file and one line here.
import type { FixTemplate } from '../types';
import { leadLeakTemplates } from './lead-leak-checker';

const registry: Record<string, FixTemplate[]> = {
  'lead-leak-checker': leadLeakTemplates,
};

export function getTemplate(toolSlug: string, checkId: string): FixTemplate | undefined {
  return registry[toolSlug]?.find((t) => t.id === checkId);
}

export function templatesFor(toolSlug: string): FixTemplate[] {
  return registry[toolSlug] ?? [];
}
