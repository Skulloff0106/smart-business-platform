import { describe, it, expect } from 'vitest';
import { canAccess, homeFor } from './permissions.js';
import { money, withGst } from './format.js';

describe('canAccess', () => {
  it('lets owners see every module', () => {
    expect(canAccess('owner', 'reports')).toBe(true);
  });
  it('limits employees to their own modules', () => {
    expect(canAccess('employee', 'expenses')).toBe(false);
    expect(canAccess('employee', 'attendance')).toBe(true);
  });
  it('denies unknown roles', () => {
    expect(canAccess('guest', 'dashboard')).toBe(false);
  });
});

describe('format helpers', () => {
  it('formats rupees with Indian grouping', () => {
    expect(money(1234567)).toBe('₹12,34,567');
  });
  it('computes 18% GST', () => {
    expect(withGst(1000).tax).toBeCloseTo(180);
    expect(withGst(1000).total).toBeCloseTo(1180);
  });
});

it('employees land on attendance after sign-in, managers and owners on dashboard', () => {
  expect(homeFor('employee')).toBe('/attendance');
  expect(homeFor('Employee')).toBe('/attendance');
  expect(homeFor('manager')).toBe('/dashboard');
  expect(homeFor('owner')).toBe('/dashboard');
});
