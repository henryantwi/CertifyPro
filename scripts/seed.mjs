/**
 * Seed certifications/sections/questions into Firestore from JSON exam files.
 *
 * Usage:
 *   node scripts/seed.mjs sample-exams/*.json
 *
 * Auth: uses Application Default Credentials (gcloud auth application-default
 * login). Runs with admin privileges, so it bypasses Firestore rules.
 * Mirrors the field mapping in AdminDashboard's publish flow.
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

  let qCount = 0;
  for (const [sIdx, section] of (cert.sections || []).entries()) {
    // Namespace the section doc id by cert so ids reused across exams
    // (sec-1, sec-2, …) don't collide and overwrite each other.
    const sectionId = `${cert.id}__${section.id ?? `sec-${sIdx + 1}`}`;
    batch.set(db.collection('sections').doc(sectionId), {
      id: sectionId,
      certificationId: cert.id,
      title: section.title,
      order: typeof section.order === 'number' ? section.order : sIdx + 1,
    });

    for (const q of section.questions || []) {
      qCount++;
      // Deterministic question doc id → re-running the seed overwrites
      // instead of duplicating.
      batch.set(db.collection('questions').doc(`${cert.id}__${q.id}`), {
        id: q.id,
        certificationId: cert.id,
        sectionId,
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
  console.log(`✓ ${cert.id}: ${(cert.sections || []).length} sections, ${qCount} questions`);
}

console.log('Done.');
process.exit(0);
