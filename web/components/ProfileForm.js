"use client";

import { useActionState, useRef, useState } from "react";
import { saveProfile } from "@/app/actions/profile";
import {
  CATEGORY_LABELS,
  COMPENSATION_LABELS,
  GOAL_OPTIONS,
  INTEREST_OPTIONS,
  LEVELS,
  SCOPE_LABELS,
  WORK_SYSTEM_LABELS,
} from "@/lib/constants.mjs";
import { validateBasicProfile, validateInterestsProfile, validatePreferencesProfile } from "@/lib/domain/profile.mjs";
import SubmitButton from "./SubmitButton";
import { Chips, Field, toOptions } from "./profile/ProfileFields";
import SkillsEditor from "./profile/SkillsEditor";
import ExperienceEditor from "./profile/ExperienceEditor";
import CvInput from "./profile/CvInput";

const STEPS = [
  { key: "intro", title: "Kenalan dulu" },
  { key: "basic", title: "Profil akademik" },
  { key: "interests", title: "Minat & tujuan" },
  { key: "skills", title: "Keahlian & pengalaman" },
  { key: "preferences", title: "Preferensi" },
];

const BASIC_STEP_INDEX = STEPS.findIndex((s) => s.key === "basic");
const INTERESTS_STEP_INDEX = STEPS.findIndex((s) => s.key === "interests");
const PREFERENCES_STEP_INDEX = STEPS.findIndex((s) => s.key === "preferences");
const ALLOWED_INTERESTS = INTEREST_OPTIONS.map((o) => o.value);
const MAX_ENTRY_YEAR = new Date().getFullYear() + 1;

function emptyProfile(initial = {}) {
  return {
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
    ...(isEdit && cvSkillEdits ? { cv_skills: cvSkillEdits.map(({ name }) => name) } : {}),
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
    const preferencesCheck = validatePreferencesProfile(effectiveProfile);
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

  const sectionClass = isEdit ? "grid gap-4 border-t border-line py-6" : "grid gap-4";
  const inputClass = (key) => `field ${activeFieldErrors[key] ? "border-err" : ""}`;

  return (
    <form ref={formRef} action={action} onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} noValidate className="grid gap-6">
      <input type="hidden" name="profile" value={JSON.stringify(effectiveProfile)} />
      <input type="hidden" name="mode" value={mode} />

      {!isEdit && (
        <div className="grid gap-2">
          <p className="text-xs font-medium text-muted sm:hidden">
            Langkah <span className="tabular">{step + 1}</span> dari <span className="tabular">{STEPS.length}</span> · {STEPS[step].title}
          </p>
          <ol className="grid grid-cols-5 gap-1.5" aria-label="Langkah onboarding">
            {STEPS.map((s, i) => (
              <li key={s.key} aria-current={i === step ? "step" : undefined}>
                <button
                  type="button"
                  onClick={() => goToStep(i)}
                  className="group w-full text-left"
                >
                  <span className={`block h-1.5 rounded-full transition-colors ${i <= step ? "bg-accent" : "bg-line group-hover:bg-line-strong"}`} />
                  <span className={`mt-1 hidden text-xs sm:block ${i === step ? "font-semibold text-ink" : "text-muted group-hover:text-ink"}`}>
                    {s.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      <section hidden={!(!isEdit && step === 0)} className="grid gap-3">
        <h2 className="text-xl font-semibold">Profil singkat, rekomendasi langsung muncul</h2>
        <p className="max-w-[60ch] text-muted">
          RaihHub memakai prodi, semester, minat, keahlian, dan pengalaman untuk mengurutkan beasiswa, magang, dan
          kompetisi. Data yang belum kamu isi tidak dihitung nol, jadi mahasiswa baru tetap mendapat urutan yang adil.
        </p>
        <p className="max-w-[60ch] text-sm text-muted">
          Skor hanya menentukan urutan. Kamu tetap bisa membuka semua peluang di mode Semua Peluang, dan profil bisa
          diubah kapan saja.
        </p>
      </section>

      <section hidden={!visible("basic")} className={sectionClass}>
        <h2 className="text-lg font-semibold">Profil akademik</h2>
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
      </section>

      <section hidden={!visible("interests")} className={sectionClass}>
        <h2 className="text-lg font-semibold">Minat & tujuan</h2>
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
          legend="Tujuan pengembangan diri"
          options={GOAL_OPTIONS.map((g) => ({ value: g, label: g }))}
          value={profile.goals}
          onChange={set("goals")}
          error={activeFieldErrors.goals}
          required
        />
        <Chips
          legend="Kategori peluang yang diminati"
          options={toOptions(CATEGORY_LABELS)}
          value={profile.preferred_categories}
          onChange={set("preferred_categories")}
          hint="Hanya memengaruhi urutan; kategori lain tetap ditampilkan."
          error={activeFieldErrors.preferred_categories}
          required
        />
      </section>

      <section hidden={!visible("skills")} className={sectionClass}>
        <h2 className="text-lg font-semibold">Keahlian & pengalaman</h2>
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
      </section>

      <section hidden={!visible("preferences")} className={sectionClass}>
        <h2 className="text-lg font-semibold">Preferensi</h2>
        <Field label="Lokasi yang diminati" hint="Pisahkan dengan koma, mis. Bandung, Jakarta, Online">
          <input
            name="pref_locations"
            className="field"
            value={locationsText}
            onChange={(e) => setLocationsText(e.target.value)}
          />
        </Field>
        <Chips
          legend="Sistem pelaksanaan"
          options={toOptions(WORK_SYSTEM_LABELS)}
          value={profile.pref_work_systems}
          onChange={set("pref_work_systems")}
          error={activeFieldErrors.pref_work_systems}
          required
        />
        <Chips
          legend="Jenis kompensasi"
          options={toOptions(COMPENSATION_LABELS)}
          value={profile.pref_compensation}
          onChange={set("pref_compensation")}
          error={activeFieldErrors.pref_compensation}
          required
        />
        <Chips
          legend="Cakupan"
          options={toOptions(SCOPE_LABELS)}
          value={profile.pref_scope}
          onChange={set("pref_scope")}
          error={activeFieldErrors.pref_scope}
          required
        />
      </section>

      <p role="status" aria-live="polite" className="min-h-5 text-sm text-err">
        {stepError || state?.error}
      </p>

      <div className="flex items-center gap-3">
        {!isEdit && step > 0 && (
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            className="h-10 rounded-inner border border-line-strong px-5 text-sm hover:border-accent hover:text-accent"
          >
            Kembali
          </button>
        )}
        {isEdit || isLast ? (
          <SubmitButton pendingLabel="Menyimpan…">{isEdit ? "Simpan perubahan" : "Selesai & lihat rekomendasi"}</SubmitButton>
        ) : (
          <button
            type="button"
            onClick={next}
            className="h-10 rounded-inner bg-accent px-5 text-sm font-semibold text-page hover:bg-accent-hover"
          >
            {step === 0 ? "Mulai isi profil" : "Lanjut"}
          </button>
        )}
      </div>
    </form>
  );
}
