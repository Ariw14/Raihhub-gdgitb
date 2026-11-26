"use client";

import { useActionState, useRef, useState } from "react";
import { saveProfile } from "@/app/actions/profile";
import {
  CATEGORY_LABELS,
  COMPENSATION_LABELS,
  INTEREST_OPTIONS,
  LEVELS,
  SCOPE_LABELS,
  compensationsForCategories,
  goalsForCategories,
  pruneProfileByCategories,
  workSystemLabelsForCategories,
  workSystemsForCategories,
} from "@/lib/constants.mjs";
import { validateBasicProfile, validateInterestsProfile, validatePreferencesProfile } from "@/lib/domain/profile.mjs";
import SubmitButton from "./SubmitButton";
import { Chips, Field, toOptions } from "./profile/ProfileFields";
import SkillsEditor from "./profile/SkillsEditor";
import ExperienceEditor from "./profile/ExperienceEditor";
import CvInput from "./profile/CvInput";

// `note` = kontribusi section ke skor (PARAMETER_WEIGHTS & preferenceBoost di relevance.mjs).
const STEPS = [
  {
    key: "basic",
    title: "Profil akademik",
    note: "Program studi (20%) dan semester (15%) skor. Jenjang yang tidak memenuhi syarat membuat faktor prodi nol.",
  },
  {
    key: "interests",
    title: "Minat & tujuan",
    note: "Bidang minat bernilai 25% skor. Kategori yang kamu pilih menambah hingga 8 poin.",
  },
  {
    key: "skills",
    title: "Keahlian & pengalaman",
    note: "Keahlian (25%) dan pengalaman (15%) skor. Keahlian dari CV ikut dihitung.",
  },
  {
    key: "preferences",
    title: "Preferensi",
    note: "Lokasi, sistem pelaksanaan, kompensasi, dan cakupan yang cocok menambah hingga 3 poin.",
  },
];
const STEP_BY_KEY = Object.fromEntries(STEPS.map((s) => [s.key, s]));

/** Onboarding: satu kolom. Edit: settings split-row (judul + kontribusi skor | panel input). */
function FormSection({ stepKey, hidden, isEdit, children }) {
  const { title, note } = STEP_BY_KEY[stepKey];
  if (!isEdit) {
    return (
      <section hidden={hidden} className="grid gap-4">
        <h2 className="text-heading font-semibold">{title}</h2>
        {children}
      </section>
    );
  }
  const id = `bagian-${stepKey}`;
  return (
    <section
      aria-labelledby={id}
      className="grid gap-4 border-t border-line pt-8 first-of-type:border-t-0 first-of-type:pt-0 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-10"
    >
      <div>
        <h2 id={id} className="text-heading font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{note}</p>
      </div>
      <div className="grid min-w-0 gap-4 rounded-outer border border-line bg-raised p-5 sm:p-6">{children}</div>
    </section>
  );
}

const BASIC_STEP_INDEX = STEPS.findIndex((s) => s.key === "basic");
const INTERESTS_STEP_INDEX = STEPS.findIndex((s) => s.key === "interests");
const PREFERENCES_STEP_INDEX = STEPS.findIndex((s) => s.key === "preferences");
const ALLOWED_INTERESTS = INTEREST_OPTIONS.map((o) => o.value);
const MAX_ENTRY_YEAR = new Date().getFullYear() + 1;

function emptyProfile(initial = {}) {
  const base = {
    full_name: initial.full_name || "",
    university: initial.university || "",
    faculty: initial.faculty || "",
    major: initial.major || "",
    level: initial.level || "S1",
    semester: initial.semester ? String(initial.semester) : "",
    entry_year: initial.entry_year ? String(initial.entry_year) : "",
    interests: initial.interests || [],
    goals: initial.goals || [],
    preferred_categories: initial.preferred_categories || [],
    skills: initial.skills || [],
    experiences: initial.experiences || [],
    pref_locations: initial.pref_locations || [],
    pref_work_systems: initial.pref_work_systems || [],
    pref_compensation: initial.pref_compensation || [],
    pref_scope: initial.pref_scope || [],
  };
  return base.preferred_categories.length > 0 ? pruneProfileByCategories(base) : base;
}

function mergePendingDrafts(profile, skillDraft, expDraft, locationsText) {
  let skills = profile.skills;
  const pendingSkill = skillDraft.name.trim().toLowerCase();
  if (pendingSkill && !skills.some((s) => s.name === pendingSkill)) {
    skills = [...skills, { name: pendingSkill, level: skillDraft.level }];
  }

  let experiences = profile.experiences;
  const pendingTitle = expDraft.title.trim();
  if (pendingTitle) {
    experiences = [
      ...experiences,
      { kind: expDraft.kind, title: pendingTitle, description: expDraft.description.trim() },
    ];
  }

  const pref_locations = locationsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return { ...profile, skills, experiences, pref_locations };
}

export default function ProfileForm({ initial, mode = "onboarding", hasCv = false }) {
  const formRef = useRef(null);
  const [profile, setProfile] = useState(() => emptyProfile(initial));
  const [locationsText, setLocationsText] = useState(() => (initial?.pref_locations || []).join(", "));
  const [cvSkillEdits, setCvSkillEdits] = useState(null);
  const cvSkills = cvSkillEdits ?? (initial?.cv_skills || []).map((name, id) => ({ id, name }));
  const [skillDraft, setSkillDraft] = useState({ name: "", level: "pemula" });
  const [expDraft, setExpDraft] = useState({ kind: "organisasi", title: "", description: "" });
  const [step, setStep] = useState(mode === "edit" ? -1 : 0);
  const [stepError, setStepError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [state, action] = useActionState(saveProfile, {});

  const isEdit = mode === "edit";
  const visible = (key) => isEdit || STEPS[step]?.key === key;
  const isLast = step === STEPS.length - 1;
  const activeFieldErrors = { ...state?.fieldErrors, ...fieldErrors };
  const effectiveProfile = {
    ...mergePendingDrafts(profile, skillDraft, expDraft, locationsText),
    ...(isEdit && cvSkillEdits ? { cv_path: initial.cv_path, cv_skills: cvSkillEdits.map(({ name }) => name) } : {}),
  };

  const set = (key) => (value) => {
    setProfile((p) => ({ ...p, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const nextErrors = { ...prev };
        delete nextErrors[key];
        return nextErrors;
      });
    }
  };
  const setCategories = (nextCategories) => {
    setProfile((p) => pruneProfileByCategories({ ...p, preferred_categories: nextCategories }));
    setFieldErrors((prev) => {
      if (!prev.preferred_categories && !prev.goals && !prev.pref_work_systems && !prev.pref_compensation) return prev;
      const nextErrors = { ...prev };
      delete nextErrors.preferred_categories;
      delete nextErrors.goals;
      delete nextErrors.pref_work_systems;
      delete nextErrors.pref_compensation;
      return nextErrors;
    });
  };
  const onInput = (key) => (e) => set(key)(e.target.value);

  const focusFirstError = (errors) => {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) return;
    requestAnimationFrame(() => {
      formRef.current?.querySelector(`[name="${firstKey}"]`)?.focus();
    });
  };

  const commitDrafts = () => {
    if (skillDraft.name.trim() || expDraft.title.trim()) {
      setProfile(effectiveProfile);
      setSkillDraft((d) => ({ ...d, name: "" }));
      setExpDraft((d) => ({ ...d, title: "", description: "" }));
    }
  };

  const validateAndShowBasic = () => {
    const check = validateBasicProfile(effectiveProfile);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setStepError(`Lengkapi: ${check.missing.join(", ")}.`);
      if (!isEdit && step !== BASIC_STEP_INDEX) setStep(BASIC_STEP_INDEX);
      focusFirstError(check.fieldErrors);
      return false;
    }
    setFieldErrors({});
    setStepError("");
    return true;
  };

  const validateAndShowInterests = () => {
    const check = validateInterestsProfile(effectiveProfile, { allowedInterests: ALLOWED_INTERESTS });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setStepError(`Lengkapi: ${check.missing.join(", ")}.`);
      if (!isEdit && step !== INTERESTS_STEP_INDEX) setStep(INTERESTS_STEP_INDEX);
      return false;
    }
    setFieldErrors({});
    setStepError("");
    return true;
  };

  const goToStep = (targetIndex) => {
    if (targetIndex === step) return;
    if (targetIndex > BASIC_STEP_INDEX && !validateAndShowBasic()) return;
    if (targetIndex > INTERESTS_STEP_INDEX && !validateAndShowInterests()) return;
    commitDrafts();
    setStepError("");
    setStep(targetIndex);
  };

  const next = () => {
    if (STEPS[step]?.key === "basic" && !validateAndShowBasic()) return;
    if (STEPS[step]?.key === "interests" && !validateAndShowInterests()) return;
    commitDrafts();
    setStepError("");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handleSubmit = (e) => {
    const basicCheck = validateBasicProfile(effectiveProfile);
    const interestsCheck = validateInterestsProfile(effectiveProfile, { allowedInterests: ALLOWED_INTERESTS });
    const preferencesCheck = validatePreferencesProfile(effectiveProfile, {
      preferredCategories: effectiveProfile.preferred_categories,
    });
    if (!basicCheck.valid || !interestsCheck.valid || !preferencesCheck.valid) {
      e.preventDefault();
      const combinedErrors = {
        ...basicCheck.fieldErrors,
        ...interestsCheck.fieldErrors,
        ...preferencesCheck.fieldErrors,
      };
      const combinedMissing = [...basicCheck.missing, ...interestsCheck.missing, ...preferencesCheck.missing];
      setFieldErrors(combinedErrors);
      setStepError(`Lengkapi: ${combinedMissing.join(", ")}.`);
      if (!isEdit) {
        if (!basicCheck.valid) setStep(BASIC_STEP_INDEX);
        else if (!interestsCheck.valid) setStep(INTERESTS_STEP_INDEX);
        else setStep(PREFERENCES_STEP_INDEX);
      }
      if (!basicCheck.valid) focusFirstError(basicCheck.fieldErrors);
      return;
    }
    commitDrafts();
  };

  const handleFormKeyDown = (e) => {
    if (e.defaultPrevented || e.key !== "Enter" || isEdit || isLast) return;
    if (e.target.tagName === "INPUT" && e.target.type !== "submit") {
      e.preventDefault();
      next();
    }
  };

  const inputClass = (key) => `field ${activeFieldErrors[key] ? "border-err" : ""}`;
  const goalOptions = goalsForCategories(profile.preferred_categories).map((g) => ({ value: g, label: g }));
  const workSystemLabels = workSystemLabelsForCategories(profile.preferred_categories);
  const workSystemOptions = workSystemsForCategories(profile.preferred_categories).map((value) => ({
    value,
    label: workSystemLabels[value],
  }));
  const compensationOptions = compensationsForCategories(profile.preferred_categories).map((value) => ({
    value,
    label: COMPENSATION_LABELS[value],
  }));

  return (
    <form ref={formRef} action={action} onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate className="grid gap-6">
      <input type="hidden" name="profile" value={JSON.stringify(effectiveProfile)} />
      <input type="hidden" name="mode" value={mode} />

      {!isEdit && (
        <div className="grid gap-2">
          <p className="text-xs font-medium text-muted sm:hidden">
            Langkah <span className="tabular">{step + 1}</span> dari <span className="tabular">{STEPS.length}</span> · {STEPS[step].title}
          </p>
          <ol className="grid grid-cols-4 gap-1.5" aria-label="Langkah onboarding">
            {STEPS.map((s, i) => (
              <li key={s.key} aria-current={i === step ? "step" : undefined}>
                <button
                  type="button"
                  onClick={() => goToStep(i)}
                  className="group w-full py-2 text-left"
                >
                  <span className="block h-1.5 overflow-hidden rounded-full bg-track">
                    <span className={`block h-full origin-left bg-accent transition-transform duration-200 ${i <= step ? "scale-x-100" : "scale-x-0"}`} />
                  </span>
                  <span className={`mt-1 hidden text-xs sm:block ${i === step ? "font-semibold text-ink" : "text-muted group-hover:text-ink"}`}>
                    {s.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      <FormSection stepKey="basic" hidden={!visible("basic")} isEdit={isEdit}>
        <Field label="Nama lengkap" required error={activeFieldErrors.full_name}>
          <input
            name="full_name"
            className={inputClass("full_name")}
            value={profile.full_name}
            onChange={onInput("full_name")}
            autoComplete="name"
            aria-invalid={Boolean(activeFieldErrors.full_name)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Universitas" required error={activeFieldErrors.university}>
            <input
              name="university"
              className={inputClass("university")}
              value={profile.university}
              onChange={onInput("university")}
              placeholder="mis. Institut Teknologi Bandung"
              aria-invalid={Boolean(activeFieldErrors.university)}
            />
          </Field>
          <Field label="Fakultas" required error={activeFieldErrors.faculty}>
            <input
              name="faculty"
              className={inputClass("faculty")}
              value={profile.faculty}
              onChange={onInput("faculty")}
              placeholder="mis. STEI"
              aria-invalid={Boolean(activeFieldErrors.faculty)}
            />
          </Field>
        </div>
        <Field label="Program studi" required error={activeFieldErrors.major}>
          <input
            name="major"
            className={inputClass("major")}
            value={profile.major}
            onChange={onInput("major")}
            placeholder="mis. Teknik Informatika"
            aria-invalid={Boolean(activeFieldErrors.major)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Jenjang" required error={activeFieldErrors.level}>
            <select
              name="level"
              className={inputClass("level")}
              value={profile.level}
              onChange={onInput("level")}
              aria-invalid={Boolean(activeFieldErrors.level)}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Semester" required error={activeFieldErrors.semester}>
            <input
              name="semester"
              className={inputClass("semester")}
              type="number"
              min={1}
              max={14}
              value={profile.semester}
              onChange={onInput("semester")}
              aria-invalid={Boolean(activeFieldErrors.semester)}
            />
          </Field>
          <Field label="Tahun masuk" required error={activeFieldErrors.entry_year}>
            <input
              name="entry_year"
              className={inputClass("entry_year")}
              type="number"
              min={1990}
              max={MAX_ENTRY_YEAR}
              value={profile.entry_year}
              onChange={onInput("entry_year")}
              placeholder="mis. 2024"
              aria-invalid={Boolean(activeFieldErrors.entry_year)}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection stepKey="interests" hidden={!visible("interests")} isEdit={isEdit}>
        <Chips
          legend="Bidang yang diminati"
          options={INTEREST_OPTIONS}
          value={profile.interests}
          onChange={set("interests")}
          hint="Pilih minimal satu bidang yang paling kamu minati."
          error={activeFieldErrors.interests}
          required
        />
        <Chips
          legend="Kategori peluang yang diminati"
          options={toOptions(CATEGORY_LABELS)}
          value={profile.preferred_categories}
          onChange={setCategories}
          hint="Opsi tujuan, sistem pelaksanaan, dan kompensasi menyesuaikan kategori yang dipilih."
          error={activeFieldErrors.preferred_categories}
          required
        />
        {goalOptions.length > 0 ? (
          <Chips
            legend="Tujuan pengembangan diri"
            options={goalOptions}
            value={profile.goals}
            onChange={set("goals")}
            error={activeFieldErrors.goals}
            required
          />
        ) : (
          <fieldset className="grid gap-1.5">
            <legend className="text-sm font-medium">
              Tujuan pengembangan diri
              <span aria-hidden="true" className="ml-1 text-err">*</span>
            </legend>
            <p className={`text-xs ${activeFieldErrors.goals ? "text-err" : "text-muted"}`}>
              {activeFieldErrors.goals || "Pilih kategori peluang di atas untuk menampilkan tujuan yang sesuai."}
            </p>
          </fieldset>
        )}
      </FormSection>

      <FormSection stepKey="skills" hidden={!visible("skills")} isEdit={isEdit}>
        <SkillsEditor
          skills={profile.skills}
          onChange={set("skills")}
          draft={skillDraft}
          onDraftChange={setSkillDraft}
        />
        {isEdit && hasCv && cvSkills.length > 0 && (
          <fieldset id="keahlian-cv" className="grid scroll-mt-20 gap-2">
            <legend className="mb-1 text-sm font-medium">Keahlian dari CV</legend>
            {cvSkills.map(({ id, name }, index) => (
              <div key={id} className="flex items-center gap-2">
                <input
                  type="text"
                  className="field min-w-0 flex-1"
                  aria-label={`Keahlian dari CV ${index + 1}`}
                  maxLength={80}
                  value={name}
                  onChange={(event) => {
                    const value = event.target.value;
                    setCvSkillEdits((previous) => (previous ?? cvSkills).map((skill) =>
                      skill.id === id ? { ...skill, name: value } : skill,
                    ));
                  }}
                />
                <button
                  type="button"
                  aria-label={`Hapus keahlian dari CV: ${name || index + 1}`}
                  className="h-10 rounded-inner border border-line-strong px-3 text-sm text-muted hover:border-err hover:text-err"
                  onClick={() => setCvSkillEdits((previous) => (previous ?? cvSkills).filter((skill) => skill.id !== id))}
                >
                  Hapus
                </button>
              </div>
            ))}
          </fieldset>
        )}
        <ExperienceEditor
          experiences={profile.experiences}
          onChange={set("experiences")}
          draft={expDraft}
          onDraftChange={setExpDraft}
        />
        {!isEdit && <CvInput hasCv={hasCv} optional />}
      </FormSection>

      <FormSection stepKey="preferences" hidden={!visible("preferences")} isEdit={isEdit}>
        <Field label="Lokasi yang diminati" hint="Pisahkan dengan koma, mis. Bandung, Jakarta, Online">
          <input
            name="pref_locations"
            className="field"
            value={locationsText}
            onChange={(e) => setLocationsText(e.target.value)}
          />
        </Field>
        {workSystemOptions.length > 0 ? (
          <Chips
            legend="Sistem pelaksanaan"
            options={workSystemOptions}
            value={profile.pref_work_systems}
            onChange={set("pref_work_systems")}
            error={activeFieldErrors.pref_work_systems}
            required
          />
        ) : (
          <fieldset className="grid gap-1.5">
            <legend className="text-sm font-medium">Sistem pelaksanaan</legend>
            <p className="text-xs text-muted">
              {profile.preferred_categories.length > 0
                ? "Tidak berlaku untuk kategori Beasiswa."
                : "Pilih kategori peluang di bagian Minat & tujuan terlebih dahulu."}
            </p>
          </fieldset>
        )}
        {compensationOptions.length > 0 ? (
          <Chips
            legend="Jenis kompensasi"
            options={compensationOptions}
            value={profile.pref_compensation}
            onChange={set("pref_compensation")}
            error={activeFieldErrors.pref_compensation}
            required
          />
        ) : (
          <fieldset className="grid gap-1.5">
            <legend className="text-sm font-medium">
              Jenis kompensasi
              <span aria-hidden="true" className="ml-1 text-err">*</span>
            </legend>
            <p className={`text-xs ${activeFieldErrors.pref_compensation ? "text-err" : "text-muted"}`}>
              {activeFieldErrors.pref_compensation || "Pilih kategori peluang terlebih dahulu untuk melihat opsi kompensasi."}
            </p>
          </fieldset>
        )}
        <Chips
          legend="Cakupan"
          options={toOptions(SCOPE_LABELS)}
          value={profile.pref_scope}
          onChange={set("pref_scope")}
          error={activeFieldErrors.pref_scope}
          required
        />
      </FormSection>

      <p role="status" aria-live="polite" className={`min-h-5 text-sm text-err ${isEdit ? "lg:pl-[19.5rem]" : ""}`}>
        {stepError || state?.error}
      </p>

      <div
        className={
          isEdit
            ? "sticky bottom-[calc(4rem+var(--safe-bottom))] z-10 -mx-gutter flex items-center justify-end gap-3 border-t border-line bg-page/95 px-gutter py-3 md:bottom-0"
            : "flex items-center gap-3"
        }
      >
        {!isEdit && step > 0 && (
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            className="btn btn-secondary"
          >
            Kembali
          </button>
        )}
        {isEdit || isLast ? (
          <SubmitButton pendingLabel={isEdit ? "Menyimpan dan menganalisis profil…" : "Menyimpan…"}>
            {isEdit ? "Simpan perubahan" : "Selesai & lihat rekomendasi"}
          </SubmitButton>
        ) : (
          <button
            type="button"
            onClick={next}
            className="btn btn-primary"
          >
            Lanjut
          </button>
        )}
      </div>
    </form>
  );
}
