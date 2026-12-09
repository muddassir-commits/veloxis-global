// Registry of Fix Kit templates, one file per tool. A new tool adds its file and one line here.
import type { FixTemplate } from '../types';
import { leadLeakTemplates } from './lead-leak-checker';
import { leadPlanTemplates } from './lead-generation-plan';
import { fakeLeadTemplates } from './fake-lead-checker';
import { utmTemplates } from './utm-builder';

const registry: Record<string, FixTemplate[]> = {
  'lead-leak-checker': leadLeakTemplates,
  'lead-generation-plan': leadPlanTemplates,
  'fake-lead-checker': fakeLeadTemplates,
  'utm-builder': utmTemplates,
};

export function getTemplate(toolSlug: string, checkId: string): FixTemplate | undefined {
  return registry[toolSlug]?.find((t) => t.id === checkId);
}

export function templatesFor(toolSlug: string): FixTemplate[] {
  return registry[toolSlug] ?? [];
}
