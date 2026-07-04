import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Structural checks for the exam JSON authoring format — the contract shared
 * by scripts/seed.mjs and the AdminDashboard upload flow.
 */
const dir = join(__dirname, '../../sample-exams');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

describe('sample exam JSON files', () => {
  it('found sample files', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    describe(file, () => {
      const cert = JSON.parse(readFileSync(join(dir, file), 'utf8'));

      it('has cert metadata', () => {
        for (const k of ['id', 'provider', 'title', 'description']) {
          expect(cert[k], k).toBeTruthy();
        }
      });

      it('sections are bare domains', () => {
        expect(Array.isArray(cert.sections)).toBe(true);
        for (const s of cert.sections) {
          expect(s.id).toBeTruthy();
          expect(s.title).toBeTruthy();
          expect(typeof s.order).toBe('number');
        }
      });

      it('tests contain questions referencing valid domains', () => {
        expect(Array.isArray(cert.tests)).toBe(true);
        expect(cert.tests.length).toBeGreaterThan(0);
        const sectionIds = new Set(cert.sections.map((s: any) => s.id));
        const testIds = new Set<string>();
        for (const t of cert.tests) {
          expect(t.id).toBeTruthy();
          expect(testIds.has(t.id), `duplicate test id ${t.id}`).toBe(false);
          testIds.add(t.id);
          expect(t.title).toBeTruthy();
          expect(t.questions.length).toBeGreaterThan(0);
          const qIds = new Set<string>();
          for (const q of t.questions) {
            expect(q.id, 'question id').toBeTruthy();
            expect(qIds.has(q.id), `duplicate question id ${q.id} in ${t.id}`).toBe(false);
            qIds.add(q.id);
            expect(sectionIds.has(q.sectionId), `q ${q.id} sectionId ${q.sectionId}`).toBe(true);
            expect(q.content).toBeTruthy();
            expect(q.explanation).toBeTruthy();
          }
        }
      });
    });
  }
});
