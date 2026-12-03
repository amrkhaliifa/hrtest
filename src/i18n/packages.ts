export const packages = [
  { id: 'starter', price: 1000, featured: false },
  { id: 'growth', price: 2000, featured: false },
  { id: 'pro', price: 3500, featured: true },
  { id: 'enterprise', price: null, featured: false },
] as const;

export type PackageId = (typeof packages)[number]['id'];