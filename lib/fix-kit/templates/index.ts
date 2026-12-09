// Registry of Fix Kit templates, one file per tool. A new tool adds its file and one line here.
import type { FixTemplate } from '../types';
import { leadLeakTemplates } from './lead-leak-checker';
import { leadPlanTemplates } from './lead-generation-plan';
import { fakeLeadTemplates } from './fake-lead-checker';
import { utmTemplates } from './utm-builder';
import { gbpScoreTemplates } from './gbp-checklist';
import { reviewLinkTemplates } from './google-review-link';
import { reviewReplyTemplates } from './review-reply-writer';
import { gbpPostTemplates } from './gbp-post-writer';
import { gbpDescriptionTemplates } from './gbp-description-writer';
import { whatsappLinkTemplates } from './whatsapp-link-qr';

const registry: Record<string, FixTemplate[]> = {
  'lead-leak-checker': leadLeakTemplates,
  'lead-generation-plan': leadPlanTemplates,
  'fake-lead-checker': fakeLeadTemplates,
  'utm-builder': utmTemplates,
  'gbp-checklist': gbpScoreTemplates,
  'google-review-link': reviewLinkTemplates,
  'review-reply-writer': reviewReplyTemplates,
  'gbp-post-writer': gbpPostTemplates,
  'gbp-description-writer': gbpDescriptionTemplates,
  'whatsapp-link-qr': whatsappLinkTemplates,
};

export function getTemplate(toolSlug: string, checkId: string): FixTemplate | undefined {
  return registry[toolSlug]?.find((t) => t.id === checkId);
}

export function templatesFor(toolSlug: string): FixTemplate[] {
  return registry[toolSlug] ?? [];
}
