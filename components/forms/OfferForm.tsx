'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { CheckCircle } from 'lucide-react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { events, metaFormFields, newEventId } from '../../lib/analytics';
import { siteData } from '../../data/site';
import { budgetOptions } from '../../data/offer';

// Short form for the /offer page: name, website, WhatsApp, budget. Posts to the same /api/contact
// route as ContactForm (same spam checks, CRM lead, email and Meta CAPI); website and budget go
// into the message field so the API does not change.
const offerSchema = z.object({
  name: z.string().min(2, { message: 'Please enter your name.' }),
  website: z.string().min(3, { message: 'Please enter your website or store link.' }),
  phone: z.string().regex(/^[6-9]\d{9}$/, { message: 'Please enter a valid 10-digit WhatsApp number.' }),
  budget: z.string().min(1, { message: 'Please pick your monthly ad spend.' }),
  _honey: z.string().optional(),
  company_website: z.string().optional(),
});

type OfferFormData = z.infer<typeof offerSchema>;

function markFirstFocus(e: React.FocusEvent<HTMLFormElement>) {
  if (!e.currentTarget.dataset.start) {
    e.currentTarget.dataset.start = String(Date.now());
    events.formStart('OfferForm', window.location.pathname);
  }
}

function msSinceFirstFocus(event?: React.BaseSyntheticEvent) {
  const form = event?.target as HTMLFormElement | undefined;
  const start = Number(form?.dataset?.start || 0);
  return start ? Date.now() - start : 0;
}

export const OfferForm: React.FC = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<boolean | null>(null);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OfferFormData>({
    resolver: zodResolver(offerSchema),
    defaultValues: { name: '', website: '', phone: '', budget: '', _honey: '', company_website: '' },
  });

  const onSubmit = async (data: OfferFormData, event?: React.BaseSyntheticEvent) => {
    setIsSubmitting(true);
    setSubmitSuccess(null);
    setLimitMessage(null);
    const eventId = newEventId();
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          phone: data.phone,
          service: '30-day ads + tracking fix (offer page)',
          message: `Website: ${data.website}\nMonthly ad spend: ${data.budget}`,
          _honey: data._honey,
          company_website: data.company_website,
          _elapsed: msSinceFirstFocus(event),
          ...metaFormFields(eventId),
        }),
      });

      if (response.ok) {
        const result = await response.json().catch(() => null);
        if (result?.lead === true) events.leadSubmit('OfferForm', window.location.pathname, eventId);
        setSubmitSuccess(true);
        reset();
      } else {
        if (response.status === 429) {
          const body = await response.json().catch(() => null);
          setLimitMessage(body?.error || "You've reached today's limit for this form. Please try again tomorrow.");
        }
        setSubmitSuccess(false);
      }
    } catch {
      setSubmitSuccess(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitSuccess === true) {
    return (
      <div className="bg-teal-50 border border-teal-200 rounded-2xl p-8 text-center flex flex-col items-center font-sans">
        <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center mb-4">
          <CheckCircle className="w-6 h-6 text-teal-600" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 mb-2">Got it. Your audit is on its way.</h3>
        <p className="text-slate-600 text-sm sm:text-base max-w-sm">
          We will review your ads, tracking and pages and message you on WhatsApp to fix a time for a short call.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onFocusCapture={markFirstFocus}
      className="flex flex-col gap-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-100 shadow-xl relative font-sans text-left"
    >
      <div className="absolute -left-[10000px] top-auto w-px h-px overflow-hidden" aria-hidden="true">
        <label htmlFor="offer_company_website">Company website</label>
        <input id="offer_company_website" type="text" tabIndex={-1} autoComplete="off" {...register('company_website')} />
        <input id="offer-honeypot" type="text" tabIndex={-1} autoComplete="off" placeholder="Leave this empty" {...register('_honey')} />
      </div>

      <Input id="offer-name" label="Your name*" placeholder="e.g., Rahul Sharma" autoComplete="name" error={errors.name?.message} disabled={isSubmitting} {...register('name')} />
      <Input id="offer-website" label="Website or store link*" placeholder="e.g., yourbrand.com" autoComplete="url" error={errors.website?.message} disabled={isSubmitting} {...register('website')} />
      <Input id="offer-phone" label="WhatsApp number*" placeholder="e.g., 9876543210" type="tel" autoComplete="tel-national" error={errors.phone?.message} disabled={isSubmitting} {...register('phone')} />

      <div className="w-full flex flex-col gap-1 sm:gap-2">
        <label htmlFor="offer-budget" className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          Monthly ad spend*
        </label>
        <select
          id="offer-budget"
          disabled={isSubmitting}
          className="bg-slate-50 border border-outline-variant rounded-md px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-royal-blue focus:border-transparent transition-all duration-300 w-full disabled:opacity-50"
          {...register('budget')}
        >
          <option value="">Select one</option>
          {budgetOptions.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        {errors.budget && <span className="text-[14px] text-red-500 font-medium">{errors.budget.message}</span>}
      </div>

      {submitSuccess === false && (
        <div className="bg-red-50 text-red-600 text-sm font-semibold p-4 rounded-md border border-red-100">
          {limitMessage ?? <>Something went wrong. Please try again or email {siteData.email}.</>}
        </div>
      )}

      <Button id="offer-submit-btn" type="submit" track={false} variant="primary" disabled={isSubmitting} className="w-full mt-1">
        {isSubmitting ? 'Sending…' : 'Get my free audit →'}
      </Button>
      <p className="text-xs text-slate-500 text-center">No obligation. We reply on WhatsApp.</p>
    </form>
  );
};
