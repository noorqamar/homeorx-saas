import assert from "node:assert/strict";
import {
  buildPrescriptionPdfBaseName,
  buildPrescriptionPdfFilename,
} from "../src/lib/prescription-filename";

let passed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    throw err;
  }
}

console.log("\nRunning Prescription PDF Filename Tests...\n");

test("1. Male patient with age formats exact PatientName_Gender_Age_Date.pdf", () => {
  const filename = buildPrescriptionPdfFilename({
    prescriptionDate: new Date(2026, 11, 5, 10, 30, 0),
    patient: {
      name: "Muhammad Ali",
      gender: "Male",
      age: 35,
    },
  });
  assert.equal(filename, "Muhammad Ali_Male_35 Years_05-Dec-2026.pdf");
});

test("2. Female patient with age formats exact PatientName_Gender_Age_Date.pdf", () => {
  const filename = buildPrescriptionPdfFilename({
    prescriptionDate: new Date(2026, 11, 5, 15, 0, 0),
    patient: {
      name: "Ayesha Khan",
      gender: "Female",
      age: 28,
    },
  });
  assert.equal(filename, "Ayesha Khan_Female_28 Years_05-Dec-2026.pdf");
});

test("3. Multi-word patient name preserves readable spacing", () => {
  const filename = buildPrescriptionPdfFilename({
    prescriptionDate: new Date(2026, 0, 9, 9, 0, 0),
    patient: {
      name: "Syed Muhammad Tariq Mehmood",
      gender: "Male",
      age: 52,
    },
  });
  assert.equal(
    filename,
    "Syed Muhammad Tariq Mehmood_Male_52 Years_09-Jan-2026.pdf"
  );
});

test("4. Sanitizes invalid OS filename characters while preserving readable names", () => {
  const filename = buildPrescriptionPdfFilename({
    prescriptionDate: new Date(2026, 11, 5, 12, 0, 0),
    patient: {
      name: 'Ali / Khan: *Test* "Patient"?',
      gender: "Male",
      age: 40,
    },
  });
  assert.equal(filename, "Ali Khan Test Patient_Male_40 Years_05-Dec-2026.pdf");
});

test("5. Uses prescriptionDate (not download date) and computes age from dateOfBirth when age is null", () => {
  const baseName = buildPrescriptionPdfBaseName({
    prescriptionDate: new Date(2024, 2, 14, 10, 0, 0),
    patient: {
      name: "Fatima Noor",
      gender: "Female",
      age: null,
      dateOfBirth: new Date(1996, 1, 10),
    },
  });
  assert.equal(baseName, "Fatima Noor_Female_28 Years_14-Mar-2024");
});

console.log(`\nAll ${passed} Prescription PDF Filename tests passed!\n`);
