import { readFileSync } from 'node:fs';
import { Router } from 'express';
import mongoose from 'mongoose';
import { Application } from '../models/index.js';
import { checkSchema, fieldErrors } from '../validation/schemas.js';
import { DOCUMENT_LABELS, SCHEMES, evaluate, getScheme } from '../rules/engine.js';
import { explain } from '../rag/explain.js';


const registry = JSON.parse(readFileSync(new URL('../mocks/identityRegistry.json', import.meta.url), 'utf8'));
const samples = JSON.parse(readFileSync(new URL('../mocks/samples.json', import.meta.url), 'utf8'));


const toDto = (doc) => ({
  id: String(doc._id),
  schemeId: doc.schemeId,
  applicant: doc.applicant,
  documents: doc.documents,
  verdict: doc.verdict,
  status: doc.status,
  reasons: doc.reasons,
  explanation: doc.explanation,
  createdAt: doc.createdAt,
  submittedAt: doc.submittedAt ?? null
});


export function applicationsRouter({ embedder, llm, now = () => new Date() }) {
  const r = Router();

  r.get('/schemes', (_req, res) => {
    res.json({
      documents: DOCUMENT_LABELS,
      schemes: SCHEMES.map(({ clauses, ...s }) => s)
    });
  });

  r.get('/samples', (_req, res) => res.json(samples));

  r.get('/applications', async (_req, res) => {
    const docs = await Application.find().sort({ createdAt: -1 }).limit(50).lean();
    res.json(docs.map(toDto));
  });

  
  r.get('/applications/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid application id' });
    const doc = await Application.findById(req.params.id).lean();
    if (!doc) return res.status(404).json({ error: 'Application not found' });
    res.json(toDto(doc));
  });

  r.post('/applications/check', async (req, res) => {
    const parsed = checkSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Check the highlighted fields', fields: fieldErrors(parsed.error) });
    const input = parsed.data;

    const scheme = getScheme(input.schemeId);
    if (!scheme) return res.status(400).json({ error: 'Check the highlighted fields', fields: { schemeId: 'Unknown scheme' } });
    const unknownDoc = input.documents.find((d) => !(d in DOCUMENT_LABELS));
    if (unknownDoc) return res.status(400).json({ error: 'Check the highlighted fields', fields: { documents: 'Unknown document type' } });

    const identity = registry.find((p) => p.nationalId === input.nationalId) ?? null;
    const { verdict, reasons } = evaluate(scheme, { ...input, documents: [...new Set(input.documents)] }, identity, now());
    const explanation = await explain({ scheme, verdict, reasons, embedder, llm });

    const doc = await Application.create({
      schemeId: scheme.id,
      applicant: {
        name: input.name,
        idLast4: input.nationalId.slice(-4),
        dateOfBirth: input.dateOfBirth,
        annualIncome: input.annualIncome,
        residencyYears: input.residencyYears
      },
      documents: [...new Set(input.documents)],
      incomeCertificateIssuedOn: input.incomeCertificateIssuedOn ?? undefined,
      verdict,
      reasons,
      explanation
    });
    res.status(201).json(toDto(doc));
  });

  
  r.post('/applications/:id/submit', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid application id' });
    const doc = await Application.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Application not found' });
    // The server enforces this, not the UI: only a verdict the engine gave as "ready" can be submitted.
    if (doc.verdict !== 'ready') return res.status(409).json({ error: 'Only a ready application can be submitted' });
    if (doc.status !== 'submitted') {
      doc.status = 'submitted';
      doc.submittedAt = now();
      await doc.save();
    }
    res.json(toDto(doc));
  });

  return r;
}
