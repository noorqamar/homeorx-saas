import assert from "node:assert/strict";
import {
  createUniqueDraftId,
  hasMeaningfulDraftContent,
  listDoctorDraftSummaries,
  loadPrescriptionDraft,
  removePrescriptionDraft,
  savePrescriptionDraft,
  type DraftDoctorScope,
  type PrescriptionDraftPayload,
} from "../src/lib/prescription-draft";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

let passed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    throw err;
  }
}

async function main() {
  const docAScope: DraftDoctorScope = { tenantId: "tenant-1", doctorId: "doc-A" };
  const docBScope: DraftDoctorScope = { tenantId: "tenant-1", doctorId: "doc-B" };
  const otherTenantScope: DraftDoctorScope = { tenantId: "tenant-2", doctorId: "doc-A" };

  await runTest("1. Unique draft IDs & blank form never leaks or saves empty drafts", () => {
    const store = new MemoryStorage();
    const id1 = createUniqueDraftId();
    const id2 = createUniqueDraftId();
    assert.notEqual(id1, id2);

    const blankDraft: PrescriptionDraftPayload = {
      draftId: id1,
      tenantId: docAScope.tenantId,
      doctorId: docAScope.doctorId,
      savedAt: Date.now(),
      selectedPatient: null,
      prescriptionDate: "2026-12-08",
      chiefComplaint: "",
      clinicalNotes: "",
      generalInstructions: "Standard advice",
      followUpDays: 14,
      selectedAggravating: [],
      selectedRelieving: [],
      selectedInvestigations: [],
      selectedClinicalSymptoms: [],
      medicines: [
        {
          id: "row-1",
          medicineName: "",
          potency: "30C",
          form: "Globules",
          dose: "4 pills",
          frequency: "TDS",
          duration: "7 days",
          instructions: "Dissolve on tongue",
        },
      ],
    };

    assert.equal(hasMeaningfulDraftContent(blankDraft), false);
    assert.equal(savePrescriptionDraft(docAScope, blankDraft, store), false);
    assert.equal(loadPrescriptionDraft(docAScope, id1, store), null);
  });

  await runTest("2. Refresh restores active draft completely (patient, complaints, symptoms, modalities, meds)", () => {
    const store = new MemoryStorage();
    const draftId = createUniqueDraftId();

    const activeDraft: PrescriptionDraftPayload = {
      draftId,
      tenantId: docAScope.tenantId,
      doctorId: docAScope.doctorId,
      savedAt: Date.now(),
      selectedPatient: { id: "pat-1", name: "Ayesha Khan", patientNumber: "PAT-001" },
      prescriptionDate: "2026-12-08",
      chiefComplaint: "Migraine\nVertigo",
      clinicalNotes: "Right-sided throbbing headache",
      generalInstructions: "Avoid bright light",
      followUpDays: 7,
      selectedAggravating: [{ name: "Sunlight", category: "WEATHER", isCustom: false }],
      selectedRelieving: [{ name: "Dark room", category: "ENVIRONMENT", isCustom: false }],
      selectedInvestigations: [{ name: "CBC", category: "BLOOD", isCustom: false }],
      selectedClinicalSymptoms: [
        { id: "sym-1", englishName: "Headache worse from sunlight", urduName: "دھوپ سے سر درد میں شدت" } as any,
      ],
      medicines: [
        {
          id: "row-1",
          medicineName: "Belladonna",
          potency: "200C",
          form: "Globules",
          dose: "4 pills",
          frequency: "TDS",
          duration: "7 days",
          instructions: "Before meals",
        },
      ],
      selectedLayout: "elegant-green",
    };

    assert.equal(savePrescriptionDraft(docAScope, activeDraft, store), true);

    const restored = loadPrescriptionDraft(docAScope, draftId, store);
    assert.ok(restored);
    assert.equal(restored.selectedPatient.name, "Ayesha Khan");
    assert.equal(restored.chiefComplaint, "Migraine\nVertigo");
    assert.equal(restored.clinicalNotes, "Right-sided throbbing headache");
    assert.equal(restored.selectedAggravating[0].name, "Sunlight");
    assert.equal(restored.selectedRelieving[0].name, "Dark room");
    assert.equal(restored.selectedClinicalSymptoms.length, 1);
    assert.equal(restored.medicines[0].medicineName, "Belladonna");
    assert.equal(restored.selectedLayout, "elegant-green");
  });

  await runTest("3. Starting a new prescription preserves previous draft without overwriting or leaking", () => {
    const store = new MemoryStorage();
    const draft1Id = createUniqueDraftId();
    const draft2Id = createUniqueDraftId();

    savePrescriptionDraft(
      docAScope,
      {
        draftId: draft1Id,
        tenantId: docAScope.tenantId,
        doctorId: docAScope.doctorId,
        savedAt: Date.now(),
        selectedPatient: { id: "pat-1", name: "Patient One" },
        prescriptionDate: "2026-12-08",
        chiefComplaint: "Fever",
        clinicalNotes: "",
        generalInstructions: "",
        followUpDays: 7,
        selectedAggravating: [],
        selectedRelieving: [],
        selectedInvestigations: [],
        selectedClinicalSymptoms: [],
        medicines: [],
      },
      store
    );

    // Doctor clicks New Prescription -> gets draft2Id (empty, does not load draft1Id)
    assert.equal(loadPrescriptionDraft(docAScope, draft2Id, store), null);

    // Previous draft remains intact and discoverable in summary index
    const previousList = listDoctorDraftSummaries(docAScope, draft2Id, store);
    assert.equal(previousList.length, 1);
    assert.equal(previousList[0].draftId, draft1Id);
    assert.equal(previousList[0].patientName, "Patient One");
    assert.equal(previousList[0].chiefComplaintPreview, "Fever");

    // Saving draft2 does not overwrite draft1
    savePrescriptionDraft(
      docAScope,
      {
        draftId: draft2Id,
        tenantId: docAScope.tenantId,
        doctorId: docAScope.doctorId,
        savedAt: Date.now(),
        selectedPatient: { id: "pat-2", name: "Patient Two" },
        prescriptionDate: "2026-12-08",
        chiefComplaint: "Cough",
        clinicalNotes: "",
        generalInstructions: "",
        followUpDays: 5,
        selectedAggravating: [],
        selectedRelieving: [],
        selectedInvestigations: [],
        selectedClinicalSymptoms: [],
        medicines: [],
      },
      store
    );

    assert.equal(loadPrescriptionDraft(docAScope, draft1Id, store)?.selectedPatient.name, "Patient One");
    assert.equal(loadPrescriptionDraft(docAScope, draft2Id, store)?.selectedPatient.name, "Patient Two");

    // Finalizing draft1 removes only draft1
    removePrescriptionDraft(docAScope, draft1Id, store);
    assert.equal(loadPrescriptionDraft(docAScope, draft1Id, store), null);
    assert.equal(loadPrescriptionDraft(docAScope, draft2Id, store)?.selectedPatient.name, "Patient Two");
  });

  await runTest("4. Strict doctor & tenant isolation prevents cross-doctor draft leakage", () => {
    const store = new MemoryStorage();
    const draftId = createUniqueDraftId();

    savePrescriptionDraft(
      docAScope,
      {
        draftId,
        tenantId: docAScope.tenantId,
        doctorId: docAScope.doctorId,
        savedAt: Date.now(),
        selectedPatient: { id: "pat-secret", name: "Private Patient" },
        prescriptionDate: "2026-12-08",
        chiefComplaint: "Private Complaint",
        clinicalNotes: "",
        generalInstructions: "",
        followUpDays: 7,
        selectedAggravating: [],
        selectedRelieving: [],
        selectedInvestigations: [],
        selectedClinicalSymptoms: [],
        medicines: [],
      },
      store
    );

    // Doctor B in same clinic cannot read or list Doctor A's draft
    assert.equal(loadPrescriptionDraft(docBScope, draftId, store), null);
    assert.equal(listDoctorDraftSummaries(docBScope, null, store).length, 0);

    // Different tenant cannot read or list Doctor A's draft
    assert.equal(loadPrescriptionDraft(otherTenantScope, draftId, store), null);
    assert.equal(listDoctorDraftSummaries(otherTenantScope, null, store).length, 0);
  });

  console.log(`\n🎉 All ${passed} Prescription Draft Isolation tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
