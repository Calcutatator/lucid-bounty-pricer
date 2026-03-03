import { describe, expect, it } from 'bun:test';
import { suggestPrice } from '../src/pricer';

describe('suggestPrice', () => {
  // --- Basic complexity scoring ---

  it('returns base complexity score of 3 for a simple description', () => {
    const result = suggestPrice('Fix a typo in the readme');
    expect(result.complexity.score).toBe(3);
  });

  it('increases complexity for deployment keywords', () => {
    const result = suggestPrice('Deploy the application to production servers');
    expect(result.complexity.score).toBeGreaterThan(3);
    expect(result.complexity.factors).toContain('Deployment work');
  });

  it('increases complexity for TDD keywords', () => {
    const result = suggestPrice('Build a feature using TDD approach');
    expect(result.complexity.score).toBeGreaterThan(3);
    expect(result.complexity.factors).toContain('TDD methodology');
  });

  it('increases complexity for security keywords', () => {
    const result = suggestPrice('Implement security audit for the application');
    expect(result.complexity.score).toBeGreaterThan(3);
    expect(result.complexity.factors).toContain('Security requirements');
  });

  it('increases complexity for database keywords', () => {
    const result = suggestPrice('Set up a database migration system');
    expect(result.complexity.score).toBe(5); // base 3 + database 2
    expect(result.complexity.factors).toContain('Database work');
  });

  it('increases complexity for auth keywords', () => {
    const result = suggestPrice('Implement auth with OAuth2');
    expect(result.complexity.score).toBe(5); // base 3 + auth 2
    expect(result.complexity.factors).toContain('Authentication/authorization');
  });

  it('increases complexity for CI pipeline keywords', () => {
    const result = suggestPrice('Set up CI pipeline for the project');
    expect(result.complexity.score).toBe(7); // base 3 + ci 2 + pipeline 2
    expect(result.complexity.factors).toContain('CI/CD pipeline');
    expect(result.complexity.factors).toContain('Pipeline configuration');
  });

  // --- Complexity cap ---

  it('caps complexity score at 10', () => {
    const result = suggestPrice(
      'Build a full-stack app with auth, database, security, payment processing, CI pipeline, deploy to production with TDD and integration tests'
    );
    expect(result.complexity.score).toBe(10);
  });

  // --- Multiple factors accumulation ---

  it('accumulates multiple complexity factors', () => {
    const result = suggestPrice('Build an API with database integration');
    expect(result.complexity.factors).toContain('API development');
    expect(result.complexity.factors).toContain('Database work');
    expect(result.complexity.factors).toContain('Integration work');
    expect(result.complexity.score).toBe(7); // base 3 + api 1 + database 2 + integration 1
  });

  // --- No factors ---

  it('returns empty factors for simple description with no keywords', () => {
    const result = suggestPrice('Fix a typo');
    expect(result.complexity.factors).toEqual([]);
    expect(result.complexity.score).toBe(3);
  });

  // --- Price calculations ---

  it('calculates correct low/mid/high/recommended prices for base complexity', () => {
    const result = suggestPrice('Fix a typo');
    // complexity = 3
    expect(result.suggested.low).toBe(6);   // 3 * 2
    expect(result.suggested.mid).toBe(9);   // 3 * 3
    expect(result.suggested.high).toBe(15); // 3 * 5
    expect(result.suggested.recommended).toBe(9); // mid
  });

  it('calculates correct prices for higher complexity', () => {
    const result = suggestPrice('Set up a database migration system');
    // complexity = 5 (base 3 + database 2)
    expect(result.suggested.low).toBe(10);  // 5 * 2
    expect(result.suggested.mid).toBe(15);  // 5 * 3
    expect(result.suggested.high).toBe(25); // 5 * 5
    expect(result.suggested.recommended).toBe(15);
  });

  it('sets recommended equal to mid', () => {
    const result = suggestPrice('Implement an API endpoint');
    expect(result.suggested.recommended).toBe(result.suggested.mid);
  });

  // --- Confidence scoring ---

  it('returns low confidence for short descriptions', () => {
    const result = suggestPrice('Fix bug');
    expect(result.confidence).toBeGreaterThanOrEqual(0.3);
    expect(result.confidence).toBeLessThan(0.5);
  });

  it('returns higher confidence for longer descriptions', () => {
    const longDesc =
      'Build a comprehensive REST API with authentication, database models, input validation, error handling, rate limiting, and full test coverage including unit tests and integration tests for all endpoints';
    const result = suggestPrice(longDesc);
    expect(result.confidence).toBeGreaterThan(0.7);
  });

  it('caps confidence at 0.95', () => {
    const veryLong = 'a'.repeat(500);
    const result = suggestPrice(veryLong);
    expect(result.confidence).toBeLessThanOrEqual(0.95);
  });

  it('returns minimum confidence of 0.3 for empty-ish strings', () => {
    const result = suggestPrice('x');
    expect(result.confidence).toBeGreaterThanOrEqual(0.3);
  });

  // --- Reasoning output ---

  it('includes factor names in reasoning when factors are present', () => {
    const result = suggestPrice('Build an API with database');
    expect(result.reasoning).toContain('API development');
    expect(result.reasoning).toContain('Database work');
    expect(result.reasoning).toContain('Complexity score');
  });

  it('mentions no factors detected for simple descriptions', () => {
    const result = suggestPrice('Fix a typo');
    expect(result.reasoning).toContain('No specific complexity factors detected');
  });

  // --- Return shape ---

  it('returns all required fields in the correct shape', () => {
    const result = suggestPrice('Some task');
    expect(result).toHaveProperty('suggested');
    expect(result).toHaveProperty('reasoning');
    expect(result).toHaveProperty('complexity');
    expect(result).toHaveProperty('confidence');
    expect(result.suggested).toHaveProperty('low');
    expect(result.suggested).toHaveProperty('mid');
    expect(result.suggested).toHaveProperty('high');
    expect(result.suggested).toHaveProperty('recommended');
    expect(result.complexity).toHaveProperty('score');
    expect(result.complexity).toHaveProperty('factors');
    expect(typeof result.suggested.low).toBe('number');
    expect(typeof result.reasoning).toBe('string');
    expect(typeof result.confidence).toBe('number');
    expect(Array.isArray(result.complexity.factors)).toBe(true);
  });
});
