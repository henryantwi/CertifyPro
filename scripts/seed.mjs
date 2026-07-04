/**
 * Seed certifications/sections/tests/questions into Firestore from JSON exam files.
 *
 * Usage:
 *   node scripts/seed.mjs sample-exams/*.json
 *
 * JSON shape (new): { id, provider, title, description, imageUrl?,
 *   sections: [{id,title,order}],                 // topic domains
 *   tests: [{id,title,order, questions: [...]}] } // pickable practice tests
 * Legacy shape (sections contain questions) is treated as one implicit test-1.
 *
 * Auth: Application Default Credentials (gcloud auth application-default login).
 * Runs with admin privileges (bypasses rules). Mirrors AdminDashboard's publish
 * field mapping. Idempotent: deterministic doc ids overwrite on re-run.
 */
import { readFileSync } from 'node:fs';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const PROJECT_ID = 'getcertified-quiz';

initializeApp({ projectId: PROJECT_ID, credential: applicationDefault() });
const db = getFirestore();

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('No input files. Usage: node scripts/seed.mjs <file.json> ...');
  process.exit(1);
}

for (const file of files) {
  const cert = JSON.parse(readFileSync(file, 'utf8'));
  const batch = db.batch();

  batch.set(db.collection('certifications').doc(cert.id), {
    id: cert.id,
    provider: cert.provider,
    title: cert.title,
    description: cert.description,
    imageUrl: cert.imageUrl || null,
    isPublished: true,
  });

  // Sections = topic domains. New shape: bare {id,title,order}.
  // Legacy shape: sections carry questions — wrapped into an implicit test below.
  for (const [sIdx, section] of (cert.sections || []).entries()) {
    const sectionId = `${cert.id}__${section.id ?? `sec-${sIdx + 1}`}`;
    batch.set(db.collection('sections').doc(sectionId), {
      id: sectionId,
      certificationId: cert.id,
      title: section.title,
      order: typeof section.order === 'number' ? section.order : sIdx + 1,
    });
  }

  // Normalize: legacy files (questions nested in sections) → one implicit test.
  const tests =
    Array.isArray(cert.tests) && cert.tests.length > 0
      ? cert.tests
      : [
          {
            id: 'test-1',
            title: 'Practice Test 1',
            order: 1,
            questions: (cert.sections || []).flatMap((s, sIdx) =>
              (s.questions || []).map((q) => ({
                ...q,
                sectionId: q.sectionId ?? s.id ?? `sec-${sIdx + 1}`,
              })),
            ),
          },
        ];

  let qCount = 0;
  for (const [tIdx, test] of tests.entries()) {
    const testDocId = `${cert.id}__${test.id ?? `test-${tIdx + 1}`}`;
    batch.set(db.collection('tests').doc(testDocId), {
      id: testDocId,
      certificationId: cert.id,
      title: test.title ?? `Practice Test ${tIdx + 1}`,
      order: typeof test.order === 'number' ? test.order : tIdx + 1,
    });

    for (const q of test.questions || []) {
      qCount++;
      batch.set(db.collection('questions').doc(`${testDocId}__${q.id}`), {
        id: q.id,
        certificationId: cert.id,
        sectionId: `${cert.id}__${q.sectionId}`,
        testId: testDocId,
        type: q.type,
        content: q.content,
        options: q.options ?? null,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        imageUrl: q.imageUrl || null,
        pairs: q.pairs ?? null,
        regions: q.regions ?? null,
        subQuestions: q.subQuestions ?? null,
      });
    }
  }

  await batch.commit();
  console.log(
    `✓ ${cert.id}: ${(cert.sections || []).length} sections, ${tests.length} tests, ${qCount} questions`,
  );
}

console.log('Done.');
process.exit(0);
