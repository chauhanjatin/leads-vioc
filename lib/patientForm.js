import { assetUrl } from "./api.js";

export const OTHER_OPTION_VALUE = "__other_option__";

export const PATIENT_FORM_CONFIG = {
  logoUrl: assetUrl("/vioc-logo.svg"),
  logoAlt: "VIOC Fertility & Oncology Care Center",
  heading: "We want to know more about you",
  submitButtonText: "Submit",
};

export const AGE_OPTIONS = ["24 - 30", "30 - 40", "40 - 50"];

export const TREATMENT_OPTIONS = [
  "IVF Treatment",
  "IUI Treatment",
  "Fertility Consultation",
  "Male Infertility Treatment",
  "Egg Freezing",
  "Option 6",
];

export const PREVIOUS_TREATMENT_OPTIONS = [
  "Yes, treatment completed",
  "Yes, treatment is ongoing",
  "No, this will be my first consultation",
];

export const CONTACT_TIME_OPTIONS = [
  "Morning (9 AM \u2013 12 PM)",
  "Afternoon (12 PM \u2013 3 PM)",
  "Evening (3 PM \u2013 6 PM)",
];

/**
 * Validate patient questionnaire values before saving.
 */
export function validatePatientFormValues(values) {
  const errors = {};

  if (!values.age) {
    errors.age = "Please select your age group.";
  } else if (values.age === OTHER_OPTION_VALUE) {
    if (!values.ageOther?.trim()) {
      errors.ageOther = "Please specify your age.";
    }
  } else if (!AGE_OPTIONS.includes(values.age)) {
    errors.age = "Please select a valid age group.";
  }

  if (!values.city?.trim()) {
    errors.city = "Please enter your city or location.";
  }

  if (!values.treatment || !TREATMENT_OPTIONS.includes(values.treatment)) {
    errors.treatment = "Please select the treatment you are looking for.";
  }

  if (
    !values.previousTreatment ||
    !PREVIOUS_TREATMENT_OPTIONS.includes(values.previousTreatment)
  ) {
    errors.previousTreatment =
      "Please select whether you have undergone treatment before.";
  }

  if (
    !values.preferredContactTime ||
    !CONTACT_TIME_OPTIONS.includes(values.preferredContactTime)
  ) {
    errors.preferredContactTime = "Please select your preferred contact time.";
  }

  return errors;
}
