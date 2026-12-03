import type { ar } from './ar';

export const en: typeof ar = {
  meta: { title: 'Your Brand | HR Services', description: 'Placeholder description.' },
  brand: 'Your Brand',
  nav: { services: 'Services', packages: 'Packages', about: 'About', cta: 'Get a quote' },
  hero: {
    title: 'HR for your business, without the hassle',
    subtitle: 'We handle hiring, payroll and government platforms so you can focus on growth.',
    cta: 'Get started',
    secondary: 'See packages',
  },
  services: {
    title: 'Complete HR services for your business',
    subtitle: 'Placeholder: everything you need from HR in one place.',
    items: [
      { title: 'Recruitment', text: 'Placeholder text about posting, screening and shortlisting.' },
      { title: 'Employee affairs', text: 'Placeholder text about contracts, leave and settlements.' },
      { title: 'Payroll', text: 'Placeholder text about payroll runs and compliance.' },
      { title: 'Government platforms', text: 'Placeholder text about managing platforms on your behalf.' },
      { title: 'Insurance', text: 'Placeholder text about registration and follow-up.' },
      { title: 'Compliance', text: 'Placeholder text about monitoring and avoiding violations.' },
    ],
  },
  packages: {
    title: 'Packages',
    subtitle: 'Placeholder prices until the client approves them.',
    perMonth: 'SAR / month',
    custom: 'Custom',
    badge: 'Most popular',
    cta: 'Choose plan',
    items: {
      starter: { name: 'Starter', desc: 'For new businesses', features: ['Up to 5 employees', 'Employee affairs', 'Monthly report'] },
      growth: { name: 'Growth', desc: 'For mid-size businesses', features: ['Up to 15 employees', 'Everything in Starter', 'Compliance tracking'] },
      pro: { name: 'Professional', desc: 'Complete peace of mind', features: ['Up to 30 employees', 'Everything in Growth', 'Dedicated account manager'] },
      enterprise: { name: 'Enterprise', desc: 'For large organizations', features: ['30+ employees', 'Custom pricing', 'Dedicated team'] },
    },
  },
  about: {
    title: 'About us',
    body: 'Placeholder text about the team, experience and values. Replace with the approved client copy.',
    points: ['Specialist team', 'Full transparency', 'Always in touch'],
  },
  contact: { title: 'Get your quote', subtitle: 'The form appears here in the next step.' },
  switchTo: { label: 'العربية', locale: 'ar' },
};